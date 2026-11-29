"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useGradeWritingMutation } from "@/hooks/use-grading"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AntiCheatEvent,
  AttemptGradingView,
  ClassSummary,
  ExamListItem,
  PendingWritingSubmission,
} from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { AntiCheatBanner } from "./anti-cheat-banner"
import { ConfirmGradeDialog } from "./confirm-grade-dialog"
import { GradingHeader } from "./grading-header"
import { GradingQueueRail, type QueueRailFilters } from "./grading-queue-rail"
import { WritingEssayTabs } from "./writing-essay-tabs"
import { WritingRubricPanel } from "./writing-rubric-panel"
import { useGradingShortcuts } from "./use-grading-shortcuts"
import {
  computePreviewOverall,
  getNextPendingAttempt,
  getCriterionPayload,
  loadQuickSavePreference,
  saveQuickSavePreference,
} from "../grading-helpers"
import { useGradingDraft } from "../use-grading-draft"

export interface GradingWorkspaceProps {
  attemptId: string
  data: AttemptGradingView
  events: AntiCheatEvent[]
  queue: PendingWritingSubmission[]
  totalPending: number
  queueIsLoading: boolean
  queueIsError: boolean
  queueError: unknown
  onQueueRetry: () => void
  railFilters: QueueRailFilters
  onRailFiltersChange: (next: QueueRailFilters) => void
  onResetRailFilters: () => void
  classes: ClassSummary[]
  exams: ExamListItem[]
}

