"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconInfoCircle,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AiSpeakingFeedback,
  ExamKind,
  SpeakingRecording,
} from "@/lib/api/types"
import type { AiJob, FeatureQuotaUsage } from "@/lib/api/types/ai"
import { formatBand } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AiQuotaChip } from "./ai-quota-chip"
import { AiRequestButton } from "./ai-request-button"
import { FluencyMetricsStrip } from "./fluency-metrics-strip"
import { SpeakingTranscriptPlayer } from "./speaking-transcript-player"

export interface SpeakingFeedbackCardProps {
  feedback: AiSpeakingFeedback | null | undefined
  job?: AiJob | null
  quota?: FeatureQuotaUsage | null
  recordings?: SpeakingRecording[]
  role: "teacher" | "student"
  examKind?: ExamKind
  examId?: string
  attemptId?: string
  isLoading?: boolean
  isRequesting?: boolean
  requestError?: unknown
  onRequestFeedback?: (force?: boolean) => void
  className?: string
}

export function SpeakingFeedbackCard({
  feedback,
  job,
  quota,
  recordings = [],
  role,
  examKind,
  examId,
  attemptId,
  isLoading = false,
  isRequesting = false,
  requestError,
  onRequestFeedback,
  className,
}: SpeakingFeedbackCardProps) {
  const [activeIndex, setActiveIndex] = React.useState(0)

  const recordingUrlById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const r of recordings) {
      if (r.url) {
        map.set(r.id, r.url)
        map.set(r.questionId, r.url)
      }
    }
    return map
  }, [recordings])

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex flex-col gap-3 py-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    )
  }

  const isRecordingInvalid409 =
    requestError instanceof ApiError &&
    requestError.status === 409 &&
    requestError.code === "RECORDING_INVALID"

  if (!feedback) {
    return (
      <Card className={className}>
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <IconSparkles className="size-4 text-primary" aria-hidden />
              <span>Chấm Speaking bằng AI (Tham khảo)</span>
            </CardTitle>
            <AiQuotaChip feature="speaking_feedback" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4 text-xs">
          <p className="leading-relaxed text-muted-foreground">
            Hệ thống AI nghe trực tiếp âm thanh để đánh giá ngữ điệu, trọng âm, âm cuối, đo tốc độ nói (WPM) và gợi ý nâng cấp từ vựng + ý tưởng theo 4 tiêu chí IELTS Speaking.
          </p>

          {isRecordingInvalid409 ? (
            <Alert variant="destructive">
              <IconAlertCircle aria-hidden />
              <AlertTitle>Một số bản ghi âm đang được đồng bộ</AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <p>
                  {formatApiError(
                    requestError,
                    "Vẫn còn bản ghi âm đang tải lên máy chủ. Hãy chờ hoàn tất để tránh mất lượt AI."
                  )}
                </p>
                {onRequestFeedback && (
                  <div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={isRequesting}
                      onClick={() => onRequestFeedback(true)}
                      className="h-7 text-xs"
                    >
                      Chấm ngay trên các bản đã tải lên
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          ) : (
            onRequestFeedback && (
              <div>
                <AiRequestButton
                  feature="speaking_feedback"
                  job={job}
                  quota={quota}
                  isSubmitting={isRequesting}
                  submitError={requestError}
                  idleLabel={
                    role === "teacher" ? "Chấm AI Speaking" : "Chấm bằng AI"
                  }
                  onRequest={() => onRequestFeedback(false)}
                />
              </div>
            )
          )}
        </CardContent>
      </Card>
    )
  }

  if (feedback.status === "queued" || feedback.status === "running") {
    return (
      <Card className={className}>
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
            <Spinner className="text-primary" />
            <span>
              AI đang phân tích giọng nói &amp; nội dung Speaking (20–60 giây)…
            </span>
          </div>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (feedback.status === "failed") {
    return (
      <Alert variant="destructive" className={className}>
        <IconAlertCircle aria-hidden />
        <AlertTitle>Chấm AI Speaking chưa thành công</AlertTitle>
        <AlertDescription className="flex flex-col gap-2 text-xs">
          <p>
            {feedback.errorMessage ||
              formatApiError(requestError, "Dịch vụ AI tạm thời gián đoạn.")}
          </p>
          <p className="text-muted-foreground">
            Lượt sử dụng đã được hoàn lại vào hạn mức của bạn.
          </p>
          {onRequestFeedback && (
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isRequesting}
                disabled={isRequesting}
                onClick={() => onRequestFeedback(false)}
                className="gap-1.5"
              >
                <IconRefresh className="size-3.5" aria-hidden />
                Thử lại
              </Button>
            </div>
          )}
        </AlertDescription>
      </Alert>
    )
  }

  const perQuestion = feedback.perQuestion ?? []
  const safeIdx = Math.min(activeIndex, Math.max(0, perQuestion.length - 1))
  const currentQ = perQuestion[safeIdx] ?? null
  const uniqueParts = new Set(
    perQuestion.map((q) => q.part).filter((p): p is 1 | 2 | 3 => p != null)
  )
  const isPartialExam = uniqueParts.size < 3

  const criteriaList = [
    { code: "FC", label: "Trôi chảy", score: feedback.criteria?.fc, comment: feedback.criteriaComments?.fc },
    { code: "P", label: "Phát âm & Ngữ điệu", score: feedback.criteria?.p, comment: feedback.criteriaComments?.p },
    { code: "LR", label: "Từ vựng", score: feedback.criteria?.lr, comment: feedback.criteriaComments?.lr },
    { code: "GRA", label: "Ngữ pháp", score: feedback.criteria?.gra, comment: feedback.criteriaComments?.gra },
  ]

  const activeAudioUrl = currentQ
    ? (recordingUrlById.get(currentQ.recordingId) ??
        recordingUrlById.get(currentQ.questionId) ??
        null)
    : null

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="border-b border-border pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
            <IconSparkles className="size-4 text-primary" aria-hidden />
            <span>Nhận xét AI Speaking</span>
            {feedback.overallBand !== undefined && (
              <Badge variant="categoryBlue" className="tabular-nums">
                Band tổng {formatBand(feedback.overallBand)}
              </Badge>
            )}
          </CardTitle>

          {role === "teacher" && onRequestFeedback && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isRequesting}
              disabled={isRequesting}
              onClick={() => onRequestFeedback(false)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <IconRefresh className="size-3.5" aria-hidden />
              Chấm lại AI
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex items-start gap-2 rounded-lg border border-[var(--info-border)] bg-[var(--info-bg)]/60 px-3 py-2 text-xs text-foreground">
          <IconInfoCircle className="mt-0.5 size-4 shrink-0 text-[var(--info)]" aria-hidden />
          <span>
            Đánh giá tham khảo từ AI — không phải điểm chính thức của giáo viên.
          </span>
        </div>

        {isPartialExam && (
          <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]/45">
            <IconInfoCircle className="text-[var(--warning)]" aria-hidden />
            <AlertDescription className="text-xs text-foreground">
              Kết quả chỉ dựa trên một phần bài thi — luyện đủ 3 Part để đánh giá toàn diện hơn.
            </AlertDescription>
          </Alert>
        )}

        {/* 4 Criteria Pills */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {criteriaList.map((c) => (
            <div
              key={c.code}
              className="flex flex-col gap-1 rounded-lg border border-border bg-bg-subtle/45 p-3"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {c.label}
                </span>
                <Badge variant="outline" className="font-mono text-xs font-bold tabular-nums">
                  {formatBand(c.score)}
                </Badge>
              </div>
              {c.comment && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {c.comment}
                </p>
              )}
            </div>
          ))}
        </div>

        {feedback.overallCommentVi && (
          <div className="rounded-lg border border-border bg-bg-subtle/50 p-3 text-xs leading-relaxed">
            <span className="font-semibold text-foreground">Nhận xét tổng quan: </span>
            <span className="text-muted-foreground">{feedback.overallCommentVi}</span>
          </div>
        )}

        {perQuestion.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {perQuestion.map((pq, idx) => (
              <Button
                key={pq.questionId}
                type="button"
                size="sm"
                variant={safeIdx === idx ? "default" : "outline"}
                onClick={() => setActiveIndex(idx)}
                className="h-7 text-xs"
              >
                {pq.part ? `Part ${pq.part} · ` : ""}Câu {idx + 1}
              </Button>
            ))}
          </div>
        )}

        {currentQ && (
          <div className="flex flex-col gap-4">
            <FluencyMetricsStrip metrics={currentQ.metrics} />

            {/* 2-Column Layout: Left TranscriptPlayer, Right Nâng cấp */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
              <SpeakingTranscriptPlayer
                question={currentQ}
                audioUrl={activeAudioUrl}
                examKind={examKind}
                examId={examId}
              />

              <div className="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle/35 p-3.5">
                <h3 className="font-heading text-sm font-bold text-foreground">
                  Nâng cấp bài nói
                </h3>

                {currentQ.improvedVocab && (
                  <div className="space-y-1 rounded-lg border border-border bg-surface p-3 text-xs">
                    <span className="font-semibold text-primary">
                      Nâng cấp từ vựng
                    </span>
                    <p className="leading-relaxed text-foreground">
                      {currentQ.improvedVocab}
                    </p>
                  </div>
                )}

                {(currentQ.improvedIdea || currentQ.improvedAnswer) && (
                  <div className="space-y-1 rounded-lg border border-border bg-surface p-3 text-xs">
                    <span className="font-semibold text-[var(--cat-teal-foreground)]">
                      Nâng cấp idea
                    </span>
                    <p className="leading-relaxed text-foreground">
                      {currentQ.improvedIdea || currentQ.improvedAnswer}
                    </p>
                  </div>
                )}

                {currentQ.upgradedVocabulary.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-2.5">
                    <span className="text-xs font-semibold text-foreground">
                      Từ vựng mới
                    </span>
                    <div className="flex flex-col gap-2">
                      {currentQ.upgradedVocabulary.map((vocab, idx) => (
                        <div
                          key={`${vocab.word}-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-lg border border-border bg-surface p-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <span className="font-semibold text-foreground">
                                {vocab.word}
                              </span>
                              {vocab.ipa && (
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {vocab.ipa}
                                </span>
                              )}
                            </div>
                            <p className="text-muted-foreground">{vocab.meaningVi}</p>
                          </div>

                          <SaveWordButton
                            word={vocab.word}
                            size="sm"
                            variant="outline"
                            checkExists
                            payload={{
                              word: vocab.word,
                              meaningVi: vocab.meaningVi,
                              ...(vocab.ipa ? { ipa: vocab.ipa } : {}),
                              source: {
                                type: "speaking_builder",
                                ...(examId ? { examId } : {}),
                                ...(attemptId ? { attemptId } : {}),
                              },
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
