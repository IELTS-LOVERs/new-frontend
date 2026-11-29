import { Skeleton } from "@/components/ui/skeleton"

export default function ExamLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Exam Header skeleton (48px) */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface px-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-44 rounded-md" />
          <Skeleton className="hidden h-5 w-28 rounded-md sm:block" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-20 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>

      {/* 50/50 Split-Pane skeleton */}
      <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-2">
        <Skeleton className="h-full min-h-[320px] w-full rounded-lg" />
        <Skeleton className="h-full min-h-[320px] w-full rounded-lg" />
      </div>

      {/* Bottom Question Palette skeleton (52px) */}
      <div className="flex h-[52px] shrink-0 items-center justify-between gap-4 border-t border-border bg-surface px-4">
        <div className="flex items-center gap-1.5 overflow-hidden">
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton key={index} className="size-7 shrink-0 rounded-md" />
          ))}
        </div>
        <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
      </div>
    </div>
  )
}
