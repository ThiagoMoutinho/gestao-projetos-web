import { APP_PAGE_WIDTH } from "@/components/layout/app-page";
import { OverviewSkeleton } from "@/modules/projects/overview-skeleton";
import { cn } from "@/lib/utils";

export default function ProjectLoading() {
  return (
    <div className={cn(APP_PAGE_WIDTH, "flex flex-col gap-5")}>
      <OverviewSkeleton />
    </div>
  );
}
