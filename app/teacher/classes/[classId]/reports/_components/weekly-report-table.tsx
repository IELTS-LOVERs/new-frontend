"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { WeeklyReportStudentItem } from "@/lib/api/types"
import { formatDayMonth } from "@/lib/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const WEEKDAY_NAMES = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
]

const dayLegend = {
  both: { variant: "categoryGreen", label: "Listening và Reading" },
  listening_only: { variant: "categoryBlue", label: "Listening" },
  reading_only: { variant: "categoryTeal", label: "Reading" },
  other: { variant: "categoryOrange", label: "Writing hoặc Mock" },
  none: { variant: "categoryGray", label: "Không hoạt động" },
} as const

export interface WeeklyReportTableProps {
  students: WeeklyReportStudentItem[]
  onReport: (studentId: string) => void
}

export function WeeklyReportTable({ students, onReport }: WeeklyReportTableProps) {
  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap gap-1.5" aria-label="Chú thích trạng thái theo ngày">
        {Object.values(dayLegend).map((day) => <Badge key={day.label} variant={day.variant}>{day.label}</Badge>)}
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 z-10 w-[180px] bg-bg-subtle font-semibold">
              Học sinh
            </TableHead>
            {WEEKDAY_NAMES.map((w, idx) => (
              <TableHead key={w} className="w-[76px] text-center font-semibold">
                {w}
                <span className="block font-sans text-[10px] font-normal text-muted-foreground tabular-nums">
                  {students[0]?.days[idx]?.date
                    ? formatDayMonth(students[0].days[idx].date)
                    : ""}
                </span>
              </TableHead>
            ))}
            <TableHead className="w-[90px] text-center font-semibold">Bài đến hạn</TableHead>
            <TableHead className="w-[84px] text-center font-semibold">Đã nộp</TableHead>
            <TableHead className="w-[80px] text-center font-semibold">Tỷ lệ</TableHead>
            <TableHead className="w-[84px] text-center font-semibold">Luyện tập</TableHead>
            <TableHead className="w-[84px] text-center font-semibold">Độ chính xác</TableHead>
            <TableHead className="w-[84px] text-center font-semibold">Band Mock TB</TableHead>
            <TableHead><span className="sr-only">Báo cáo cá nhân</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((row) => (
            <TableRow key={row.student.id} className="text-xs">
              <TableCell className="sticky left-0 z-10 max-w-[180px] truncate bg-surface font-semibold text-foreground">
                {row.student.fullName}
              </TableCell>

              {row.days.map((day) => {
                const numbers = [
                  day.listening > 0 && `L${day.listening}`,
                  day.reading > 0 && `R${day.reading}`,
                  (day.writing ?? 0) > 0 && `W${day.writing}`,
                  day.mockCount > 0 && `M${day.mockCount}`,
                ].filter(Boolean).join(" / ")
                const entry = dayLegend[day.status === "none" && numbers ? "other" : day.status]
                const tooltip = `${formatDayMonth(day.date)} · Listening ${day.listening} · Reading ${day.reading} · Writing ${day.writing ?? 0} · Mock ${day.mockCount}`
                return (
                  <TableCell key={day.date} className="text-center">
                    <Badge variant={entry.variant} title={tooltip} aria-label={tooltip} className="tabular-nums">{numbers || "—"}</Badge>
                  </TableCell>
                )
              })}

              <TableCell className="text-center font-sans tabular-nums">
                {row.assignmentsDue}
              </TableCell>
              <TableCell className="text-center font-sans tabular-nums">
                {row.assignmentsCompleted}
              </TableCell>
              <TableCell className="text-center font-sans font-semibold tabular-nums">
                {row.completionRate !== null
                  ? `${Math.round(row.completionRate * 100)}%`
                  : "—"}
              </TableCell>
              <TableCell className="text-center font-sans tabular-nums">
                {row.practiceAttempts}
              </TableCell>
              <TableCell className="text-center font-sans tabular-nums">
                {row.practiceAccuracy !== null ? `${row.practiceAccuracy}%` : "—"}
              </TableCell>
              <TableCell className="text-center font-sans font-semibold text-primary tabular-nums">
                {row.mockAverageBand !== null ? row.mockAverageBand.toFixed(1) : "—"}
              </TableCell>
              <TableCell><Button size="sm" variant="ghost" onClick={() => onReport(row.student.id)} aria-label={`Phiếu tuần của ${row.student.fullName}`}>Phiếu tuần</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </section>
  )
}
