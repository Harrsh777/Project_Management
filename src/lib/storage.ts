import "server-only";
import { randomUUID } from "node:crypto";
import {
  DeleteObjectsCommand, GetObjectCommand, HeadObjectCommand, S3Client,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const UPLOAD_URL_SECONDS = 15 * 60;
const DOWNLOAD_URL_SECONDS = 60 * 60;

const g = globalThis as unknown as { __s3?: S3Client };

function client() {
  return (g.__s3 ??= new S3Client({
    region: process.env.S3_REGION ?? process.env.AWS_REGION ?? "ap-south-1",
    // S3_ENDPOINT is only for S3-compatible stores such as MinIO; leave it empty for AWS.
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    // Dedicated variable names so unrelated AWS_* settings in your shell can never override these.
    credentials: process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
      ? { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY }
      : undefined,
    // Keep presigned URLs plain: no extra checksum parameters browsers can't satisfy.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  }));
}

function bucket() {
  const name = process.env.S3_BUCKET;
  if (!name) throw new Error("S3_BUCKET is not set. Add it to .env.local (see .env.example).");
  return name;
}

/** Object key for a new upload. The random part makes keys unguessable and unique. */
export const newKey = (taskId: number) => `tasks/${taskId}/${randomUUID()}`;
export const keyBelongsToTask = (key: string, taskId: number) => key.startsWith(`tasks/${taskId}/`);

/** Documents live under documents/public/ (admin-shared) or documents/u<userId>/ (private). */
export const newDocumentKey = (isPublic: boolean, userId: number) =>
  `documents/${isPublic ? "public" : `u${userId}`}/${randomUUID()}`;
export const documentKeyIsPublic = (key: string) => key.startsWith("documents/public/");
export const keyBelongsToUserDocs = (key: string, userId: number) => key.startsWith(`documents/u${userId}/`);

/** A signed form the browser can POST a file to. S3 itself enforces the type and size limits. */
export async function presignUpload(key: string, mime: string) {
  return createPresignedPost(client(), {
    Bucket: bucket(),
    Key: key,
    Expires: UPLOAD_URL_SECONDS,
    Conditions: [
      ["content-length-range", 1, MAX_UPLOAD_BYTES],
      ["eq", "$Content-Type", mime],
    ],
    Fields: { "Content-Type": mime },
  });
}

/** What S3 actually stored (never trust the browser's claim). Null if the object doesn't exist. */
export async function statObject(key: string) {
  try {
    const head = await client().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
    return { size: head.ContentLength ?? 0, mime: (head.ContentType ?? "").split(";")[0] };
  } catch {
    return null;
  }
}

/** A temporary link the browser can stream from directly (supports range requests for video seeking). */
export function downloadUrl(key: string, filename: string, mime: string) {
  return getSignedUrl(
    client(),
    new GetObjectCommand({
      Bucket: bucket(),
      Key: key,
      ResponseContentType: mime,
      ResponseContentDisposition: `inline; filename*=UTF-8''${encodeURIComponent(filename)}`,
    }),
    { expiresIn: DOWNLOAD_URL_SECONDS },
  );
}

export async function deleteObjects(keys: string[]) {
  if (!keys.length) return;
  await client()
    .send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true } }))
    .catch((err) => console.error("Failed to delete S3 objects:", err.message));
}
