"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconBook,
  IconCalendar,
  IconClockHour4,
  IconFilterOff,
  IconPlayerPlay,
  IconRefresh,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import {
  StartExamDialog,
  type StartExamDialogTarget,
} from "@/components/shared/start-exam-dialog"
import { SubmissionStatusBadge } from "@/components/shared/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { formatApiError } from "@/lib/api/error-messages"
import type { MyAssignment, SubmissionStatus } from "@/lib/api/types"
import {
  deadlineLabel,
  formatBand,
  formatDateShort,
  isDeadlineSoon,
  SKILL_LABEL,
} from "@/lib/format"
import { cn } from "@/lib/utils"

type TabValue = "todo" | "in_progress" | "done" | "expired"

const VALID_TABS: readonly TabValue[] = ["todo", "in_progress", "done", "expired"]

const TAB_STATUS: Record<TabValue, SubmissionStatus> = {
  todo: "not_started",
  in_progress: "in_progress",
  done: "submitted",
  expired: "expired",
}

const STATUS_TO_TAB: Record<SubmissionStatus, TabValue> = {
  not_started: "todo",
  in_progress: "in_progress",
  submitted: "done",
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

interface AssignmentRowProps {
  item: MyAssignment
  onOpenStartDialog: (assignment: MyAssignment) => void
}

function AssignmentRow({ item, onOpenStartDialog }: AssignmentRowProps) {
  const soon = isDeadlineSoon(item.deadline)
  const hasAttemptResult =
    (item.submissionStatus === "submitted" || item.submissionStatus === "expired") &&
    Boolean(item.attemptId)

  const metaParts: string[] = []
  if (item.className) metaParts.push(item.className)
  if (item.teacherName) metaParts.push(item.teacherName)
  metaParts.push(`${item.durationMinutes} phút`)

  return (
    <div className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-item-hover sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate font-heading text-sm font-semibold text-foreground">
            {item.examTitle}
          </h2>
          <SubmissionStatusBadge status={item.submissionStatus} />
          <Badge variant={item.examKind === "practice" ? "categoryTeal" : "categoryBlue"}>
            {item.examKind === "practice" ? "Bài luyện tập" : "Đề thi thử"}
          </Badge>
          {item.showScore === false && <Badge variant="warning">Ẩn điểm</Badge>}
          {item.submissionStatus === "not_started" && soon && (
            <Badge variant="warning" className="rounded-md text-[11px] font-medium">
              Sắp đến hạn
            </Badge>
          )}
        </div>

        <p className="truncate text-xs text-muted-foreground tabular-nums">
          {metaParts.join(" · ")}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {(item.skills ?? []).map((skill) => (
            <Badge key={skill} variant={skill === "listening" ? "categoryBlue" : skill === "reading" ? "categoryTeal" : "categoryOrange"}>{SKILL_LABEL[skill]}</Badge>
          ))}
          {item.maxAttempts != null && item.attemptsUsed != null && (
            <span className="text-xs text-muted-foreground tabular-nums">Đã dùng {item.attemptsUsed}/{item.maxAttempts} lượt</span>
          )}
        </div>

        {item.deadline && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            <IconCalendar className="size-3.5 shrink-0" aria-hidden />
            <span className={cn(soon && "font-medium text-[var(--warning)]")}>
              {deadlineLabel(item.deadline)}
            </span>
            <span className="text-muted-foreground/60">·</span>
            <span>Hạn chót: {formatDateShort(item.deadline)}</span>
          </div>
        )}

        {hasAttemptResult && item.showScore !== false && item.examKind !== "practice" && item.scores?.overallBand != null && (
          <div className="text-xs font-semibold tracking-[-0.03em] text-primary tabular-nums">
            Điểm tổng: {formatBand(item.scores.overallBand)}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        {item.submissionStatus === "not_started" && (
          <Button
            type="button"
            size="sm"
            variant="default"
            onClick={() => onOpenStartDialog(item)}
          >
            <IconPlayerPlay data-icon="inline-start" aria-hidden />
            <span>Bắt đầu làm</span>
          </Button>
        )}

        {item.submissionStatus === "in_progress" &&
          (item.attemptId ? (
            <Button asChild size="sm" variant="default">
              <Link href={`/exam/${item.attemptId}`}>
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
                <span>Tiếp tục làm</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={() => onOpenStartDialog(item)}
            >
              <IconClockHour4 data-icon="inline-start" aria-hidden />
              <span>Tiếp tục làm</span>
            </Button>
          ))}

        {item.submissionStatus === "submitted" &&
          (item.attemptId ? (
            <Button asChild size="sm" variant="outline">
              <Link href={`/student/results/${item.attemptId}`}>Xem kết quả</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled>
              Chưa có bài làm
            </Button>
          ))}

        {item.submissionStatus === "expired" &&
          (item.attemptId ? (
            <Button asChild size="sm" variant="outline">
              <Link href={`/student/results/${item.attemptId}`}>Xem kết quả</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled>
              Đã quá hạn
            </Button>
          ))}
      </div>
    </div>
  )
}

function AssignmentsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-9 w-80 rounded-md" />
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 p-4">
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-64 rounded-md" />
              <Skeleton className="h-3 w-80 rounded-md" />
              <Skeleton className="h-3 w-48 rounded-md" />
            </div>
            <Skeleton className="h-8 w-28 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function StudentExamsPage() {
  const [tabParam, setTabParam] = useQueryState(
    "tab",
    parseAsString.withDefault("").withOptions({ shallow: true })
  )
  const [statusParam, setStatusParam] = useQueryState(
    "status",
    parseAsString.withDefault("").withOptions({ shallow: true })
  )
  const [classIdParam, setClassIdParam] = useQueryState(
    "classId",
    parseAsString.withDefault("").withOptions({ shallow: true })
  )
  const [kindParam, setKindParam] = useQueryState(
    "kind",
    parseAsString.withDefault("").withOptions({ shallow: true })
  )

  const [startTarget, setStartTarget] = React.useState<StartExamDialogTarget | null>(null)

  const queryKind = kindParam === "mock" || kindParam === "practice" ? kindParam : undefined

  const assignmentsQuery = useMyAssignmentsQuery(queryKind ? { kind: queryKind } : {})

  const assignments = React.useMemo(() => {
    const raw = assignmentsQuery.data ?? []
    return raw.filter((item) => {
      if (kindParam === "practice" && item.examKind !== "practice") return false
      if (kindParam === "mock") {
        if (item.examKind && item.examKind !== "mock") return false
      }
      if (classIdParam && item.classId !== classIdParam) return false
      return true
    })
  }, [assignmentsQuery.data, kindParam, classIdParam])

  const counts: Record<TabValue, number> = {
    todo: assignments.filter((a) => a.submissionStatus === "not_started").length,
    in_progress: assignments.filter((a) => a.submissionStatus === "in_progress").length,
    done: assignments.filter((a) => a.submissionStatus === "submitted").length,
    expired: assignments.filter((a) => a.submissionStatus === "expired").length,
  }

  const activeTab: TabValue = VALID_TABS.includes(tabParam as TabValue)
    ? (tabParam as TabValue)
    : statusParam in STATUS_TO_TAB
      ? STATUS_TO_TAB[statusParam as SubmissionStatus]
      : "todo"

  const handleTabChange = (nextTab: string) => {
    void setTabParam(nextTab === "todo" ? null : nextTab)
    if (statusParam) {
      void setStatusParam(null)
    }
  }

  const filteredClassName = classIdParam
    ? assignments.find((a) => a.classId === classIdParam)?.className ?? classIdParam
    : null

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
              <Button asChild size="sm" variant="default">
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
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
        {items.map((item) => (
          <AssignmentRow
            key={item.id}
            item={item}
            onOpenStartDialog={(assignment) =>
              setStartTarget({ kind: "assignment", assignment })
            }
          />
        ))}
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Bài tập của lớp" },
        ]}
        title="Danh sách đề thi được giao"
        description="Theo dõi thời hạn, trạng thái làm bài và bắt đầu đề thi từ giáo viên"
      />

      <div className="flex flex-wrap items-center gap-1" aria-label="Loại bài được giao">
        {([["all", "Tất cả"], ["mock", "Thi thử Mock"], ["practice", "Luyện tập Practice"]] as const).map(([kind, label]) => (
          <Button
            key={kind}
            variant={(queryKind ?? "all") === kind ? "secondary" : "ghost"}
            type="button"
            size="sm"
            aria-pressed={(queryKind ?? "all") === kind}
            onClick={() => void setKindParam(kind === "all" ? null : kind)}
          >
            {label}
          </Button>
        ))}
      </div>
      {classIdParam && (
        <div className="flex flex-wrap items-center gap-2">
          {classIdParam && (
            <Badge variant="secondary" className="gap-1.5 rounded-md">
              <span>Lớp: {filteredClassName}</span>
              <button
                type="button"
                onClick={() => void setClassIdParam(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Xóa lọc lớp"
              >
                <IconFilterOff className="size-3.5" aria-hidden />
              </button>
            </Badge>
          )}
        </div>
      )}

      {assignmentsQuery.isLoading ? (
        <AssignmentsSkeleton />
      ) : assignmentsQuery.isError ? (
        <Alert variant="destructive">
          <AlertTitle>Không tải được danh sách đề thi</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {formatApiError(assignmentsQuery.error, "Đã xảy ra lỗi. Vui lòng thử lại.")}
            </span>
            <div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void assignmentsQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full gap-4">
          <TabsList>
            <TabsTrigger value="todo" className="text-xs tabular-nums">
              Cần làm ({counts.todo})
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="text-xs tabular-nums">
              Đang làm ({counts.in_progress})
            </TabsTrigger>
            <TabsTrigger value="done" className="text-xs tabular-nums">
              Đã nộp ({counts.done})
            </TabsTrigger>
            <TabsTrigger value="expired" className="text-xs tabular-nums">
              Quá hạn ({counts.expired})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="todo">{renderList("todo")}</TabsContent>
          <TabsContent value="in_progress">{renderList("in_progress")}</TabsContent>
          <TabsContent value="done">{renderList("done")}</TabsContent>
          <TabsContent value="expired">{renderList("expired")}</TabsContent>
        </Tabs>
      )}

      <StartExamDialog
        open={Boolean(startTarget)}
        onOpenChange={(open) => {
          if (!open) setStartTarget(null)
        }}
        target={startTarget}
      />
    </div>
  )
}
