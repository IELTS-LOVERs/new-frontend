"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsString, useQueryState } from "nuqs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { SubmissionStatusBadge } from "@/components/shared/status-badge"
import { PageHeader } from "@/components/shared/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconBook,
  IconCalendar,
  IconPlayerPlay,
  IconRefresh,
} from "@tabler/icons-react"
import { ApiError } from "@/lib/api/client"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import {
  formatBand,
  formatDateShort,
  deadlineLabel,
  isDeadlineSoon,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import type { MyAssignment, SubmissionStatus } from "@/lib/api/types"

type TabValue = "todo" | "in_progress" | "done" | "expired"

const TAB_STATUS: Record<TabValue, SubmissionStatus> = {
  todo: "not_started",
  in_progress: "in_progress",
  done: "submitted",
  expired: "expired",
}

const EMPTY_TITLE: Record<TabValue, string> = {
  todo: "Chưa có đề thi nào cần làm",
  in_progress: "Không có đề thi nào đang làm dở",
  done: "Chưa có đề thi nào đã nộp",
  expired: "Không có đề thi nào đã quá hạn",
}

const EMPTY_MESSAGE: Record<TabValue, string> = {
  todo: "Bạn có thể tự luyện tập từ kho đề mở hoặc tham gia lớp học để nhận bài thi do giáo viên giao.",
  in_progress: "Các bài thi đang làm dở sẽ xuất hiện tại đây để bạn tiếp tục.",
  done: "Các đề thi được giao sau khi hoàn thành sẽ hiển thị tại đây.",
  expired: "Không có đề thi nào đã quá hạn.",
}

function AssignmentRow({ item }: { item: MyAssignment }) {
  const soon = isDeadlineSoon(item.deadline)
  const hasAttemptResult =
    (item.submissionStatus === "submitted" || item.submissionStatus === "expired") &&
    Boolean(item.attemptId)

  const metaParts: string[] = []
  if (item.className) metaParts.push(item.className)
  if (item.teacherName) metaParts.push(item.teacherName)
  metaParts.push(`${item.durationMinutes} phút`)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-3 hover:bg-muted/30 transition-colors">
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-heading text-sm font-semibold text-foreground truncate">
            {item.examTitle}
          </h2>
          <SubmissionStatusBadge status={item.submissionStatus} />
          {item.submissionStatus === "not_started" && soon && (
            <Badge variant="warning" className="text-[11px] font-medium">
              Sắp đến hạn
            </Badge>
          )}
        </div>

        <p className="text-xs text-muted-foreground truncate">{metaParts.join(" • ")}</p>

        {item.deadline && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <IconCalendar size={13} className="shrink-0" aria-hidden />
            <span className={cn(soon && "text-[var(--warning)] font-medium")}>
              {deadlineLabel(item.deadline)}
            </span>
            <span className="text-muted-foreground/60">•</span>
            <span>Hạn chót: {formatDateShort(item.deadline)}</span>
          </div>
        )}

        {hasAttemptResult && item.scores?.overallBand != null && (
          <div className="text-xs font-medium text-primary">
            Điểm overall: {formatBand(item.scores.overallBand)}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        {item.submissionStatus === "not_started" && (
          <Button asChild size="sm" variant="default" className="gap-1.5 text-xs font-medium">
            <Link href={`/exam/start/${item.id}`}>
              <IconPlayerPlay size={14} data-icon="inline-start" aria-hidden />
              <span>Bắt đầu làm</span>
            </Link>
          </Button>
        )}

        {item.submissionStatus === "in_progress" && (
          <Button asChild size="sm" variant="default" className="gap-1.5 text-xs font-medium">
            <Link href={item.attemptId ? `/exam/${item.attemptId}` : `/exam/start/${item.id}`}>
              <IconPlayerPlay size={14} data-icon="inline-start" aria-hidden />
              <span>Tiếp tục làm</span>
            </Link>
          </Button>
        )}

        {item.submissionStatus === "submitted" &&
          (item.attemptId ? (
            <Button asChild size="sm" variant="outline" className="text-xs font-medium">
              <Link href={`/student/results/${item.attemptId}`}>Xem kết quả</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled className="text-xs font-medium">
              Chưa có bài làm
            </Button>
          ))}

        {item.submissionStatus === "expired" &&
          (item.attemptId ? (
            <Button asChild size="sm" variant="outline" className="text-xs font-medium">
              <Link href={`/student/results/${item.attemptId}`}>Xem kết quả</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled className="text-xs font-medium opacity-60">
              Đã quá hạn
            </Button>
          ))}
      </div>
    </div>
  )
}

function AssignmentsSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-96 rounded-xl" />
      <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-4 sm:p-5 gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-3 w-80" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-8 w-28" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function StudentExamsPage() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsString.withDefault("todo").withOptions({ shallow: true })
  )

  const assignmentsQuery = useMyAssignmentsQuery({ kind: "mock" })

  const assignments = (assignmentsQuery.data ?? []).filter(
    (item) => !item.examKind || item.examKind === "mock"
  )

  const counts: Record<TabValue, number> = {
    todo: assignments.filter((a) => a.submissionStatus === "not_started").length,
    in_progress: assignments.filter((a) => a.submissionStatus === "in_progress").length,
    done: assignments.filter((a) => a.submissionStatus === "submitted").length,
    expired: assignments.filter((a) => a.submissionStatus === "expired").length,
  }

  const activeTab: TabValue = (["todo", "in_progress", "done", "expired"] as const).includes(
    tab as TabValue
  )
    ? (tab as TabValue)
    : "todo"

  const renderList = (tabValue: TabValue) => {
    const status = TAB_STATUS[tabValue]
    const items = assignments.filter((a) => a.submissionStatus === status)
    if (items.length === 0) {
      return (
        <EmptyState
          icon={IconBook}
          title={EMPTY_TITLE[tabValue]}
          description={EMPTY_MESSAGE[tabValue]}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild size="sm" variant="default" className="font-semibold">
                <Link href="/student/practice">Luyện tập tự do</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/student/classes">Tham gia lớp học</Link>
              </Button>
            </div>
          }
        />
      )
    }
    return (
      <div className="rounded-xl border border-border divide-y divide-border bg-card overflow-hidden">
        {items.map((item) => (
          <AssignmentRow key={item.id} item={item} />
        ))}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Đề thi" },
        ]}
        title="Danh sách đề thi được giao"
        description="Theo dõi tiến độ làm đề thi chính thức (Mock test) từ giáo viên"
      />

      {assignmentsQuery.isLoading ? (
        <AssignmentsSkeleton />
      ) : assignmentsQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">Không tải được danh sách đề thi</p>
          <p className="text-xs text-muted-foreground">
            {assignmentsQuery.error instanceof ApiError
              ? assignmentsQuery.error.message
              : "Đã xảy ra lỗi. Vui lòng thử lại."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            onClick={() => assignmentsQuery.refetch()}
          >
            <IconRefresh size={14} />
            <span>Thử lại</span>
          </Button>
        </div>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(v) => setTab(v === "todo" ? null : v)}
          className="w-full space-y-4"
        >
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="todo" className="text-xs">
              Cần làm ({counts.todo})
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="text-xs">
              Đang làm ({counts.in_progress})
            </TabsTrigger>
            <TabsTrigger value="done" className="text-xs">
              Đã nộp ({counts.done})
            </TabsTrigger>
            <TabsTrigger value="expired" className="text-xs">
              Quá hạn ({counts.expired})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="todo" className="space-y-3">
            {renderList("todo")}
          </TabsContent>

          <TabsContent value="in_progress" className="space-y-3">
            {renderList("in_progress")}
          </TabsContent>

          <TabsContent value="done" className="space-y-3">
            {renderList("done")}
          </TabsContent>

          <TabsContent value="expired" className="space-y-3">
            {renderList("expired")}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
