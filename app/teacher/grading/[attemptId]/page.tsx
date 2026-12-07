"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { QueryError } from "@/components/shared/query-states"
import { Skeleton } from "@/components/ui/skeleton"
import { useAttemptEventsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import {
  useAttemptGradingViewQuery,
  usePendingGradingQuery,
} from "@/hooks/use-grading"
import { isGraderModeUser } from "@/lib/api/grading"
import { useAuthStore } from "@/stores/auth.store"
import { type QueueRailFilters } from "./_components/grading-queue-rail"
import { GradingWorkspace } from "./_components/grading-workspace"

const DEFAULT_RAIL_FILTERS: QueueRailFilters = {
  search: "",
  classId: "all",
  examId: "all",
  suspiciousOnly: false,
}

function GradingSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4 lg:h-screen lg:overflow-hidden">
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-80 w-full rounded-lg lg:col-span-2 lg:h-full" />
        <Skeleton className="h-96 w-full rounded-lg lg:col-span-6 lg:h-full" />
        <Skeleton className="h-96 w-full rounded-lg lg:col-span-4 lg:h-full" />
      </div>
    </div>
  )
}

export default function TeacherWritingGradingPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)

  const [railFilters, setRailFilters] = React.useState<QueueRailFilters>(DEFAULT_RAIL_FILTERS)
  const [debouncedSearch, setDebouncedSearch] = React.useState("")

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(railFilters.search.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [railFilters.search])

  const gradingQuery = useAttemptGradingViewQuery(attemptId)
  const eventsQuery = useAttemptEventsQuery(attemptId)
  const classesQuery = useClassesQuery()
  const examsQuery = useExamsQuery({ skill: "writing", limit: 50 }, !isGrader)
  const pendingQuery = usePendingGradingQuery({
    limit: 50,
    ...(railFilters.classId !== "all" ? { classId: railFilters.classId } : {}),
    ...(railFilters.examId !== "all" ? { examId: railFilters.examId } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(railFilters.suspiciousOnly ? { suspicious: "true" as const } : {}),
  })

  if (gradingQuery.isLoading) return <GradingSkeleton />
  if (gradingQuery.isError) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6">
        <QueryError error={gradingQuery.error} onRetry={() => gradingQuery.refetch()} />
      </div>
    )
  }
  if (!gradingQuery.data) return null

  const queue = pendingQuery.data?.items ?? []

  return (
    <GradingWorkspace
      key={attemptId}
      attemptId={attemptId}
      data={gradingQuery.data}
      events={eventsQuery.data?.events ?? []}
      queue={queue}
      totalPending={pendingQuery.data?.totalPending ?? queue.length}
      queueIsLoading={pendingQuery.isLoading}
      queueIsError={pendingQuery.isError}
      queueError={pendingQuery.error}
      onQueueRetry={() => pendingQuery.refetch()}
      railFilters={railFilters}
      onRailFiltersChange={setRailFilters}
      onResetRailFilters={() => setRailFilters(DEFAULT_RAIL_FILTERS)}
      classes={classesQuery.data ?? []}
      exams={examsQuery.data?.items ?? []}
      onRefetchGrading={() => {
        void gradingQuery.refetch()
      }}
    />
  )
}
