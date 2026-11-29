import { Skeleton } from "@/components/ui/skeleton"

export default function StudentLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-48 rounded-md" />
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>

      {/* Action-first queue block */}
      <Skeleton className="h-36 w-full rounded-lg" />

      {/* Trend chart + target readiness */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-64 w-full rounded-lg lg:col-span-8" />
        <Skeleton className="h-64 w-full rounded-lg lg:col-span-4" />
      </div>

      {/* Recent results */}
      <Skeleton className="h-52 w-full rounded-lg" />
    </div>
  )
}
