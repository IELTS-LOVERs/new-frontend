"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  IconChevronLeft,
  IconChevronRight,
  IconMicrophone,
  IconSparkles,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { ClaimBanner } from "@/app/teacher/grading/[attemptId]/_components/claim-banner"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SpeakingFeedbackCard } from "@/features/ai-feedback/speaking-feedback-card"
import {
  useAcquireGradingClaimMutation,
  useReleaseGradingClaimMutation,
  useSpeakingGradingDetailQuery,
} from "@/hooks/use-grading"
import { useSaveAttemptSpeakingEvaluationMutation } from "@/hooks/use-speaking"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  GradingClaim,
  SpeakingGradingDetail,
  SpeakingPerQuestionFeedback,
  SpeakingRecording,
} from "@/lib/api/types"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth.store"
import { SpeakingQuestionReview } from "./_components/speaking-question-review"
import {
  SpeakingRubricPanel,
  type SpeakingCriteriaDraft,
  type SpeakingRubricSubmitPayload,
} from "./_components/speaking-rubric-panel"

function SpeakingGradingSkeleton() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-96 w-full rounded-xl lg:col-span-7" />
        <Skeleton className="h-96 w-full rounded-xl lg:col-span-5" />
      </div>
    </div>
  )
}

interface WorkspaceInnerProps {
  attemptId: string
  data: SpeakingGradingDetail
  onRefetch: () => void
}

