"use client"

import * as React from "react"
import { IconAward, IconClock, IconEdit, IconSparkles } from "@tabler/icons-react"
import { toast } from "sonner"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { writingTagLabel } from "@/features/analytics/components/student-insights"
import { BandUpRewriteList } from "@/features/ai-feedback/band-up-rewrite-list"
import {
  useAiWritingFeedbackQuery,
  useRequestAiWritingFeedbackMutation,
} from "@/features/ai-feedback/use-ai-writing-feedback"
import { WritingErrorOverlay } from "@/features/ai-feedback/writing-error-overlay"
import { WritingFeedbackCard } from "@/features/ai-feedback/writing-feedback-card"
import { RevisionWorkspace } from "@/features/writing-revision/components/revision-workspace"
import { useWritingRevisionsQuery } from "@/features/writing-revision/hooks/use-revision"
import { normalizeEssayText } from "@/features/writing-revision/lib/essay-text"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AttemptGradingRequestSummary,
  AttemptResultDetail,
  WritingReview,
} from "@/lib/api/types"
import { BookTeacherGradingButton } from "@/features/billing/components/book-teacher-grading-button"
import { formatBand } from "@/lib/format"

export interface ResultWritingReviewProps {
  attemptId?: string
  hasWritingSection: boolean
  isWritingGraded: boolean
  isScoreHidden?: boolean
  revisionAvailable?: boolean
  writingReview: WritingReview | null | undefined
  gradingRequests?: AttemptGradingRequestSummary[]
  details?: AttemptResultDetail[]
}

