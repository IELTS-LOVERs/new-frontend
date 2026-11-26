"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { QueryError } from "@/components/shared/query-states"
import { Skeleton } from "@/components/ui/skeleton"
import { useAttemptEventsQuery, useAttemptResultQuery } from "@/hooks/use-attempts"
import {
  useAttemptGradingViewQuery,
  useGradeWritingMutation,
  usePendingGradingQuery,
} from "@/hooks/use-grading"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AntiCheatEvent,
  AttemptGradingView,
  PendingWritingSubmission,
  WritingReview,
} from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { AntiCheatBanner } from "./_components/anti-cheat-banner"
import { ConfirmGradeDialog } from "./_components/confirm-grade-dialog"
import { GradingHeader } from "./_components/grading-header"
import { WritingEssayTabs } from "./_components/writing-essay-tabs"
import { WritingRubricPanel } from "./_components/writing-rubric-panel"
import { computePreviewOverall, getNextPendingAttempt } from "./grading-helpers"
import { useGradingDraft } from "./use-grading-draft"

function GradingSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12">
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Skeleton className="h-96 w-full rounded-xl lg:col-span-7" />
        <Skeleton className="h-96 w-full rounded-xl lg:col-span-5" />
      </div>
    </div>
  )
}

interface GradingWorkspaceProps {
  attemptId: string
  data: AttemptGradingView
  events: AntiCheatEvent[]
  queue: PendingWritingSubmission[]
  initialReview?: WritingReview | null
}

