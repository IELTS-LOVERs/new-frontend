"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCalendar,
  IconChecklist,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconFileDownload,
  IconRefresh,
  IconUsers,
} from "@tabler/icons-react"
import { useClassDetailQuery } from "@/hooks/use-classes"
import { useClassWeeklyReportQuery } from "@/hooks/use-practice"
import { downloadWeeklyReportCsvApi } from "@/lib/api/practice"
import { formatApiError } from "@/lib/api/error-messages"
import { formatDayMonth } from "@/lib/format"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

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

const WEEKDAY_NAMES = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"]

export default function TeacherClassWeeklyReportPage() {
  const params = useParams<{ classId: string }>()
  const classId = params.classId

  const currentMonday = React.useMemo(() => getMonday(), [])
  const [weekStart, setWeekStart] = useQueryState(
    "weekStart",
    parseAsString.withDefault(currentMonday).withOptions({ shallow: true })
  )

  const classQuery = useClassDetailQuery(classId)
  const reportQuery = useClassWeeklyReportQuery(classId, { weekStart })

  const report = reportQuery.data
  const className = classQuery.data?.name ?? report?.class.name ?? "Lớp học"
  const classCode = classQuery.data?.code ?? report?.class.code ?? ""

  const handlePrevWeek = () => {
    setWeekStart(shiftWeek(weekStart, -7))
  }

  const handleNextWeek = () => {
    setWeekStart(shiftWeek(weekStart, 7))
  }

  const handleCurrentWeek = () => {
    setWeekStart(currentMonday)
  }

  const [isExporting, setIsExporting] = React.useState(false)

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
      toast.error(formatApiError(err, "Không thể xuất tệp CSV báo cáo tuần. Vui lòng thử lại."))
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Lớp học", href: "/teacher/classes" },
          { label: className, href: `/teacher/classes/${classId}` },
          { label: "Báo cáo tuần" },
        ]}
        title={`Báo cáo tuần: ${className}`}
        description={`Tổng hợp kết quả làm bài tập và luyện tập trong tuần (Thứ 2 đến Chủ nhật, giờ Việt Nam UTC+7)`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
              <Link href={`/teacher/classes/${classId}`}>
                <IconArrowLeft size={14} />
                <span>Quay lại lớp học</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadCsv}
              disabled={isExporting}
              className="gap-1.5 text-xs font-semibold"
            >
              <IconFileDownload size={15} />
              <span>{isExporting ? "Đang xuất file..." : "Xuất file CSV"}</span>
            </Button>
          </div>
        }
      />

      {/* Week Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2">
          <IconCalendar size={18} className="text-primary" />
          <span className="text-xs font-semibold text-foreground">
            Tuần từ {formatDayMonth(weekStart)} đến {formatDayMonth(shiftWeek(weekStart, 6))}
          </span>
          {report?.week?.timezone && (
            <Badge variant="outline" className="text-[10px] text-muted-foreground">
              {report.week.timezone}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevWeek}
            className="gap-1 text-xs h-8"
          >
            <IconChevronLeft size={14} />
            <span>Tuần trước</span>
          </Button>
          {weekStart !== currentMonday && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCurrentWeek}
              className="text-xs h-8"
            >
              Tuần này
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextWeek}
            className="gap-1 text-xs h-8"
          >
            <span>Tuần sau</span>
            <IconChevronRight size={14} />
          </Button>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-bg)] text-xs text-[var(--warning)]">
        <IconAlertTriangle size={16} className="shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-foreground">Lưu ý bảo mật & quyền riêng tư:</p>
          <p className="text-[11px] text-foreground/80 leading-relaxed">
            Báo cáo này là dữ liệu nội bộ dành riêng cho giáo viên quản trị lớp, chứa điểm số và hoạt động của tất cả học sinh trong lớp. Vui lòng không gửi trực tiếp nguyên file CSV này cho phụ huynh hoặc bên ngoài.
          </p>
        </div>
      </div>

      {/* Summary Totals */}
      {reportQuery.isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : report?.totals ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="Sĩ số lớp"
            value={String(report.totals.students)}
            icon={IconUsers}
          />
          <StatCard
            label="Bài tập đến hạn"
            value={String(report.totals.assignmentsDue)}
            icon={IconChecklist}
          />
          <StatCard
            label="Bài tập đã nộp"
            value={String(report.totals.assignmentsCompleted)}
            icon={IconCircleCheck}
          />
          <StatCard
            label="Tỷ lệ hoàn thành"
            value={
              report.totals.completionRate !== null
                ? `${Math.round(report.totals.completionRate * 100)}%`
                : "—"
            }
            icon={IconCircleCheck}
          />
        </div>
      ) : null}

      {/* Class Detail Error Banner when report loaded */}
      {classQuery.isError && report && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs">
          <span className="text-foreground">
            {formatApiError(classQuery.error, "Không thể tải thông tin lớp học.")}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void classQuery.refetch()}
            className="h-7 gap-1.5 text-xs"
          >
            <IconRefresh size={13} />
            <span>Thử lại</span>
          </Button>
        </div>
      )}

      {/* Weekly Report Table */}
      {classQuery.isError && !classQuery.data && !reportQuery.isLoading && !report ? (
        <Card className="border-border">
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-foreground">Không tải được thông tin lớp học</p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(classQuery.error, "Không thể tải thông tin lớp học. Vui lòng thử lại.")}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void classQuery.refetch()
                void reportQuery.refetch()
              }}
              className="gap-1.5 text-xs font-medium"
            >
              <IconRefresh size={14} />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      ) : reportQuery.isLoading ? (
        <Card className="border-border">
          <CardContent className="p-8 space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      ) : reportQuery.isError ? (
        <Card className="border-border">
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-foreground">Không tải được báo cáo tuần</p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(reportQuery.error, "Không thể tải báo cáo tuần.")}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => reportQuery.refetch()}
              className="gap-1.5 text-xs font-medium"
            >
              <IconRefresh size={14} />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      ) : !report || report.students.length === 0 ? (
        <Card className="border-border">
          <CardContent className="p-8 text-center text-xs text-muted-foreground">
            Lớp học chưa có học sinh nào.
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 hover:bg-transparent text-xs">
                  <TableHead className="w-[180px] font-semibold sticky left-0 bg-card z-10">
                    Học sinh
                  </TableHead>
                  {WEEKDAY_NAMES.map((w, idx) => (
                    <TableHead key={w} className="text-center font-semibold w-[75px]">
                      {w}
                      <span className="block text-[10px] font-normal text-muted-foreground">
                        {report.students[0]?.days[idx]?.date ? formatDayMonth(report.students[0].days[idx].date) : ""}
                      </span>
                    </TableHead>
                  ))}
                  <TableHead className="text-center font-semibold w-[90px]">Bài đến hạn</TableHead>
                  <TableHead className="text-center font-semibold w-[90px]">Đã nộp</TableHead>
                  <TableHead className="text-center font-semibold w-[90px]">Tỷ lệ</TableHead>
                  <TableHead className="text-center font-semibold w-[80px]">Luyện tập</TableHead>
                  <TableHead className="text-center font-semibold w-[90px]">Độ CX</TableHead>
                  <TableHead className="text-center font-semibold w-[80px]">ĐTB Đề thi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.students.map((row) => (
                  <TableRow key={row.student.id} className="border-border/50 text-xs">
                    <TableCell className="font-semibold text-foreground sticky left-0 bg-card z-10 truncate max-w-[180px]">
                      {row.student.fullName}
                    </TableCell>

                    {row.days.map((day) => {
                      const hasL = day.listening > 0
                      const hasR = day.reading > 0
                      const hasW = (day.writing ?? 0) > 0
                      const status = day.status

                      let cellText = "—"
                      if (hasL && hasR) {
                        cellText = `L${day.listening}/R${day.reading}`
                      } else if (hasL) {
                        cellText = `L${day.listening}`
                      } else if (hasR) {
                        cellText = `R${day.reading}`
                      } else if (hasW) {
                        cellText = `W${day.writing}`
                      } else if (day.mockCount > 0) {
                        cellText = `M${day.mockCount}`
                      }

                      return (
                        <TableCell key={day.date} className="text-center py-2.5">
                          {status === "none" && !hasW && day.mockCount === 0 ? (
                            <span className="text-muted-foreground/40 text-[11px]">—</span>
                          ) : (
                            <span
                              className={cn(
                                "inline-block px-1.5 py-0.5 rounded text-[10px] font-bold font-mono",
                                status === "both"
                                  ? "bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20"
                                  : status === "listening_only"
                                    ? "bg-primary/10 text-primary border border-primary/20"
                                    : status === "reading_only"
                                      ? "bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning)]/20"
                                      : "bg-primary/10 text-primary border border-primary/20"
                              )}
                            >
                              {cellText}
                            </span>
                          )}
                        </TableCell>
                      )
                    })}

                    <TableCell className="text-center font-mono">
                      {row.assignmentsDue}
                    </TableCell>

                    <TableCell className="text-center font-mono">
                      {row.assignmentsCompleted}
                    </TableCell>

                    <TableCell className="text-center font-mono font-semibold">
                      {row.completionRate !== null
                        ? `${Math.round(row.completionRate * 100)}%`
                        : "—"}
                    </TableCell>

                    <TableCell className="text-center font-mono">
                      {row.practiceAttempts}
                    </TableCell>

                    <TableCell className="text-center font-mono">
                      {row.practiceAccuracy !== null ? `${row.practiceAccuracy}%` : "—"}
                    </TableCell>

                    <TableCell className="text-center font-mono font-semibold text-primary">
                      {row.mockAverageBand !== null ? row.mockAverageBand.toFixed(1) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  )
}