function WritingCriteria({
  items,
}: {
  items: Array<{ label: string; score?: number | null; comment?: string | null }>
}) {
  const hasScores = items.some((item) => typeof item.score === "number")
  const commentedItems = items.filter((item) => item.comment && item.comment.trim().length > 0)

  if (!hasScores && commentedItems.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      {hasScores && (
        <dl className="grid grid-cols-4 divide-x border-y py-2">
          {items.map((item) => (
            <div key={item.label} className="px-2 first:pl-0">
              <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
              <dd className="text-sm font-semibold tracking-[-0.03em] tabular-nums">
                {typeof item.score === "number" ? formatBand(item.score) : "—"}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {commentedItems.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-md border border-border bg-surface/80 p-2.5">
          {commentedItems.map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5 text-xs">
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px] font-semibold">
                  {item.label}
                </Badge>
                {typeof item.score === "number" && (
                  <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                    {formatBand(item.score)}
                  </span>
                )}
              </div>
              <p className="leading-relaxed whitespace-pre-line text-muted-foreground">
                {item.comment?.trim()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function extractEssayMap(
  details: readonly AttemptResultDetail[] = []
): Record<1 | 2, string> {
  const map: Record<1 | 2, string> = { 1: "", 2: "" }
  for (const d of details) {
    if (d.groupType === "writing_task_1" && !map[1]) {
      map[1] = normalizeEssayText(d.studentAnswer ?? "")
    } else if (d.groupType === "writing_task_2" && !map[2]) {
      map[2] = normalizeEssayText(d.studentAnswer ?? "")
    }
  }
  return map
}

export function ResultWritingReview({
  attemptId = "",
  hasWritingSection,
  isWritingGraded,
  isScoreHidden = false,
  revisionAvailable = false,
  writingReview,
  gradingRequests,
  details = [],
}: ResultWritingReviewProps) {
  const [activeTab, setActiveTab] = React.useState<"teacher" | "revision" | "ai">("teacher")
  const [revisionTask, setRevisionTask] = React.useState<1 | 2>(1)
  const [aiTask, setAiTask] = React.useState<1 | 2>(1)

  const canQueryExtras = hasWritingSection && !isScoreHidden && Boolean(attemptId)

  const revisionsQuery = useWritingRevisionsQuery(
    attemptId,
    canQueryExtras && (revisionAvailable || activeTab === "revision")
  )
  const aiFeedbackQuery = useAiWritingFeedbackQuery(
    attemptId,
    canQueryExtras && activeTab === "ai"
  )
  const requestAiMutation = useRequestAiWritingFeedbackMutation(attemptId)

  const essayByTask = React.useMemo(() => extractEssayMap(details), [details])

  const publishedRevisions = React.useMemo(
    () => revisionsQuery.data?.items ?? [],
    [revisionsQuery.data]
  )

  const aiTasks = React.useMemo(
    () => aiFeedbackQuery.data?.feedback?.tasks ?? [],
    [aiFeedbackQuery.data?.feedback?.tasks]
  )

  if (!hasWritingSection || isScoreHidden) return null

  const activeRevision =
    publishedRevisions.find((r) => r.task === revisionTask) ?? publishedRevisions[0] ?? null
  const activeAiTaskFeedback =
    aiTasks.find((t) => t.task === aiTask) ?? aiTasks[0] ?? null

  const handleRequestAi = async () => {
    try {
      await requestAiMutation.mutateAsync()
      toast.success("Đã gửi yêu cầu phân tích Writing bằng AI.")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gửi yêu cầu chấm AI."))
    }
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as "teacher" | "revision" | "ai")}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="teacher" className="gap-1.5 text-xs">
            <IconAward className="size-3.5" aria-hidden />
            Nhận xét GV
          </TabsTrigger>
          <TabsTrigger value="revision" className="gap-1.5 text-xs">
            <IconEdit className="size-3.5" aria-hidden />
            Bài sửa
            {revisionAvailable && (
              <Badge variant="success" className="ml-0.5 h-4 px-1.5 text-[10px]">
                Mới
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="ai" className="gap-1.5 text-xs">
            <IconSparkles className="size-3.5" aria-hidden />
            AI chấm
          </TabsTrigger>
        </TabsList>
      </div>

      {/* Tab 1: Nhận xét GV */}
      <TabsContent value="teacher" className="mt-0">
        {isWritingGraded && writingReview ? (
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2">
                <IconAward size={18} className="text-primary" aria-hidden />
                <span>Nhận xét &amp; Đánh giá Writing từ Giáo viên</span>
              </CardTitle>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {writingReview.task1 && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-foreground">
                        Task 1: Báo cáo
                      </span>
                      <Badge variant="outline" className="font-semibold tabular-nums">
                        Band {formatBand(writingReview.task1.score)}
                      </Badge>
                    </div>
                    {(writingReview.task1.criteria || writingReview.task1.criteriaComments) && (
                      <WritingCriteria
                        items={[
                          {
                            label: "TA",
                            score: writingReview.task1.criteria?.ta,
                            comment: writingReview.task1.criteriaComments?.ta,
                          },
                          {
                            label: "CC",
                            score: writingReview.task1.criteria?.cc,
                            comment: writingReview.task1.criteriaComments?.cc,
                          },
                          {
                            label: "LR",
                            score: writingReview.task1.criteria?.lr,
                            comment: writingReview.task1.criteriaComments?.lr,
                          },
                          {
                            label: "GRA",
                            score: writingReview.task1.criteria?.gra,
                            comment: writingReview.task1.criteriaComments?.gra,
                          },
                        ]}
                      />
                    )}
                    {writingReview.task1.comment && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {writingReview.task1.comment}
                      </p>
                    )}
                  </div>
                )}

                {writingReview.task2 && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-foreground">
                        Task 2: Bài luận
                      </span>
                      <Badge variant="outline" className="font-semibold tabular-nums">
                        Band {formatBand(writingReview.task2.score)}
                      </Badge>
                    </div>
                    {(writingReview.task2.criteria || writingReview.task2.criteriaComments) && (
                      <WritingCriteria
                        items={[
                          {
                            label: "TR",
                            score: writingReview.task2.criteria?.tr,
                            comment: writingReview.task2.criteriaComments?.tr,
                          },
                          {
                            label: "CC",
                            score: writingReview.task2.criteria?.cc,
                            comment: writingReview.task2.criteriaComments?.cc,
                          },
                          {
                            label: "LR",
                            score: writingReview.task2.criteria?.lr,
                            comment: writingReview.task2.criteriaComments?.lr,
                          },
                          {
                            label: "GRA",
                            score: writingReview.task2.criteria?.gra,
                            comment: writingReview.task2.criteriaComments?.gra,
                          },
                        ]}
                      />
                    )}
                    {writingReview.task2.comment && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {writingReview.task2.comment}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {Boolean(writingReview.errorTags?.length) && (
                <div className="flex flex-wrap gap-1.5">
                  {writingReview.errorTags?.map((tag) => (
                    <Badge key={tag} variant="categoryOrange">
                      {writingTagLabel(tag)}
                    </Badge>
                  ))}
                </div>
              )}
              {writingReview.generalFeedback && (
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-bg-subtle/50 p-3.5 text-xs leading-relaxed">
                  <span className="font-semibold text-foreground">
                    Nhận xét chung của giáo viên:
                  </span>
                  <p className="text-muted-foreground">
                    {writingReview.generalFeedback}
                  </p>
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
                Phần thi Writing đang trong hàng đợi chấm điểm
              </h2>
              <p className="max-w-md text-xs text-muted-foreground">
                Giáo viên phụ trách lớp sẽ sớm chấm và nhận xét chi tiết Task 1 &amp;
                Task 2. Điểm tổng chính thức sẽ được cập nhật ngay sau đó.
              </p>
            </div>

            {attemptId && (
              <BookTeacherGradingButton
                attemptId={attemptId}
                skill="writing"
                hasHumanReview={isWritingGraded}
                isScoreHidden={isScoreHidden}
                initialRequests={gradingRequests}
              />
            )}
          </div>
        )}
      </TabsContent>

      {/* Tab 2: Bài sửa (Suggest Mode) */}
      <TabsContent value="revision" className="mt-0">
        {revisionsQuery.isLoading ? (
          <Card>
            <CardContent className="flex flex-col gap-3 py-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        ) : revisionsQuery.isError ? (
          <QueryError
            error={revisionsQuery.error}
            fallbackMessage="Không tải được bài sửa chi tiết từ giáo viên."
            onRetry={() => void revisionsQuery.refetch()}
          />
        ) : activeRevision && attemptId ? (
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <IconEdit className="size-4 text-primary" aria-hidden />
                  <span>Bài sửa chi tiết từ giáo viên</span>
                </CardTitle>
                {publishedRevisions.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    {publishedRevisions.map((rev) => (
                      <Button
                        key={rev.task}
                        type="button"
                        size="sm"
                        variant={activeRevision.task === rev.task ? "default" : "outline"}
                        onClick={() => setRevisionTask(rev.task)}
                        className="h-7 px-2.5 text-xs"
                      >
                        Task {rev.task}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <RevisionWorkspace
                key={`stu-rev-${activeRevision.task}`}
                attemptId={attemptId}
                task={activeRevision.task}
                role="student"
                initialRevision={activeRevision}
                fallbackStudentContent={activeRevision.baseText}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-bg-subtle/30 p-6 text-center">
            <div className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <IconEdit size={18} aria-hidden />
            </div>
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Chưa có bài sửa chi tiết
            </h2>
            <p className="max-w-md text-xs text-muted-foreground">
              Giáo viên chưa công bố bản sửa từng câu (Suggest Mode) cho bài viết này.
            </p>
          </div>
        )}
      </TabsContent>

      {/* Tab 3: AI chấm */}
      <TabsContent value="ai" className="mt-0 flex flex-col gap-4">
        {aiFeedbackQuery.isError ? (
          <QueryError
            error={aiFeedbackQuery.error}
            fallbackMessage="Không tải được kết quả chấm AI Writing."
            onRetry={() => void aiFeedbackQuery.refetch()}
          />
        ) : (
        <WritingFeedbackCard
          feedback={aiFeedbackQuery.data?.feedback}
          role="student"
          isLoading={aiFeedbackQuery.isLoading}
          isRequesting={requestAiMutation.isPending}
          requestError={requestAiMutation.error}
          activeTask={activeAiTaskFeedback?.task ?? aiTask}
          onActiveTaskChange={setAiTask}
          onRequestFeedback={attemptId ? () => void handleRequestAi() : undefined}
        />
        )}

        {aiFeedbackQuery.data?.feedback?.status === "succeeded" &&
          activeAiTaskFeedback && (
            <Card>
              <CardHeader className="border-b border-border pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-sm">
                    Phân tích lỗi chi tiết &amp; Câu viết lại (Task{" "}
                    {activeAiTaskFeedback.task})
                  </CardTitle>
                  {aiTasks.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      {aiTasks.map((t) => (
                        <Button
                          key={t.task}
                          type="button"
                          size="sm"
                          variant={
                            activeAiTaskFeedback.task === t.task
                              ? "default"
                              : "outline"
                          }
                          onClick={() => setAiTask(t.task)}
                          className="h-7 px-2.5 text-xs"
                        >
                          Task {t.task}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5 pt-4">
                <WritingErrorOverlay
                  essayText={essayByTask[activeAiTaskFeedback.task] ?? ""}
                  errors={activeAiTaskFeedback.errors}
                />
                <BandUpRewriteList rewrites={activeAiTaskFeedback.bandUpRewrites} />
              </CardContent>
            </Card>
          )}
      </TabsContent>
    </Tabs>
  )
}
