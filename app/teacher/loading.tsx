import { Skeleton } from "@/components/ui/skeleton"

export default function TeacherLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-52 rounded-md" />
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-20 w-full rounded-lg" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-64 w-full rounded-lg lg:col-span-8" />
        <Skeleton className="h-64 w-full rounded-lg lg:col-span-4" />
      </div>

      <Skeleton className="h-56 w-full rounded-lg" />
    </div>
  )
}