function SpeakingGradingWorkspace({ attemptId, data, onRefetch }: WorkspaceInnerProps) {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.role === "admin"

  const saveMutation = useSaveAttemptSpeakingEvaluationMutation(attemptId)
  const acquireClaimMutation = useAcquireGradingClaimMutation()
  const releaseClaimMutation = useReleaseGradingClaimMutation()

  const [leftTab, setLeftTab] = React.useState<"questions" | "ai">("questions")
  const [claimState, setClaimState] = React.useState<GradingClaim | null>(() => data.claim ?? null)
  const [claimError, setClaimError] = React.useState<string | null>(null)
  const [isClaimBusy, setIsClaimBusy] = React.useState(false)
  const heldByMeRef = React.useRef(Boolean(data.claim?.heldByMe))
  const releasedRef = React.useRef(false)
  const acquireRef = React.useRef(acquireClaimMutation.mutateAsync)
  const releaseRef = React.useRef(releaseClaimMutation.mutateAsync)

  React.useEffect(() => {
    acquireRef.current = acquireClaimMutation.mutateAsync
    releaseRef.current = releaseClaimMutation.mutateAsync
  }, [acquireClaimMutation.mutateAsync, releaseClaimMutation.mutateAsync])

  React.useEffect(() => {
    heldByMeRef.current = Boolean(claimState?.heldByMe)
  }, [claimState?.heldByMe])

  React.useEffect(() => {
    if (data.claim !== undefined && !releasedRef.current) {
      setClaimState(data.claim ?? null)
    }
  }, [data.claim])

  const claimIsForeign = Boolean(data.claim && !data.claim.heldByMe)

  React.useEffect(() => {
    releasedRef.current = false
    if (!claimIsForeign) {
      void acquireRef
        .current({ attemptId, kind: "speaking" })
        .then((res) => {
          setClaimState({ ...res.claim, heldByMe: res.heldByMe })
          setClaimError(null)
        })
        .catch(() => {
          // Foreign claim or temporary offline — keep server claim state
        })
    }

    return () => {
      if (heldByMeRef.current && !releasedRef.current) {
        releasedRef.current = true
        void releaseRef.current({ attemptId, kind: "speaking" }).catch(() => undefined)
      }
    }
  }, [attemptId, claimIsForeign])

  const initialCriteria = React.useMemo<SpeakingCriteriaDraft>(
    () => ({
      fc: data.existingEvaluation?.criteria?.fc ?? null,
      lr: data.existingEvaluation?.criteria?.lr ?? null,
      gra: data.existingEvaluation?.criteria?.gra ?? null,
      p: data.existingEvaluation?.criteria?.p ?? null,
    }),
    [data.existingEvaluation]
  )

  const [feedbackByQuestion, setFeedbackByQuestion] = React.useState<
    Record<string, SpeakingPerQuestionFeedback>
  >(() => {
    const map: Record<string, SpeakingPerQuestionFeedback> = {}
    for (const entry of data.existingEvaluation?.perQuestion ?? []) {
      map[entry.questionId] = {
        questionId: entry.questionId,
        note: entry.note ?? "",
        markers: entry.markers ?? [],
      }
    }
    return map
  })

  const recordingsForAi = React.useMemo<SpeakingRecording[]>(() => {
    const out: SpeakingRecording[] = []
    for (const part of data.parts) {
      for (const q of part.questions) {
        if (!q.recording) continue
        const partNum = part.part === 2 || part.part === 3 ? part.part : 1
        out.push({
          id: q.recording.id,
          questionId: q.questionId,
          part: partNum,
          take: 1,
          durationMs: q.recording.durationMs,
          speechActivity: q.recording.speechActivity,
          isSelected: true,
          status: "uploaded",
          mediaId: q.recording.mediaId,
          url: q.recording.url,
        })
      }
    }
    return out
  }, [data.parts])

  const isReadOnly = Boolean(claimState && !claimState.heldByMe)

  const handleAcquireClaim = async () => {
    setIsClaimBusy(true)
    try {
      const res = await acquireClaimMutation.mutateAsync({ attemptId, kind: "speaking" })
      releasedRef.current = false
      setClaimState({ ...res.claim, heldByMe: res.heldByMe })
      setClaimError(null)
      onRefetch()
    } catch (err) {
      setClaimError(formatApiError(err))
    } finally {
      setIsClaimBusy(false)
    }
  }

  const handleReleaseClaim = async () => {
    setIsClaimBusy(true)
    try {
      await releaseClaimMutation.mutateAsync({ attemptId, kind: "speaking" })
      releasedRef.current = true
      setClaimState(null)
      setClaimError(null)
      onRefetch()
    } catch (err) {
      setClaimError(formatApiError(err))
    } finally {
      setIsClaimBusy(false)
    }
  }

  const handleFeedbackChange = (questionId: string, next: SpeakingPerQuestionFeedback) => {
    setFeedbackByQuestion((prev) => ({ ...prev, [questionId]: next }))
  }

  const handleSave = async (payload: SpeakingRubricSubmitPayload, goNext: boolean) => {
    const perQuestion: SpeakingPerQuestionFeedback[] = Object.values(feedbackByQuestion)
      .map((item) => ({
        questionId: item.questionId,
        note: item.note?.trim() || undefined,
        markers: item.markers && item.markers.length > 0 ? item.markers : undefined,
      }))
      .filter((item) => Boolean(item.note) || (item.markers?.length ?? 0) > 0)

    try {
      await saveMutation.mutateAsync({
        evaluationId: data.existingEvaluation?.id,
        payload: {
          criteria: payload.criteria,
          overallBand: payload.overallBand,
          notes: payload.notes || undefined,
          nextFocus: payload.nextFocus || undefined,
          perQuestion: perQuestion.length > 0 ? perQuestion : undefined,
        },
      })
      toast.success("Đã lưu kết quả chấm Speaking")

      if (goNext && data.adjacentPending.nextId) {
        if (heldByMeRef.current && !releasedRef.current) {
          releasedRef.current = true
          void releaseClaimMutation
            .mutateAsync({ attemptId, kind: "speaking" })
            .catch(() => undefined)
        }
        router.push(`/teacher/grading/speaking/${data.adjacentPending.nextId}`)
      } else {
        onRefetch()
      }
    } catch (err) {
      toast.error(formatApiError(err))
    }
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href="/teacher/submissions?tab=pending_speaking">
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Hàng đợi Speaking</span>
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-heading text-base font-bold text-foreground">
                {data.student.fullName}
              </h1>
              <Badge variant="outline" className="text-[11px]">
                {data.examKind === "mock" ? "Thi thử" : "Luyện tập"}
              </Badge>
              {data.existingEvaluation && (
                <Badge variant="success" className="text-[11px]">
                  Đã chấm ({data.existingEvaluation.overallBand.toFixed(1)})
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {data.examTitle ?? "Đề thi Speaking"}
              {data.submittedAt ? ` · Nộp ${formatDate(data.submittedAt)}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-xs tabular-nums">
            Còn {data.adjacentPending.remainingCount} bài chờ
          </Badge>
          {data.adjacentPending.prevId && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/grading/speaking/${data.adjacentPending.prevId}`}>
                <IconChevronLeft data-icon="inline-start" aria-hidden />
                <span>Bài trước</span>
              </Link>
            </Button>
          )}
          {data.adjacentPending.nextId && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/grading/speaking/${data.adjacentPending.nextId}`}>
                <span>Bài tiếp</span>
                <IconChevronRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          )}
        </div>
      </header>

      <ClaimBanner
        claim={claimState}
        isAdmin={isAdmin}
        isBusy={isClaimBusy}
        errorMessage={claimError}
        onAcquire={() => void handleAcquireClaim()}
        onRelease={() => void handleReleaseClaim()}
        onTakeOver={() => void handleAcquireClaim()}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {data.aiFeedback && (
            <div
              role="tablist"
              aria-label="Chế độ xem bài Speaking"
              className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === "questions"}
                onClick={() => setLeftTab("questions")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  leftTab === "questions"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <IconMicrophone className="size-3.5" aria-hidden />
                <span>Ghi âm &amp; đánh dấu</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === "ai"}
                onClick={() => setLeftTab("ai")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  leftTab === "ai"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <IconSparkles className="size-3.5" aria-hidden />
                <span>Transcript &amp; AI tham khảo</span>
              </button>
            </div>
          )}

          {leftTab === "ai" && data.aiFeedback ? (
            <SpeakingFeedbackCard
              feedback={data.aiFeedback}
              recordings={recordingsForAi}
              role="teacher"
              examKind={data.examKind}
              attemptId={attemptId}
            />
          ) : (
            <SpeakingQuestionReview
              parts={data.parts}
              feedbackByQuestion={feedbackByQuestion}
              readOnly={isReadOnly}
              onFeedbackChange={handleFeedbackChange}
            />
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-4">
            <SpeakingRubricPanel
              key={`${attemptId}:${data.existingEvaluation?.evaluatedAt ?? "new"}`}
              initialCriteria={initialCriteria}
              initialNotes={data.existingEvaluation?.notes ?? ""}
              initialNextFocus={data.existingEvaluation?.nextFocus ?? ""}
              hasNext={Boolean(data.adjacentPending.nextId)}
              isPending={saveMutation.isPending}
              readOnly={isReadOnly}
              onSave={handleSave}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TeacherSpeakingGradingPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId
  const detailQuery = useSpeakingGradingDetailQuery(attemptId)

  if (detailQuery.isLoading) return <SpeakingGradingSkeleton />
  if (detailQuery.isError) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6">
        <QueryError error={detailQuery.error} onRetry={() => detailQuery.refetch()} />
      </div>
    )
  }
  if (!detailQuery.data) return null

  return (
    <SpeakingGradingWorkspace
      key={attemptId}
      attemptId={attemptId}
      data={detailQuery.data}
      onRefetch={() => {
        void detailQuery.refetch()
      }}
    />
  )
}
