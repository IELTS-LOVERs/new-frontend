"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconCheck,
  IconInfoCircle,
  IconRefresh,
  IconSparkles,
  IconTargetArrow,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  AiWritingFeedback,
  AiWritingFeedbackSummary,
  AiWritingTaskFeedback,
} from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AiQuotaChip } from "./ai-quota-chip"

export interface WritingFeedbackCardProps {
  feedback: AiWritingFeedback | AiWritingFeedbackSummary | null | undefined
  role: "teacher" | "student"
  isLoading?: boolean
  isRequesting?: boolean
  requestError?: unknown
  activeTask?: 1 | 2
  onActiveTaskChange?: (task: 1 | 2) => void
  onRequestFeedback?: () => void
  className?: string
}

function CriteriaSummary({ task }: { task: AiWritingTaskFeedback }) {
  const firstLabel = task.task === 1 ? "TA" : "TR"
  const firstScore = task.task === 1 ? task.criteria.ta : task.criteria.tr
  const firstComment =
    task.task === 1 ? task.criteriaComments.ta : task.criteriaComments.tr

  const rows = [
    { label: firstLabel, score: firstScore, comment: firstComment },
    { label: "CC", score: task.criteria.cc, comment: task.criteriaComments.cc },
    { label: "LR", score: task.criteria.lr, comment: task.criteriaComments.lr },
    { label: "GRA", score: task.criteria.gra, comment: task.criteriaComments.gra },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 divide-x rounded-lg border border-border bg-bg-subtle/50 py-2">
        {rows.map((r) => (
          <div key={r.label} className="px-2.5 text-center">
            <div className="text-[11px] font-medium text-muted-foreground">
              {r.label}
            </div>
            <div className="text-sm font-bold text-foreground tabular-nums">
              {formatBand(r.score)}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {rows.map((r) =>
          r.comment ? (
            <div
              key={`c-${r.label}`}
              className="rounded-md border border-border bg-surface p-2.5 text-xs"
            >
              <div className="mb-1 flex items-center gap-1.5">
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                  {r.label}
                </Badge>
                <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                  {formatBand(r.score)}
                </span>
              </div>
              <p className="leading-relaxed text-muted-foreground">{r.comment}</p>
            </div>
          ) : null
        )}
      </div>
    </div>
  )
}

export function WritingFeedbackCard({
  feedback,
  role,
  isLoading = false,
  isRequesting = false,
  requestError,
  activeTask,
  onActiveTaskChange,
  onRequestFeedback,
  className,
}: WritingFeedbackCardProps) {
  const [selectedTask, setSelectedTask] = React.useState<1 | 2>(activeTask ?? 1)
  const effectiveSelectedTask = activeTask ?? selectedTask
  const showTaskSwitcher = !activeTask || Boolean(onActiveTaskChange)

  const handleSelectTask = (taskNum: 1 | 2) => {
    setSelectedTask(taskNum)
    onActiveTaskChange?.(taskNum)
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex flex-col gap-3 py-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-28 w-full" />
        </CardContent>
      </Card>
    )
  }

  // Not requested yet
  if (!feedback) {
    return (
      <Card className={className}>
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <IconSparkles className="size-4 text-primary" aria-hidden />
              <span>Chấm AI 3 tầng (Tham khảo)</span>
            </CardTitle>
            <AiQuotaChip feature="writing_feedback" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4 text-xs">
          <p className="leading-relaxed text-muted-foreground">
            Hệ thống AI phân tích bài viết theo 4 tiêu chí IELTS, chỉ ra vị trí lỗi cụ thể theo từng nhóm (ngữ pháp, từ vựng, collocation, liên kết) và gợi ý câu viết lại nâng band.
          </p>
          {Boolean(requestError) && (
            <Alert variant="destructive">
              <IconAlertCircle aria-hidden />
              <AlertTitle>Không thể gửi yêu cầu chấm AI</AlertTitle>
              <AlertDescription>
                {formatApiError(requestError, "Vui lòng thử lại sau.")}
              </AlertDescription>
            </Alert>
          )}
          {onRequestFeedback && (
            <div>
              <Button
                type="button"
                size="sm"
                isLoading={isRequesting}
                disabled={isRequesting}
                onClick={onRequestFeedback}
                className="gap-1.5 font-semibold"
              >
                <IconSparkles className="size-4" aria-hidden />
                {role === "teacher" ? "Chấm AI 3 tầng" : "Phân tích bằng AI"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  // Queued / Running
  if (feedback.status === "queued" || feedback.status === "running") {
    return (
      <Card className={className}>
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
            <Spinner className="text-primary" />
            <span>AI đang phân tích bài viết (thường mất 20–60 giây)…</span>
          </div>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    )
  }

  // Failed
  if (feedback.status === "failed") {
    return (
      <Alert variant="destructive" className={className}>
        <IconAlertCircle aria-hidden />
        <AlertTitle>Chấm AI chưa thành công</AlertTitle>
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
                onClick={onRequestFeedback}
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

  const tasks = feedback.tasks ?? []
  const currentTask =
    tasks.find((t) => t.task === effectiveSelectedTask) ?? tasks[0] ?? null

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="border-b border-border pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <IconSparkles className="size-4 text-primary" aria-hidden />
            <span>Nhận xét AI 3 tầng</span>
            {feedback.overallWritingScore !== undefined && (
              <Badge variant="categoryBlue" className="tabular-nums">
                AI Band {formatBand(feedback.overallWritingScore)}
              </Badge>
            )}
          </CardTitle>

          <div className="flex flex-wrap items-center gap-2">
            {tasks.length > 1 && showTaskSwitcher && (
              <div className="flex items-center gap-1">
                {tasks.map((t) => (
                  <Button
                    key={t.task}
                    type="button"
                    size="sm"
                    variant={currentTask?.task === t.task ? "default" : "outline"}
                    onClick={() => handleSelectTask(t.task)}
                    className="h-7 px-2.5 text-xs"
                  >
                    Task {t.task}
                  </Button>
                ))}
              </div>
            )}
            {role === "teacher" && onRequestFeedback && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isRequesting}
                disabled={isRequesting}
                onClick={onRequestFeedback}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <IconRefresh className="size-3.5" aria-hidden />
                Chấm lại AI
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 pt-4">
        {/* Strict reference disclaimer (Invariant I1) */}
        <div className="flex items-start gap-2 rounded-lg border border-[var(--info-border)] bg-[var(--info-bg)]/60 px-3 py-2 text-xs text-foreground">
          <IconInfoCircle className="mt-0.5 size-4 shrink-0 text-[var(--info)]" aria-hidden />
          <span>
            Đánh giá tham khảo từ AI — không phải điểm chính thức của giáo viên.
          </span>
        </div>

        {Boolean(requestError) && (
          <Alert variant="destructive">
            <IconAlertCircle aria-hidden />
            <AlertDescription>
              {formatApiError(requestError, "Không thể chạy lại AI lúc này.")}
            </AlertDescription>
          </Alert>
        )}

        {currentTask && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">
                Task {currentTask.task} · Band tham khảo{" "}
                <span className="font-mono text-primary tabular-nums">
                  {formatBand(currentTask.taskBand)}
                </span>
              </span>
              <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
                {currentTask.wordCount} từ
              </Badge>
            </div>

            <CriteriaSummary task={currentTask} />

            {currentTask.strengths.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--success-border)]/60 bg-[var(--success-bg)]/25 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--success)]">
                  <IconCheck className="size-3.5" aria-hidden />
                  Điểm mạnh
                </div>
                <ul className="list-disc space-y-1 pl-4 text-foreground">
                  {currentTask.strengths.map((s, idx) => (
                    <li key={`str-${idx}`}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {currentTask.priorities.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--warning-border)]/60 bg-[var(--warning-bg)]/25 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--warning)]">
                  <IconTargetArrow className="size-3.5" aria-hidden />
                  Ưu tiên cải thiện ngay
                </div>
                <ul className="list-disc space-y-1 pl-4 text-foreground">
                  {currentTask.priorities.map((p, idx) => (
                    <li key={`pri-${idx}`}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {currentTask.overallCommentVi && (
              <div className="rounded-lg border border-border bg-bg-subtle/50 p-3 text-xs leading-relaxed">
                <div className="mb-1 font-semibold text-foreground">
                  Nhận xét tổng quan Task {currentTask.task}
                </div>
                <p className="text-muted-foreground">{currentTask.overallCommentVi}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
