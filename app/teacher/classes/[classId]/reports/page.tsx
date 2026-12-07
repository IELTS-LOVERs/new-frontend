"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconArrowLeft,
  IconFileDownload,
  IconRefresh,
  IconUsers,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { useClassDetailQuery } from "@/hooks/use-classes"
import { useClassWeeklyReportQuery } from "@/hooks/use-practice"
import { formatApiError } from "@/lib/api/error-messages"
import { isGraderModeUser } from "@/lib/api/grading"
import { downloadWeeklyReportCsvApi } from "@/lib/api/practice"
import { useAuthStore } from "@/stores/auth.store"
import { IndividualWeeklySheet } from "./_components/individual-weekly-sheet"
import { WeeklyReportControls } from "./_components/weekly-report-controls"
import { WeeklyReportTable } from "./_components/weekly-report-table"

function getMonday(dateStr?: string): string {
  const baseDate =
    dateStr ??
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date())
  const d = new Date(`${baseDate}T12:00:00Z`)
  const day = d.getUTCDay()
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1)
  d.setUTCDate(diff)
  return d.toISOString().slice(0, 10)
}

function shiftWeek(weekKey: string, deltaDays: number): string {
  const d = new Date(`${weekKey}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  return d.toISOString().slice(0, 10)
}

export default function TeacherClassWeeklyReportPage() {
  const params = useParams<{ classId: string }>()
  const classId = params.classId
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)

  const currentMonday = React.useMemo(() => getMonday(), [])
  const [weekStart, setWeekStart] = useQueryState(
    "weekStart",
    parseAsString.withDefault(currentMonday).withOptions({ shallow: true })
  )

  const classQuery = useClassDetailQuery(classId)
  const reportQuery = useClassWeeklyReportQuery(classId, { weekStart }, !isGrader)

  const report = reportQuery.data
  const className = classQuery.data?.name ?? report?.class.name ?? "Lớp học"
  const classCode = classQuery.data?.code ?? report?.class.code ?? ""

  const [isExporting, setIsExporting] = React.useState(false)
  const [studentId, setStudentId] = React.useState<string | null>(null)
  const [filter, setFilter] = React.useState<"all" | "inactive" | "behind">("all")

  if (isGrader) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Lớp học", href: "/teacher/classes" },
            { label: className, href: `/teacher/classes/${classId}` },
            { label: "Báo cáo tuần" },
          ]}
          title="Báo cáo tuần"
        />
        <EmptyState
          icon={IconUsers}
          title="Không khả dụng ở chế độ chuyên chấm"
          description="Tài khoản giáo viên chuyên chấm chỉ xem danh sách học viên và thống kê cơ bản của lớp."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/classes/${classId}`}>
                <IconArrowLeft data-icon="inline-start" aria-hidden />
                <span>Quay lại lớp học</span>
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  const filteredStudents = report?.students.filter((row) => {
    if (filter === "behind") return row.completionRate != null && row.completionRate < 0.5
    if (filter === "inactive") return row.assignmentsCompleted === 0 && row.practiceAttempts === 0 && !row.days.some((day) => day.mockCount > 0)
    return true
  }) ?? []

  const handleDownloadCsv = async () => {
    setIsExporting(true)
    try {
      await downloadWeeklyReportCsvApi(classId, {
        weekStart,
        filename: `bao-cao-tuan-${classCode || classId}-${weekStart}.csv`,
      })
      toast.success("Đã tải xuống file CSV báo cáo tuần")
    } catch (err) {
      console.warn("Failed to download weekly report CSV:", err)
      toast.error(
        formatApiError(err, "Không thể xuất tệp CSV báo cáo tuần. Vui lòng thử lại.")
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 pb-12">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Lớp học", href: "/teacher/classes" },
          { label: className, href: `/teacher/classes/${classId}` },
          { label: "Báo cáo tuần" },
        ]}
        title={`Báo cáo tuần: ${className}`}
        description="Tổng hợp kết quả làm bài tập và luyện tập trong tuần (Thứ 2 đến Chủ nhật, giờ Việt Nam UTC+7)"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/classes/${classId}`}>
                <IconArrowLeft data-icon="inline-start" aria-hidden />
                <span>Quay lại lớp học</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadCsv}
              disabled={isExporting}
              className="font-semibold"
            >
              <IconFileDownload data-icon="inline-start" aria-hidden />
              <span>{isExporting ? "Đang xuất..." : "Xuất file CSV"}</span>
            </Button>
          </div>
        }
      />

      <WeeklyReportControls
        weekStart={weekStart}
        weekEnd={shiftWeek(weekStart, 6)}
        currentMonday={currentMonday}
        timezone={report?.week?.timezone}
        isLoading={reportQuery.isLoading}
        totals={report?.totals}
        onPrevWeek={() => setWeekStart(shiftWeek(weekStart, -7))}
        onNextWeek={() => setWeekStart(shiftWeek(weekStart, 7))}
        onCurrentWeek={() => setWeekStart(currentMonday)}
      />

      {classQuery.isError && report && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs">
          <span className="text-foreground">
            {formatApiError(classQuery.error, "Không thể tải thông tin lớp học.")}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void classQuery.refetch()}
          >
            <IconRefresh data-icon="inline-start" aria-hidden />
            <span>Thử lại</span>
          </Button>
        </div>
      )}

      {classQuery.isError && !classQuery.data && !reportQuery.isLoading && !report ? (
        <QueryError
          error={classQuery.error}
          fallbackMessage="Không thể tải thông tin lớp học. Vui lòng thử lại."
          onRetry={() => {
            void classQuery.refetch()
            void reportQuery.refetch()
          }}
        />
      ) : reportQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : reportQuery.isError ? (
        <QueryError
          error={reportQuery.error}
          fallbackMessage="Không thể tải báo cáo tuần."
          onRetry={() => void reportQuery.refetch()}
        />
      ) : !report || report.students.length === 0 ? (
        <EmptyState
          icon={IconUsers}
          title="Lớp học chưa có học sinh nào"
          description="Thêm học sinh vào lớp để theo dõi tiến độ luyện tập hàng tuần."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ["all", "Tất cả học viên"],
              ["inactive", "0 hoạt động tuần này"],
              ["behind", "Hoàn thành dưới 50%"],
            ] as const).map(([id, text]) => (
              <Button key={id} type="button" size="sm" variant={filter === id ? "secondary" : "ghost"} aria-pressed={filter === id} onClick={() => setFilter(id)}>{text}</Button>
            ))}
          </div>
          {filteredStudents.length ? <WeeklyReportTable students={filteredStudents} onReport={setStudentId} />
            : <p className="border-y py-4 text-sm text-muted-foreground">Không có học viên phù hợp với bộ lọc.</p>}
        </>
      )}
      {studentId && <IndividualWeeklySheet classId={classId} studentId={studentId} weekStart={weekStart} onClose={() => setStudentId(null)} />}
    </div>
  )
}
