"use client"

import * as React from "react"
import { QueryClientContext } from "@tanstack/react-query"
import { IconAward, IconClock, IconMicrophone, IconSparkles } from "@tabler/icons-react"
import { toast } from "sonner"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SpeakingFeedbackCard } from "@/features/ai-feedback/speaking-feedback-card"
import { useMyAiQuotaQuery } from "@/features/ai-feedback/use-ai-job"
import {
  useAiSpeakingFeedbackQuery,
  useRequestAiSpeakingFeedbackMutation,
} from "@/features/ai-feedback/use-ai-speaking-feedback"
import { useAttemptRecordingsQuery } from "@/hooks/use-speaking"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AttemptGradingRequestSummary,
  ExamKind,
  SpeakingEvaluation,
} from "@/lib/api/types"
import { BookTeacherGradingButton } from "@/features/billing/components/book-teacher-grading-button"
import { formatBand, formatDuration } from "@/lib/format"

export interface ResultSpeakingReviewProps {
  attemptId?: string
  examId?: string
  examKind?: ExamKind
  hasSpeakingSection: boolean
  isScoreHidden?: boolean
  speakingEvaluation: SpeakingEvaluation | null | undefined
  gradingRequests?: AttemptGradingRequestSummary[]
}

export function ResultSpeakingReview(props: ResultSpeakingReviewProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (!props.hasSpeakingSection || props.isScoreHidden || !queryClient) {
    return null
  }
  return <ResultSpeakingReviewInner {...props} />
}

