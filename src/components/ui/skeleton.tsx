import { cn } from "@/lib/utils";
import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export { SpacemanLoader };

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-[#E4ECF5]/90", className)}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="clay-card rounded-3xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-9 rounded-2xl" />
      </div>
      <Skeleton className="h-8 w-20" />
      <Skeleton className="h-3 w-36" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <SpacemanLoader
        variant="fullscreen"
        label="Loading Spaceman Academy"
      />
    </div>
  );
}
