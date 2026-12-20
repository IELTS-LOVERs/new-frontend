"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SuggestionSidebar } from "@/features/writing-revision/components/suggestion-sidebar"
import { useWritingRevisionController } from "@/features/writing-revision/hooks/use-revision-controller"
import {
  useAcquireGradingClaimMutation,
  useGradeWritingMutation,
  useReleaseGradingClaimMutation,
} from "@/hooks/use-grading"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AntiCheatEvent,
  AttemptGradingView,
  ClassSummary,
  ExamListItem,
  GradingClaim,
  PendingWritingSubmission,
} from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { AiSuggestionsTab } from "./ai-suggestions-tab"
import { AntiCheatBanner } from "./anti-cheat-banner"
import { ClaimBanner } from "./claim-banner"
import { ConfirmGradeDialog } from "./confirm-grade-dialog"
import { GradingHeader } from "./grading-header"
import { GradingQueueRail, type QueueRailFilters } from "./grading-queue-rail"
import { WritingEssayTabs } from "./writing-essay-tabs"
import { WritingRubricPanel } from "./writing-rubric-panel"
import { useGradingShortcuts } from "./use-grading-shortcuts"
import {
  computePreviewOverall,
  getCriteriaCommentsPayload,
  getNextPendingAttempt,
  getCriterionPayload,
  loadQuickSavePreference,
  saveQuickSavePreference,
} from "../grading-helpers"
import { useGradingDraft } from "../use-grading-draft"