export function GradingWorkspace({
  attemptId,
  data,
  events,
  queue,
  totalPending,
  queueIsLoading,
  queueIsError,
  queueError,
  onQueueRetry,
  railFilters,
  onRailFiltersChange,
  onResetRailFilters,
  classes,
  exams,
}: GradingWorkspaceProps) {
  const router = useRouter()
  const gradeMutation = useGradeWritingMutation()
  const draft = useGradingDraft(attemptId, data.existingReview ?? null)

  const [activeTask, setActiveTask] = React.useState<"task1" | "task2">("task1")
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [railOpen, setRailOpen] = React.useState(true)
  const [mobileRailOpen, setMobileRailOpen] = React.useState(false)
  const [isMobileLayout, setIsMobileLayout] = React.useState(false)
  const [quickSave, setQuickSave] = React.useState(() => loadQuickSavePreference())
  const pendingAction = React.useRef<"save" | "next">("save")

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return
    }
    const mql = window.matchMedia("(max-width: 1023px)")
    const sync = () => {
      setIsMobileLayout(mql.matches)
      if (!mql.matches) {
        setMobileRailOpen(false)
      }
    }
    sync()
    mql.addEventListener("change", sync)
    return () => mql.removeEventListener("change", sync)
  }, [])

  const handleQuickSaveChange = React.useCallback((next: boolean) => {
    setQuickSave(next)
    saveQuickSavePreference(next)
  }, [])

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
  const queuePrevAttempt = queueIndex > 0 ? queue[queueIndex - 1] : null
  const nextAttempt = React.useMemo(() => getNextPendingAttempt(queue, attemptId), [queue, attemptId])
  const prevAttemptId = data.adjacentPending?.prevId ?? queuePrevAttempt?.attemptId ?? null
  const nextAttemptId = data.adjacentPending?.nextId ?? nextAttempt?.attemptId ?? null
  const remainingCount = data.adjacentPending?.remainingCount ?? totalPending

  const effectiveTask1Score = task1Data ? draft.task1Score : null
  const effectiveTask2Score = task2Data ? draft.task2Score : null
  const hasAnyScore = effectiveTask1Score !== null || effectiveTask2Score !== null
  const previewOverall = React.useMemo(
    () => computePreviewOverall(effectiveTask1Score, effectiveTask2Score),
    [effectiveTask1Score, effectiveTask2Score]
  )

  const doSubmit = React.useCallback(
    (next: boolean) => {
      const task1Rubric = getCriterionPayload(draft.task1Criteria)
      const task2Rubric = getCriterionPayload(draft.task2Criteria)
      gradeMutation.mutate(
        {
          attemptId,
          ...(effectiveTask1Score !== null
            ? { task1: { score: parseFloat(effectiveTask1Score), comment: draft.task1Comment || undefined,
                ...(task1Rubric ? { criteria: { ta: task1Rubric.first, cc: task1Rubric.cc, lr: task1Rubric.lr, gra: task1Rubric.gra } } : {}) } }
            : {}),
          ...(effectiveTask2Score !== null
            ? { task2: { score: parseFloat(effectiveTask2Score), comment: draft.task2Comment || undefined,
                ...(task2Rubric ? { criteria: { tr: task2Rubric.first, cc: task2Rubric.cc, lr: task2Rubric.lr, gra: task2Rubric.gra } } : {}) } }
            : {}),
          ...(draft.errorTags ? { errorTags: draft.errorTags } : {}),
          ...(draft.generalFeedback ? { generalFeedback: draft.generalFeedback } : {}),
        },
        {
          onSuccess: (result) => {
            draft.clear()
            toast.success(`Đã lưu điểm cho ${data.student.fullName}`, {
              description: `Writing Band chính thức: ${formatBand(result.overallWritingScore)}`,
            })
            if (next) {
              const targetNextId =
                result.nextPendingAttemptId ?? data.adjacentPending?.nextId ?? nextAttempt?.attemptId ?? null
              router.push(targetNextId ? `/teacher/grading/${targetNextId}` : "/teacher/submissions")
            }
          },
          onError: (error) => {
            toast.error(formatApiError(error, "Không lưu được điểm. Vui lòng thử lại."))
          },
        }
      )
    },
    [data.student.fullName, data.adjacentPending?.nextId, gradeMutation, attemptId, effectiveTask1Score, effectiveTask2Score, draft, nextAttempt, router]
  )

  const requestSave = React.useCallback(
    (next: boolean) => {
      if (!hasAnyScore) {
        toast.error("Chọn band điểm cho ít nhất 1 task trước khi lưu.")
        return
      }
      if (quickSave) {
        doSubmit(next)
        return
      }
      pendingAction.current = next ? "next" : "save"
      setConfirmOpen(true)
    },
    [hasAnyScore, quickSave, doSubmit]
  )

  useGradingShortcuts({
    isPending: gradeMutation.isPending,
    prevAttemptId,
    nextAttemptId,
    hasTask1: !!task1Data,
    hasTask2: !!task2Data,
    onSaveNext: () => requestSave(true),
    onSelectTask: setActiveTask,
  })

  return (
    <div className="flex min-h-screen flex-col bg-background lg:h-screen lg:overflow-hidden">
      <GradingHeader
        attemptId={attemptId}
        studentName={data.student.fullName}
        examTitle={data.examTitle}
        submittedAt={data.submittedAt}
        waitingHours={data.waitingHours}
        slaTier={data.slaTier}
        suspicious={data.suspicious}
        hasTask1={!!task1Data}
        hasTask2={!!task2Data}
        eventsCount={events.length}
        queuePosition={queuePosition}
        queueLength={queue.length}
        remainingCount={remainingCount}
        prevAttemptId={prevAttemptId}
        nextAttemptId={nextAttemptId}
        railOpen={isMobileLayout ? mobileRailOpen : railOpen}
        onToggleRail={() => {
          if (isMobileLayout) {
            setMobileRailOpen((prev) => !prev)
          } else {
            setRailOpen((prev) => !prev)
          }
        }}
        quickSave={quickSave}
        onQuickSaveChange={handleQuickSaveChange}
        isPending={gradeMutation.isPending}
        hasAnyScore={hasAnyScore}
        onRequestSaveStay={() => requestSave(false)}
        onRequestSaveNext={() => requestSave(true)}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {railOpen && !isMobileLayout && (
          <GradingQueueRail
            attemptId={attemptId}
            items={queue}
            isLoading={queueIsLoading}
            isError={queueIsError}
            error={queueError}
            onRetry={onQueueRetry}
            remainingCount={remainingCount}
            filters={railFilters}
            onFiltersChange={onRailFiltersChange}
            onResetFilters={onResetRailFilters}
            classes={classes}
            exams={exams}
            className="hidden lg:flex"
          />
        )}

        <Sheet open={isMobileLayout && mobileRailOpen} onOpenChange={setMobileRailOpen}>
          <SheetContent side="left" className="w-[88vw] max-w-[320px] p-0 lg:hidden">
            <SheetHeader className="sr-only">
              <SheetTitle>Hàng đợi chấm Writing</SheetTitle>
            </SheetHeader>
            <GradingQueueRail
              attemptId={attemptId}
              items={queue}
              isLoading={queueIsLoading}
              isError={queueIsError}
              error={queueError}
              onRetry={onQueueRetry}
              remainingCount={remainingCount}
              filters={railFilters}
              onFiltersChange={onRailFiltersChange}
              onResetFilters={onResetRailFilters}
              classes={classes}
              exams={exams}
              onSelectAttempt={() => setMobileRailOpen(false)}
              inSheet
              className="h-full w-full border-r-0 border-b-0 lg:w-full"
            />
          </SheetContent>
        </Sheet>

        <ScrollArea className="min-w-0 flex-1 lg:h-full">
          <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 sm:p-5">
            {data.studentContext && (
              <section className="border-b pb-3 text-sm" aria-label="Bối cảnh học viên">
                <p className="flex flex-wrap gap-x-3 gap-y-1 font-medium">
                  Mục tiêu Band {formatBand(data.studentContext.targetBand)}
                  {data.studentContext.className && <span className="font-normal text-muted-foreground">{data.studentContext.className}</span>}
                </p>
                {data.studentContext.last3WritingReviews.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-medium">Các bài Writing gần nhất</summary>
                    <ul className="mt-2 divide-y">
                      {data.studentContext.last3WritingReviews.map((review) => (
                        <li key={review.attemptId} className="space-y-1 py-2">
                          <p className="font-medium">{review.examTitle} · Band {formatBand(review.overallWritingScore)}</p>
                          {review.task1Criteria && <p className="text-xs tabular-nums text-muted-foreground">Task 1 · TA {review.task1Criteria.ta} · CC {review.task1Criteria.cc} · LR {review.task1Criteria.lr} · GRA {review.task1Criteria.gra}</p>}
                          {review.task2Criteria && <p className="text-xs tabular-nums text-muted-foreground">Task 2 · TR {review.task2Criteria.tr} · CC {review.task2Criteria.cc} · LR {review.task2Criteria.lr} · GRA {review.task2Criteria.gra}</p>}
                          {review.generalFeedback && <p className="whitespace-pre-wrap text-xs text-muted-foreground">{review.generalFeedback}</p>}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            )}
            <AntiCheatBanner
              attemptId={attemptId}
              events={events}
              suspicious={data.suspicious}
            />

            <WritingEssayTabs
              activeTask={effectiveTask}
              onActiveTaskChange={setActiveTask}
              studentName={data.student.fullName}
              task1Data={task1Data}
              task2Data={task2Data}
            />
          </div>
        </ScrollArea>

        <ScrollArea className="w-full shrink-0 border-t border-border bg-bg-workspace/60 lg:h-full lg:w-[400px] lg:border-t-0 lg:border-l xl:w-[420px]">
          <div className="p-4 sm:p-5">
            <WritingRubricPanel
              hasTask1={!!task1Data}
              hasTask2={!!task2Data}
              previewOverall={previewOverall}
              task1Score={draft.task1Score}
              onTask1ScoreChange={draft.setTask1Score}
              task1Comment={draft.task1Comment}
              onTask1CommentChange={draft.setTask1Comment}
              task2Score={draft.task2Score}
              onTask2ScoreChange={draft.setTask2Score}
              task2Comment={draft.task2Comment}
              onTask2CommentChange={draft.setTask2Comment}
              generalFeedback={draft.generalFeedback}
              onGeneralFeedbackChange={draft.setGeneralFeedback}
              task1Criteria={draft.task1Criteria}
              task2Criteria={draft.task2Criteria}
              onCriteriaChange={draft.setCriteria}
              errorTags={draft.errorTags}
              onToggleErrorTag={draft.toggleErrorTag}
            />
          </div>
        </ScrollArea>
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