function GradingWorkspace({
  attemptId,
  data,
  events,
  queue,
  initialReview,
}: GradingWorkspaceProps) {
  const router = useRouter()
  const gradeMutation = useGradeWritingMutation()
  const {
    task1Score,
    setTask1Score,
    task1Comment,
    setTask1Comment,
    task2Score,
    setTask2Score,
    task2Comment,
    setTask2Comment,
    generalFeedback,
    setGeneralFeedback,
    clear: clearDraft,
  } = useGradingDraft(attemptId, initialReview)

  const [activeTask, setActiveTask] = React.useState<"task1" | "task2">("task1")
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const pendingAction = React.useRef<"save" | "next">("save")

  const task1Data = data.writingTasks.find((t) => t.task === 1)
  const task2Data = data.writingTasks.find((t) => t.task === 2)
  const effectiveTask: "task1" | "task2" =
    activeTask === "task1" && !task1Data && task2Data
      ? "task2"
      : activeTask === "task2" && !task2Data && task1Data
        ? "task1"
        : activeTask

  const queueIndex = queue.findIndex((p) => p.attemptId === attemptId)
  const queuePosition = queueIndex >= 0 ? queueIndex + 1 : null
  const prevAttempt = queueIndex > 0 ? queue[queueIndex - 1] : null
  const nextAttempt = React.useMemo(
    () => getNextPendingAttempt(queue, attemptId),
    [queue, attemptId]
  )

  const effectiveTask1Score = task1Data ? task1Score : null
  const effectiveTask2Score = task2Data ? task2Score : null
  const hasAnyScore = effectiveTask1Score !== null || effectiveTask2Score !== null

  const previewOverall = React.useMemo(
    () => computePreviewOverall(effectiveTask1Score, effectiveTask2Score),
    [effectiveTask1Score, effectiveTask2Score]
  )

  const doSubmit = React.useCallback(
    (next: boolean) => {
      gradeMutation.mutate(
        {
          attemptId,
          ...(effectiveTask1Score !== null
            ? { task1: { score: parseFloat(effectiveTask1Score), comment: task1Comment || undefined } }
            : {}),
          ...(effectiveTask2Score !== null
            ? { task2: { score: parseFloat(effectiveTask2Score), comment: task2Comment || undefined } }
            : {}),
          ...(generalFeedback ? { generalFeedback } : {}),
        },
        {
          onSuccess: (result) => {
            clearDraft()
            toast.success(`Đã lưu điểm cho ${data.student.fullName}`, {
              description: `Writing Band chính thức: ${formatBand(result.overallWritingScore)}`,
            })
            if (next) {
              if (nextAttempt) {
                router.push(`/teacher/grading/${nextAttempt.attemptId}`)
              } else {
                router.push("/teacher/submissions")
              }
            }
          },
          onError: (error) => {
            toast.error(formatApiError(error, "Không lưu được điểm. Vui lòng thử lại."))
          },
        }
      )
    },
    [
      data.student.fullName,
      gradeMutation,
      attemptId,
      effectiveTask1Score,
      task1Comment,
      effectiveTask2Score,
      task2Comment,
      generalFeedback,
      clearDraft,
      nextAttempt,
      router,
    ]
  )

  // Xác nhận kỹ trước khi lưu điểm Writing
  const requestSave = React.useCallback(
    (next: boolean) => {
      if (!hasAnyScore) {
        toast.error("Chọn band điểm cho ít nhất 1 task trước khi lưu.")
        return
      }
      pendingAction.current = next ? "next" : "save"
      setConfirmOpen(true)
    },
    [hasAnyScore]
  )

  // Phím tắt: Ctrl+Enter lưu & tiếp, [ / ] bài trước/sau, 1/2 chuyển Task
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)

      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault()
        if (!gradeMutation.isPending) requestSave(true)
        return
      }
      if (typing) return
      if (e.key === "[") {
        if (prevAttempt) router.push(`/teacher/grading/${prevAttempt.attemptId}`)
      } else if (e.key === "]") {
        if (nextAttempt) router.push(`/teacher/grading/${nextAttempt.attemptId}`)
      } else if (e.key === "1") {
        if (task1Data) setActiveTask("task1")
      } else if (e.key === "2") {
        if (task2Data) setActiveTask("task2")
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [gradeMutation.isPending, requestSave, prevAttempt, nextAttempt, router, task1Data, task2Data])

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in pb-12">
      <GradingHeader
        attemptId={attemptId}
        studentName={data.student.fullName}
        hasTask1={!!task1Data}
        hasTask2={!!task2Data}
        eventsCount={events.length}
        queuePosition={queuePosition}
        queueLength={queue.length}
        prevAttemptId={prevAttempt?.attemptId ?? null}
        nextAttemptId={nextAttempt?.attemptId ?? null}
        isPending={gradeMutation.isPending}
        hasAnyScore={hasAnyScore}
        onRequestSaveStay={() => requestSave(false)}
        onRequestSaveNext={() => requestSave(true)}
      />

      <AntiCheatBanner attemptId={attemptId} events={events} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <WritingEssayTabs
          activeTask={effectiveTask}
          onActiveTaskChange={setActiveTask}
          studentName={data.student.fullName}
          task1Data={task1Data}
          task2Data={task2Data}
        />

        <WritingRubricPanel
          hasTask1={!!task1Data}
          hasTask2={!!task2Data}
          previewOverall={previewOverall}
          task1Score={task1Score}
          onTask1ScoreChange={setTask1Score}
          task1Comment={task1Comment}
          onTask1CommentChange={setTask1Comment}
          task2Score={task2Score}
          onTask2ScoreChange={setTask2Score}
          task2Comment={task2Comment}
          onTask2CommentChange={setTask2Comment}
          generalFeedback={generalFeedback}
          onGeneralFeedbackChange={setGeneralFeedback}
          hasAnyScore={hasAnyScore}
          isPending={gradeMutation.isPending}
          onSaveStay={() => requestSave(false)}
          onSubmit={() => requestSave(true)}
        />
      </div>

      <ConfirmGradeDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        hasTask1={!!task1Data}
        hasTask2={!!task2Data}
        effectiveTask1Score={effectiveTask1Score}
        effectiveTask2Score={effectiveTask2Score}
        previewOverall={previewOverall}
        isPending={gradeMutation.isPending}
        onConfirm={() => {
          setConfirmOpen(false)
          doSubmit(pendingAction.current === "next")
        }}
      />
    </div>
  )
}

export default function TeacherWritingGradingPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  const gradingQuery = useAttemptGradingViewQuery(attemptId)
  const resultQuery = useAttemptResultQuery(attemptId)
  const eventsQuery = useAttemptEventsQuery(attemptId)
  const pendingQuery = usePendingGradingQuery()

  if (gradingQuery.isLoading) return <GradingSkeleton />
  if (gradingQuery.isError) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 pb-12">
        <QueryError error={gradingQuery.error} onRetry={() => gradingQuery.refetch()} />
      </div>
    )
  }
  if (!gradingQuery.data) return null

  return (
    <GradingWorkspace
      key={attemptId}
      attemptId={attemptId}
      data={gradingQuery.data}
      events={eventsQuery.data?.events ?? []}
      queue={pendingQuery.data?.items ?? []}
      initialReview={resultQuery?.data?.writingReview ?? null}
    />
  )
}
