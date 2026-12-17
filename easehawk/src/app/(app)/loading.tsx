import { Skeleton, SkeletonItem } from "@makeplane/propel/components/skeleton";

// Shown instantly while the next page loads, so navigation never feels stuck.
export default function Loading() {
  return (
    <div className="space-y-6 p-6">
      <Skeleton aria-label="Loading">
        <SkeletonItem blockSize="28px" inlineSize="220px" />
      </Skeleton>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} aria-label="Loading column" layout="stack">
            <SkeletonItem blockSize="20px" inlineSize="120px" />
            <SkeletonItem blockSize="84px" />
            <SkeletonItem blockSize="84px" />
          </Skeleton>
        ))}
      </div>
    </div>
  );
}
