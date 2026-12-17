#!/usr/bin/env bash
# Creates everything EaseHawk Tasks needs on AWS and writes the connection details to .env.local:
#
#   * Aurora PostgreSQL Serverless v2 cluster (publicly reachable, but only from the IPs you allow)
#   * a private, encrypted S3 bucket for images / voice notes / videos (with CORS for browser uploads)
#   * an IAM user that can ONLY read/write that bucket (its keys go in .env.local, not your admin keys)
#
# Usage:   bash infra/provision-aws.sh
# Options (environment variables):
#   AWS_REGION    region to use                      (default: your `aws configure` region)
#   APP_URL       where the app is served from       (default: http://localhost:3000)
#   ALLOW_CIDRS   comma-separated IPs allowed to reach the database, e.g. "203.0.113.5/32,198.51.100.0/24"
#                 (default: this machine's current public IP only)
#
# Safe to re-run: existing resources are reused, and .env.local is only written if it doesn't exist yet.
set -euo pipefail

NAME=easehawk
REGION="${AWS_REGION:-$(aws configure get region)}"
APP_URL="${APP_URL:-http://localhost:3000}"
export AWS_DEFAULT_REGION="$REGION"
cd "$(dirname "$0")/.."

say() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

say "Checking AWS credentials"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "Account $ACCOUNT, region $REGION"

BUCKET="${S3_BUCKET:-$NAME-tasks-$ACCOUNT-$REGION}"

# ---------------------------------------------------------------- network
say "Network"
MY_IP="$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')/32"
ALLOW_CIDRS="${ALLOW_CIDRS:-$MY_IP}"
echo "Database will accept connections from: $ALLOW_CIDRS"

VPC=$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)
[ "$VPC" != "None" ] || { echo "No default VPC in $REGION. Create one first: aws ec2 create-default-vpc"; exit 1; }
SUBNETS=$(aws ec2 describe-subnets --filters Name=vpc-id,Values="$VPC" Name=default-for-az,Values=true --query 'Subnets[].SubnetId' --output text)

SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values="$NAME-db" Name=vpc-id,Values="$VPC" --query 'SecurityGroups[0].GroupId' --output text)
if [ "$SG" = "None" ]; then
  SG=$(aws ec2 create-security-group --group-name "$NAME-db" --description "EaseHawk database access" --vpc-id "$VPC" --query GroupId --output text)
fi
IFS=',' read -ra CIDRS <<< "$ALLOW_CIDRS"
for cidr in "${CIDRS[@]}"; do
  aws ec2 authorize-security-group-ingress --group-id "$SG" --protocol tcp --port 5432 --cidr "$cidr" >/dev/null 2>&1 || true
done

aws rds describe-db-subnet-groups --db-subnet-group-name "$NAME" >/dev/null 2>&1 || \
  aws rds create-db-subnet-group --db-subnet-group-name "$NAME" --db-subnet-group-description "EaseHawk" --subnet-ids $SUBNETS >/dev/null

# ---------------------------------------------------------------- aurora
say "Aurora PostgreSQL (Serverless v2)"
DB_PASSWORD=""
if aws rds describe-db-clusters --db-cluster-identifier "$NAME" >/dev/null 2>&1; then
  echo "Cluster '$NAME' already exists, reusing it."
else
  DB_PASSWORD=$(openssl rand -hex 16)   # hex only, so it is safe inside a connection URL
  create_cluster() {
    aws rds create-db-cluster \
      --db-cluster-identifier "$NAME" --engine aurora-postgresql \
      --master-username easehawk_admin --master-user-password "$DB_PASSWORD" \
      --database-name easehawk \
      --db-subnet-group-name "$NAME" --vpc-security-group-ids "$SG" \
      --serverless-v2-scaling-configuration "$1" \
      --storage-encrypted --backup-retention-period 7 --deletion-protection >/dev/null
  }
  # Scale to zero when idle (cheapest); fall back to 0.5 ACU if this engine version can't pause.
  create_cluster "MinCapacity=0,MaxCapacity=2,SecondsUntilAutoPause=900" 2>/dev/null || create_cluster "MinCapacity=0.5,MaxCapacity=2"
fi

aws rds describe-db-instances --db-instance-identifier "$NAME-1" >/dev/null 2>&1 || \
  aws rds create-db-instance --db-instance-identifier "$NAME-1" --db-cluster-identifier "$NAME" \
    --engine aurora-postgresql --db-instance-class db.serverless --publicly-accessible >/dev/null

