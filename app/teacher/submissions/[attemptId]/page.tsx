"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconAlertTriangle,
  IconAward,
  IconChevronLeft,
  IconClock,
  IconEye,
  IconShield,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { DetailSkeleton, QueryError } from "@/components/shared/query-states"
import { SuspiciousBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import {
  useAttemptEventsQuery,
  useAttemptResultQuery,
  useAttemptReviewQuery,
} from "@/hooks/use-attempts"
import { formatDate, formatDurationHuman } from "@/lib/format"
import { SubmissionAnswersTab } from "./_components/submission-answers-tab"
import { SubmissionEventsTab } from "./_components/submission-events-tab"
import { deriveSubmissionMetrics } from "./_components/submission-metrics"
import { SubmissionScoreCards } from "./_components/submission-score-cards"

export default function TeacherSubmissionDetailPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  const resultQuery = useAttemptResultQuery(attemptId)
  const eventsQuery = useAttemptEventsQuery(attemptId)

  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("answers"))
  const [answerFilter, setAnswerFilter] = useQueryState("filter", parseAsString.withDefault("all"))
  const reviewQuery = useAttemptReviewQuery(attemptId, tab === "review")

  if (resultQuery.isLoading) return <DetailSkeleton />
  if (resultQuery.isError) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <QueryError error={resultQuery.error} onRetry={() => resultQuery.refetch()} />
      </div>
    )
  }

  const result = resultQuery.data
  if (!result) return null

  const m = deriveSubmissionMetrics(result, eventsQuery.data)

  const timeHint = m.isTooFast ? (
    <span className="flex items-center gap-1 font-semibold text-[var(--warning)]">
      <IconAlertTriangle className="size-3" aria-hidden /> Bất thường (&lt; 5 phút)
    </span>
  ) : m.startedAt && m.submittedAt ? (
    `Bắt đầu ${formatDate(m.startedAt).split(" ")[1] ?? ""} · Nộp ${formatDate(m.submittedAt).split(" ")[1] ?? ""}`
  ) : result.examDurationMinutes ? (
    `Thời lượng đề: ${result.examDurationMinutes} phút`
  ) : (
    "Thời gian hoàn thành"
  )

  const metadataSummary = (
    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">{m.studentName}</span>
      <span>·</span>
      <span>{m.examTitle}</span>
      {m.durationSeconds !== null && (
        <>
          <span>·</span>
          <span className="flex items-center gap-1 font-mono font-semibold text-foreground tabular-nums">
            <IconClock className="size-3.5 text-muted-foreground" aria-hidden />
            Làm bài: {formatDurationHuman(m.durationSeconds)}
          </span>
        </>
      )}
      {m.submittedAt && (
        <>
          <span>·</span>
          <span className="font-mono tabular-nums">Nộp {formatDate(m.submittedAt)}</span>
        </>
      )}
      {m.isTooFast && (
        <Badge variant="destructive" className="gap-1 text-[11px] font-semibold">
          <IconAlertTriangle className="size-3" aria-hidden /> Nộp quá nhanh
        </Badge>
      )}
      {m.suspicious && <SuspiciousBadge label="Cần kiểm tra" />}
      {m.totalEvents > 0 && !m.suspicious && (
        <SuspiciousBadge label={`${m.totalEvents} sự kiện`} />
      )}
    </span>
  )

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài nộp & Chấm điểm", href: "/teacher/submissions" },
          { label: m.studentName },
        ]}
        title="Chi tiết bài nộp"
        description={metadataSummary}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/submissions">
                <IconChevronLeft data-icon="inline-start" aria-hidden />
                <span>Danh sách</span>
              </Link>
            </Button>
            {m.hasWriting && !m.writingGraded && (
              <Button variant="default" size="sm" className="font-semibold" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward data-icon="inline-start" aria-hidden />
                  <span>Chấm Writing</span>
                </Link>
              </Button>
            )}
            {m.hasWriting && m.writingGraded && (
              <Button variant="outline" size="sm" className="font-medium" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward data-icon="inline-start" aria-hidden />
                  <span>Xem / Sửa chấm Writing</span>
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="hidden items-center rounded-lg border border-border bg-surface px-4 py-2.5 lg:flex">
        {metadataSummary}
      </div>

      <SubmissionScoreCards
        attemptId={attemptId}
        result={result}
        metrics={m}
        timeHint={timeHint}
      />

      <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4">
        <TabsList className="w-fit bg-muted/50 p-1">
          <TabsTrigger value="answers" className="text-xs">
            Bài làm (<span className="font-mono tabular-nums">{result.details.length}</span>)
          </TabsTrigger>
          <TabsTrigger value="review" className="gap-1.5 text-xs">
            <IconEye className="size-3.5" aria-hidden />
            <span>Xem lại đề &amp; bài làm</span>
          </TabsTrigger>
          <TabsTrigger value="log" className="gap-1.5 text-xs">
            <IconShield className="size-3.5" aria-hidden />
            <span>Nhật ký hành vi</span>
            {m.totalEvents > 0 && (
              <Badge variant="destructive" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
                {m.totalEvents}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="review" className="mt-0">
          {reviewQuery.isLoading ? (
            <DetailSkeleton />
          ) : reviewQuery.isError || !reviewQuery.data ? (
            <QueryError
              error={reviewQuery.error}
              onRetry={() => reviewQuery.refetch()}
            />
          ) : (
            <AttemptReviewView
              review={reviewQuery.data}
              result={result}
              attemptId={attemptId}
            />
          )}
        </TabsContent>

        <TabsContent value="answers" className="mt-0">
          <SubmissionAnswersTab
            details={result.details}
            answerFilter={answerFilter}
            onAnswerFilterChange={setAnswerFilter}
            correct={m.correct}
            wrong={m.wrong}
            blank={m.blank}
            writingGraded={m.writingGraded}
          />
        </TabsContent>

        <TabsContent value="log" className="mt-0">
          <SubmissionEventsTab
            events={m.events}
            isLoading={eventsQuery.isLoading}
            isError={eventsQuery.isError}
            error={eventsQuery.error}
            onRetry={() => eventsQuery.refetch()}
            totalEvents={m.totalEvents}
            tabSwitches={m.tabSwitches}
            pastes={m.pastes}
            fullscreenExits={m.fullscreenExits}
            durationSeconds={m.durationSeconds}
            isTooFast={m.isTooFast}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
