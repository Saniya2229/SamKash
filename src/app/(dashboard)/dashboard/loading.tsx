import { Skeleton } from "@/src/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-1 justify-center overflow-y-auto"
    >
      <div className="w-full max-w-4xl space-y-8 px-8 pb-16 pt-12">
        <div className="flex items-end justify-between border-b border-border/40 pb-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>

        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full rounded-xl" />
          ))}
        </div>

        <span className="sr-only">Loading...</span>
      </div>
    </div>
  );
}