echo "Waiting for the database to become available (about 10 minutes)..."
aws rds wait db-instance-available --db-instance-identifier "$NAME-1"
DB_HOST=$(aws rds describe-db-clusters --db-cluster-identifier "$NAME" --query 'DBClusters[0].Endpoint' --output text)
echo "Database endpoint: $DB_HOST"

# ---------------------------------------------------------------- s3
say "S3 bucket: $BUCKET"
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  if [ "$REGION" = "us-east-1" ]; then
    aws s3api create-bucket --bucket "$BUCKET" >/dev/null
  else
    aws s3api create-bucket --bucket "$BUCKET" --create-bucket-configuration LocationConstraint="$REGION" >/dev/null
  fi
fi
aws s3api put-public-access-block --bucket "$BUCKET" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-encryption --bucket "$BUCKET" \
  --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
# Browsers upload straight to S3, so the bucket must allow cross-origin POSTs from the app.
ORIGINS=$(printf '"%s","http://localhost:3000"' "${APP_URL%/}")
aws s3api put-bucket-cors --bucket "$BUCKET" --cors-configuration \
  "{\"CORSRules\":[{\"AllowedOrigins\":[$ORIGINS],\"AllowedMethods\":[\"GET\",\"POST\",\"HEAD\"],\"AllowedHeaders\":[\"*\"],\"ExposeHeaders\":[\"ETag\"],\"MaxAgeSeconds\":3000}]}"
aws s3api put-bucket-lifecycle-configuration --bucket "$BUCKET" --lifecycle-configuration \
  '{"Rules":[{"ID":"abort-stale-uploads","Status":"Enabled","Filter":{},"AbortIncompleteMultipartUpload":{"DaysAfterInitiation":7}}]}'

# ---------------------------------------------------------------- iam
say "IAM user with access to this bucket only"
aws iam get-user --user-name "$NAME-app" >/dev/null 2>&1 || aws iam create-user --user-name "$NAME-app" >/dev/null
aws iam put-user-policy --user-name "$NAME-app" --policy-name bucket-access --policy-document "{
  \"Version\":\"2012-10-17\",
  \"Statement\":[
    {\"Effect\":\"Allow\",\"Action\":[\"s3:GetObject\",\"s3:PutObject\",\"s3:DeleteObject\"],\"Resource\":\"arn:aws:s3:::$BUCKET/*\"},
    {\"Effect\":\"Allow\",\"Action\":[\"s3:ListBucket\"],\"Resource\":\"arn:aws:s3:::$BUCKET\"}
  ]}"

# ---------------------------------------------------------------- .env.local
say "Writing .env.local"
if [ -f .env.local ]; then
  echo ".env.local already exists, leaving it alone. Cluster endpoint: $DB_HOST   Bucket: $BUCKET"
  [ -z "$DB_PASSWORD" ] || echo "NOTE: a NEW database password was generated but not saved: $DB_PASSWORD"
elif [ -z "$DB_PASSWORD" ]; then
  echo "The cluster already existed, so its password isn't known to this script."
  echo "Reset it with: aws rds modify-db-cluster --db-cluster-identifier $NAME --master-user-password <new> --apply-immediately"
  echo "Then set DATABASE_URL=postgres://easehawk_admin:<password>@$DB_HOST:5432/easehawk in .env.local"
else
  KEYS=$(aws iam create-access-key --user-name "$NAME-app" --query 'AccessKey.[AccessKeyId,SecretAccessKey]' --output text)
  umask 077
  cat > .env.local <<EOF
# Generated by infra/provision-aws.sh. Keep this file private (it is git-ignored).
DATABASE_URL=postgres://easehawk_admin:$DB_PASSWORD@$DB_HOST:5432/easehawk

S3_BUCKET=$BUCKET
S3_REGION=$REGION
AWS_ACCESS_KEY_ID=$(echo "$KEYS" | cut -f1)
AWS_SECRET_ACCESS_KEY=$(echo "$KEYS" | cut -f2)

APP_URL=$APP_URL
EOF
  echo "Saved. The first start creates the tables and the seven accounts automatically."
fi

say "Done"
echo "Database : $DB_HOST (reachable from: $ALLOW_CIDRS)"
echo "Bucket   : $BUCKET ($REGION)"
echo "Next     : pnpm build && pnpm start"
echo "To let another server (or a new office IP) reach the database, add it with:"
echo "  aws ec2 authorize-security-group-ingress --group-id $SG --protocol tcp --port 5432 --cidr <ip>/32"