const CLAIM_HEARTBEAT_MS = 2 * 60 * 1000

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
  onRefetchGrading?: () => void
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
  onRefetchGrading,
}: GradingWorkspaceProps) {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.role === "admin"
  const gradeMutation = useGradeWritingMutation()
  const acquireClaimMutation = useAcquireGradingClaimMutation()
  const releaseClaimMutation = useReleaseGradingClaimMutation()
  const draft = useGradingDraft(attemptId, data.existingReview ?? null)

  const [claimState, setClaimState] = React.useState<GradingClaim | null>(
    () => data.claim ?? null
  )
  const [claimError, setClaimError] = React.useState<string | null>(null)
  const [isClaimBusy, setIsClaimBusy] = React.useState(false)
  const heldByMeRef = React.useRef(Boolean(data.claim?.heldByMe))
  const releasedRef = React.useRef(false)
  const mountedRef = React.useRef(true)
  const acquireMutateRef = React.useRef(acquireClaimMutation.mutateAsync)
  const releaseMutateRef = React.useRef(releaseClaimMutation.mutateAsync)

  React.useEffect(() => {
    acquireMutateRef.current = acquireClaimMutation.mutateAsync
    releaseMutateRef.current = releaseClaimMutation.mutateAsync
  }, [acquireClaimMutation.mutateAsync, releaseClaimMutation.mutateAsync])

  React.useEffect(() => {
    heldByMeRef.current = Boolean(claimState?.heldByMe)
  }, [claimState?.heldByMe])

  React.useEffect(() => {
    if (data.claim !== undefined && !releasedRef.current) {
      setClaimState(data.claim ?? null)
    }
  }, [data.claim])

  React.useEffect(() => {
    mountedRef.current = true
    releasedRef.current = false
    void acquireMutateRef
      .current({ attemptId, kind: "writing" })
      .then((res) => {
        if (!mountedRef.current || releasedRef.current) return
        setClaimState({ ...res.claim, heldByMe: res.heldByMe })
        setClaimError(null)
      })
      .catch((err) => {
        if (!mountedRef.current) return
        const message = formatApiError(err, "Không thể giữ quyền chấm bài.")
        setClaimError(message)
        if (err instanceof ApiError && err.status === 409) {
          toast.error(message)
        }
      })

    return () => {
      mountedRef.current = false
      if (heldByMeRef.current && !releasedRef.current) {
        void releaseMutateRef.current({ attemptId, kind: "writing" }).catch(() => {})
      }
    }
  }, [attemptId])

  React.useEffect(() => {
    if (!claimState?.heldByMe) return
    const timer = setInterval(() => {
      void acquireMutateRef
        .current({ attemptId, kind: "writing" })
        .then((res) => {
          if (!mountedRef.current || releasedRef.current) return
          setClaimState({ ...res.claim, heldByMe: res.heldByMe })
          setClaimError(null)
          if (!res.heldByMe) {
            toast.warning(`Quyền chấm bài đã chuyển cho ${res.claim.teacherName}.`)
          }
        })
        .catch((err) => {
          if (!mountedRef.current) return
          setClaimError(formatApiError(err, "Không thể gia hạn quyền chấm bài."))
        })
    }, CLAIM_HEARTBEAT_MS)
    return () => clearInterval(timer)
  }, [attemptId, claimState?.heldByMe])

  const isForeignClaim = Boolean(claimState && !claimState.heldByMe)

  const handleAcquireClaim = React.useCallback(async () => {
    setIsClaimBusy(true)
    try {
      releasedRef.current = false
      const res = await acquireClaimMutation.mutateAsync({ attemptId, kind: "writing" })
      setClaimState({ ...res.claim, heldByMe: res.heldByMe })
      setClaimError(null)
      if (!res.heldByMe) {
        toast.error(`Bài làm đang được chấm bởi ${res.claim.teacherName}.`)
      }
    } catch (err) {
      const msg = formatApiError(err, "Không thể nhận quyền chấm bài.")
      setClaimError(msg)
      toast.error(msg)
    } finally {
      setIsClaimBusy(false)
    }
  }, [acquireClaimMutation, attemptId])

  const handleReleaseClaim = React.useCallback(async () => {
    setIsClaimBusy(true)
    try {
      await releaseClaimMutation.mutateAsync({ attemptId, kind: "writing" })
      releasedRef.current = true
      setClaimState(null)
      setClaimError(null)
      toast.success("Đã nhường quyền chấm bài.")
    } catch (err) {
      const msg = formatApiError(err, "Không thể nhường quyền chấm bài.")
      setClaimError(msg)
      toast.error(msg)
    } finally {
      setIsClaimBusy(false)
    }
  }, [attemptId, releaseClaimMutation])

  const handleTakeOverClaim = React.useCallback(async () => {
    setIsClaimBusy(true)
    try {
      releasedRef.current = false
      const res = await acquireClaimMutation.mutateAsync({ attemptId, kind: "writing", forceTakeOver: true })
      setClaimState({ ...res.claim, heldByMe: res.heldByMe })
      setClaimError(null)
      toast.success("Đã tiếp quản quyền chấm bài.")
    } catch (err) {
      const msg = formatApiError(err, "Không thể tiếp quản quyền chấm bài.")
      setClaimError(msg)
      toast.error(msg)
    } finally {
      setIsClaimBusy(false)
    }
  }, [acquireClaimMutation, attemptId])

  const [activeTask, setActiveTask] = React.useState<"task1" | "task2">("task1")
  const [rightTab, setRightTab] = React.useState<"rubric" | "suggestions" | "ai">("rubric")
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

  const effectiveTaskNumber: 1 | 2 = effectiveTask === "task1" ? 1 : 2
  const activeTaskData = effectiveTask === "task1" ? task1Data : task2Data
  const task1RevisionController = useWritingRevisionController({
    attemptId,
    task: 1,
    role: "teacher",
    initialRevision: data.revision?.task1 ?? null,
    fallbackStudentContent: task1Data?.studentContent ?? "",
    readOnly: isForeignClaim,
    enabled: Boolean(task1Data),
  })
  const task2RevisionController = useWritingRevisionController({
    attemptId,
    task: 2,
    role: "teacher",
    initialRevision: data.revision?.task2 ?? null,
    fallbackStudentContent: task2Data?.studentContent ?? "",
    readOnly: isForeignClaim,
    enabled: Boolean(task2Data),
  })
  const activeRevisionController =
    effectiveTaskNumber === 1 ? task1RevisionController : task2RevisionController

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
    async (next: boolean) => {
      if (isForeignClaim) {
        toast.error("Bài làm đang được chấm bởi giáo viên khác.")
        return
      }
      if (task1RevisionController.isDirty || task1RevisionController.isSaving ||
          task2RevisionController.isDirty || task2RevisionController.isSaving) {
        const saved = await Promise.all([
          task1RevisionController.flushRevision(), task2RevisionController.flushRevision(),
        ])
        if (saved.includes(false)) return
      }
      const task1Rubric = getCriterionPayload(draft.task1Criteria)
      const task2Rubric = getCriterionPayload(draft.task2Criteria)
      const task1CriteriaComments = getCriteriaCommentsPayload(
        1,
        draft.task1CriteriaComments,
        Boolean(data.existingReview?.task1?.criteriaComments)
      )
      const task2CriteriaComments = getCriteriaCommentsPayload(
        2,
        draft.task2CriteriaComments,
        Boolean(data.existingReview?.task2?.criteriaComments)
      )
      gradeMutation.mutate(
        {
          attemptId,
          ...(effectiveTask1Score !== null
            ? {
                task1: {
                  score: parseFloat(effectiveTask1Score),
                  comment: draft.task1Comment || undefined,
                  ...(task1Rubric
                    ? {
                        criteria: {
                          ta: task1Rubric.first,
                          cc: task1Rubric.cc,
                          lr: task1Rubric.lr,
                          gra: task1Rubric.gra,
                        },
                      }
                    : {}),
                  ...(task1CriteriaComments ? { criteriaComments: task1CriteriaComments } : {}),
                },
              }
            : {}),
          ...(effectiveTask2Score !== null
            ? {
                task2: {
                  score: parseFloat(effectiveTask2Score),
                  comment: draft.task2Comment || undefined,
                  ...(task2Rubric
                    ? {
                        criteria: {
                          tr: task2Rubric.first,
                          cc: task2Rubric.cc,
                          lr: task2Rubric.lr,
                          gra: task2Rubric.gra,
                        },
                      }
                    : {}),
                  ...(task2CriteriaComments ? { criteriaComments: task2CriteriaComments } : {}),
                },
              }
            : {}),
          ...(draft.errorTags ? { errorTags: draft.errorTags } : {}),
          ...(draft.generalFeedback ? { generalFeedback: draft.generalFeedback } : {}),
        },
        {
          onSuccess: async (result) => {
            draft.clear()
            toast.success(`Đã lưu điểm cho ${data.student.fullName}`, {
              description: `Writing Band chính thức: ${formatBand(result.overallWritingScore)}`,
            })
            if (next) {
              if (heldByMeRef.current && !releasedRef.current) {
                releasedRef.current = true
                try {
                  await releaseMutateRef.current({ attemptId, kind: "writing" })
                } catch {
                  // Ignore expired/missing claim on transition
                }
              }
              const targetNextId =
                result.nextPendingAttemptId ?? data.adjacentPending?.nextId ?? nextAttempt?.attemptId ?? null
              router.push(targetNextId ? `/teacher/grading/${targetNextId}` : "/teacher/submissions")
            }
          },
          onError: (error) => {
            const msg = formatApiError(error, "Không lưu được điểm. Vui lòng thử lại.")
            if (error instanceof ApiError && (error.status === 409 || error.code === "CONFLICT")) {
              setClaimError(msg)
              onRefetchGrading?.()
            }
            toast.error(msg)
          },
        }
      )
    },
    [
      isForeignClaim,
      task1RevisionController,
      task2RevisionController,
      data.existingReview?.task1?.criteriaComments,
      data.existingReview?.task2?.criteriaComments,
      data.student.fullName,
      data.adjacentPending?.nextId,
      gradeMutation,
      attemptId,
      effectiveTask1Score,
      effectiveTask2Score,
      draft,
      nextAttempt,
      router,
      onRefetchGrading,
    ]
  )

  const requestSave = React.useCallback(
    (next: boolean) => {
      if (isForeignClaim) {
        toast.error("Bài làm đang được chấm bởi giáo viên khác.")
        return
      }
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
    [isForeignClaim, hasAnyScore, quickSave, doSubmit]
  )

  useGradingShortcuts({
    isPending: gradeMutation.isPending || isForeignClaim,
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
        readOnly={isForeignClaim}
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
            <ClaimBanner
              claim={claimState}
              isAdmin={isAdmin}
              isBusy={isClaimBusy}
              errorMessage={claimError}
              onAcquire={() => void handleAcquireClaim()}
              onRelease={() => void handleReleaseClaim()}
              onTakeOver={() => void handleTakeOverClaim()}
            />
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
              attemptId={attemptId}
              activeTask={effectiveTask}
              onActiveTaskChange={setActiveTask}
              studentName={data.student.fullName}
              task1Data={task1Data}
              task2Data={task2Data}
              revisions={data.revision}
              revisionControllers={{
                task1: task1RevisionController,
                task2: task2RevisionController,
              }}
              writingOutlines={data.writingOutlines}
              writingTelemetry={data.writingTelemetry}
              readOnly={isForeignClaim}
              readOnlyReason={
                isForeignClaim && claimState
                  ? "Chế độ chỉ xem cho đến khi bạn nhận quyền chấm bài."
                  : undefined
              }
            />
          </div>
        </ScrollArea>

        <ScrollArea className="w-full shrink-0 border-t border-border bg-bg-workspace/60 lg:h-full lg:w-[400px] lg:border-t-0 lg:border-l xl:w-[420px]">
          <div className="p-4 sm:p-5">
            <Tabs
              value={rightTab}
              onValueChange={(v) => setRightTab(v as "rubric" | "suggestions" | "ai")}
              className="flex flex-col gap-3"
            >
              <TabsList className="grid w-full grid-cols-3 bg-muted/60 p-1">
                <TabsTrigger value="rubric" className="text-xs">
                  Chấm điểm
                </TabsTrigger>
                <TabsTrigger value="suggestions" className="text-xs">
                  Đề xuất sửa
                </TabsTrigger>
                <TabsTrigger value="ai" className="text-xs">
                  AI gợi ý
                </TabsTrigger>
              </TabsList>

              <TabsContent value="rubric" className="mt-0">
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
                  task1CriteriaComments={draft.task1CriteriaComments}
                  task2CriteriaComments={draft.task2CriteriaComments}
                  onCriteriaChange={draft.setCriteria}
                  onCriterionCommentChange={draft.setCriterionComment}
                  errorTags={draft.errorTags}
                  onToggleErrorTag={draft.toggleErrorTag}
                  readOnly={isForeignClaim}
                />
              </TabsContent>

              <TabsContent value="suggestions" className="mt-0">
                <SuggestionSidebar
                  docJson={activeRevisionController.docJson}
                  suggestions={activeRevisionController.suggestions}
                  role="teacher"
                  readOnly={isForeignClaim}
                  focusedSid={activeRevisionController.focusedSid}
                  resolvingSid={activeRevisionController.resolvingSid}
                  onFocusSid={activeRevisionController.setFocusedSid}
                  onAccept={(sid) =>
                    void activeRevisionController.handleResolve(sid, "accept")
                  }
                  onReject={(sid) =>
                    void activeRevisionController.handleResolve(sid, "reject")
                  }
                  onReopen={(sid) =>
                    void activeRevisionController.handleResolve(sid, "reopen")
                  }
                  onUpdateComment={activeRevisionController.handleUpdateComment}
                />
              </TabsContent>

              <TabsContent value="ai" className="mt-0">
                <AiSuggestionsTab
                  attemptId={attemptId}
                  activeTask={effectiveTaskNumber}
                  studentContent={activeTaskData?.studentContent ?? ""}
                  initialAiFeedback={data.aiFeedback}
                  readOnly={isForeignClaim}
                />
              </TabsContent>
            </Tabs>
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