function ResultSpeakingReviewInner({
  attemptId = "",
  examId,
  examKind,
  isScoreHidden = false,
  speakingEvaluation,
  gradingRequests,
}: ResultSpeakingReviewProps) {
  const [activeTab, setActiveTab] = React.useState<"teacher" | "ai">("teacher")

  const recordingsQuery = useAttemptRecordingsQuery(attemptId, Boolean(attemptId))
  const aiQuery = useAiSpeakingFeedbackQuery(attemptId, Boolean(attemptId))
  const requestAiMutation = useRequestAiSpeakingFeedbackMutation(attemptId)
  const quotaQuery = useMyAiQuotaQuery(activeTab === "ai")

  const recordings = recordingsQuery.data?.items ?? []
  const selectedRecordings = recordings.filter((r) => r.isSelected)
  const displayRecordings =
    selectedRecordings.length > 0 ? selectedRecordings : recordings

  const handleRequestAi = async (force = false) => {
    try {
      await requestAiMutation.mutateAsync({ force })
      toast.success("Đã gửi yêu cầu phân tích Speaking bằng AI.")
      setActiveTab("ai")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gửi yêu cầu chấm AI Speaking."))
    }
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as "teacher" | "ai")}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="teacher" className="gap-1.5 text-xs">
            <IconAward className="size-3.5" aria-hidden />
            Nhận xét GV &amp; Bản ghi âm
          </TabsTrigger>
          <TabsTrigger value="ai" className="gap-1.5 text-xs">
            <IconSparkles className="size-3.5" aria-hidden />
            AI chấm Speaking
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="teacher" className="mt-0 flex flex-col gap-4">
        {speakingEvaluation ? (
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <IconAward size={18} className="text-primary" aria-hidden />
                  <span>Đánh giá Speaking từ Giáo viên</span>
                </CardTitle>
                <Badge variant="default" className="font-mono font-bold tabular-nums">
                  Band tổng {formatBand(speakingEvaluation.overallBand)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              {speakingEvaluation.criteria && (
                <dl className="grid grid-cols-2 divide-x divide-border rounded-lg border border-border bg-bg-subtle/40 py-2.5 sm:grid-cols-4">
                  {[
                    { label: "Độ trôi chảy & mạch lạc (FC)", val: speakingEvaluation.criteria.fc },
                    { label: "Vốn từ vựng (LR)", val: speakingEvaluation.criteria.lr },
                    { label: "Ngữ pháp (GRA)", val: speakingEvaluation.criteria.gra },
                    { label: "Phát âm (P)", val: speakingEvaluation.criteria.p },
                  ].map((c) => (
                    <div key={c.label} className="px-3 text-center">
                      <dt className="text-[11px] text-muted-foreground">{c.label}</dt>
                      <dd className="text-base font-bold text-foreground tabular-nums">
                        {formatBand(c.val)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {speakingEvaluation.notes && (
                <div className="rounded-lg border border-border bg-bg-subtle/45 p-3 text-xs leading-relaxed">
                  <span className="font-semibold text-foreground">Nhận xét chung: </span>
                  <span className="text-muted-foreground">{speakingEvaluation.notes}</span>
                </div>
              )}

              {speakingEvaluation.nextFocus && (
                <div className="rounded-lg border border-primary/25 bg-primary-soft/35 p-3 text-xs leading-relaxed">
                  <span className="font-semibold text-primary">Trọng tâm tiếp theo: </span>
                  <span className="text-foreground">{speakingEvaluation.nextFocus}</span>
                </div>
              )}

              {speakingEvaluation.perQuestion && speakingEvaluation.perQuestion.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Ghi chú theo từng câu:
                  </span>
                  {speakingEvaluation.perQuestion.map((pq, idx) => (
                    <div
                      key={pq.questionId}
                      className="rounded-lg border border-border bg-surface p-3 text-xs"
                    >
                      <div className="font-semibold text-foreground">Câu {idx + 1}</div>
                      {pq.note && (
                        <p className="mt-1 text-muted-foreground">{pq.note}</p>
                      )}
                      {pq.markers && pq.markers.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {pq.markers.map((m, mIdx) => (
                            <li
                              key={`marker-${mIdx}`}
                              className="flex items-center gap-2 text-[11px]"
                            >
                              <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                                {formatDuration(m.atSec)}
                              </Badge>
                              <span className="text-foreground">{m.note}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-bg-subtle/30 p-5 text-center">
              <div className="inline-flex size-9 items-center justify-center rounded-lg bg-[var(--pending-bg)] text-[var(--pending)]">
                <IconClock size={18} aria-hidden />
              </div>
              <h2 className="font-heading text-sm font-semibold text-foreground">
                {examKind === "practice"
                  ? "Bài luyện Speaking chưa có đánh giá của giáo viên"
                  : "Chờ chấm Speaking"}
              </h2>
              <p className="max-w-md text-xs text-muted-foreground">
                {examKind === "practice"
                  ? "Bạn có thể nghe lại các bản thu âm bên dưới hoặc chuyển sang tab AI chấm Speaking để nhận phân tích tự động."
                  : "Giáo viên sẽ nghe bản ghi âm của bạn và cập nhật điểm cùng nhận xét chi tiết."}
              </p>
            </div>

            {attemptId && (
              <BookTeacherGradingButton
                attemptId={attemptId}
                skill="speaking"
                hasHumanReview={Boolean(speakingEvaluation)}
                isScoreHidden={isScoreHidden}
                initialRequests={gradingRequests}
              />
            )}
          </div>
        )}

        {recordingsQuery.isLoading ? (
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </CardContent>
          </Card>
        ) : recordingsQuery.isError ? (
          <QueryError
            error={recordingsQuery.error}
            fallbackMessage="Không tải được danh sách bản ghi âm đã nộp."
            onRetry={() => void recordingsQuery.refetch()}
          />
        ) : displayRecordings.length > 0 && (
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <IconMicrophone className="size-4 text-primary" aria-hidden />
                <span>Bản ghi âm đã nộp ({displayRecordings.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4">
              {displayRecordings.map((rec, idx) => (
                <div
                  key={rec.id}
                  className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      Part {rec.part} · Câu {idx + 1} (Lần {rec.take})
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatDuration(Math.round((rec.durationMs ?? 0) / 1000))}
                    </span>
                  </div>
                  {rec.url && (
                    <audio controls src={rec.url} className="h-8 w-full" />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="ai" className="mt-0">
        {aiQuery.isError ? (
          <QueryError
            error={aiQuery.error}
            fallbackMessage="Không tải được kết quả AI chấm Speaking."
            onRetry={() => void aiQuery.refetch()}
          />
        ) : (
        <SpeakingFeedbackCard
          feedback={aiQuery.data?.feedback}
          quota={quotaQuery.data?.items?.speaking_feedback ?? null}
          recordings={displayRecordings}
          role="student"
          examKind={examKind}
          examId={examId}
          attemptId={attemptId}
          isLoading={aiQuery.isLoading}
          isRequesting={requestAiMutation.isPending}
          requestError={requestAiMutation.error}
          onRequestFeedback={(force) => void handleRequestAi(Boolean(force))}
        />
        )}
      </TabsContent>
    </Tabs>
  )
}
