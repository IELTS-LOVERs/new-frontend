"use client"

import Link from "next/link"
import { BandBadge } from "@/components/shared/band-badge"
import {
  SubmissionStatusBadge,
  SuspiciousBadge,
} from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AssignmentStudentProgress, SubmissionStatus } from "@/lib/api/types"
import { formatDate } from "@/lib/format"

export interface AssignmentProgressTableProps {
  students: AssignmentStudentProgress[]
  examHasWriting: boolean
  practice?: boolean
}

export function AssignmentProgressTable({
  students,
  examHasWriting,
  practice = false,
}: AssignmentProgressTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Học sinh</TableHead>
            <TableHead>Trạng thái</TableHead>
            {practice ? <TableHead className="text-center">Kết quả</TableHead> : <>
            <TableHead className="text-center">L</TableHead>
            <TableHead className="text-center font-sans">R</TableHead>
            <TableHead className="text-center font-sans">W</TableHead>
            <TableHead className="text-center">Tổng</TableHead></>}
            <TableHead>Nộp lúc</TableHead>
            <TableHead className="text-right">Hành động</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.length === 0 ? (
            <TableRow>
              <TableCell colSpan={practice ? 5 : 8} className="py-10 text-center text-sm text-muted-foreground">
                Không có học sinh ở trạng thái này.
              </TableCell>
            </TableRow>
          ) : (
            students.map((s) => (
              <TableRow key={s.studentId || s.studentEmail}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{s.studentName}</span>
                    {s.needsCheck && <SuspiciousBadge />}
                  </div>
                  <span className="font-sans text-[11px] text-muted-foreground">
                    {s.studentEmail}
                  </span>
                </TableCell>
                <TableCell>
                  {s.status === "expired" && !s.attemptId ? <Badge variant="destructive">Quá hạn chưa nộp</Badge>
                    : s.isLateSubmission ? <Badge variant="warning">Nộp muộn</Badge>
                    : <SubmissionStatusBadge status={s.status as SubmissionStatus} />}
                </TableCell>
                {practice ? <TableCell className="text-center tabular-nums">
                  {s.percentage != null ? `${s.rawScore ?? 0}/${s.totalPoints ?? 0} (${s.percentage}%)`
                    : s.writing != null ? <BandBadge value={s.writing} skill="writing" size="sm" />
                    : "—"}
                </TableCell> : <>
                <TableCell className="text-center tabular-nums">
                  <BandBadge value={s.listening} skill="listening" size="sm" />
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  <BandBadge value={s.reading} skill="reading" size="sm" />
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  <BandBadge value={s.writing} skill="writing" size="sm" />
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  <BandBadge value={s.overall} size="sm" />
                </TableCell></>}
                <TableCell className="font-sans text-xs text-muted-foreground tabular-nums">
                  {s.submittedAt ? formatDate(s.submittedAt) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {s.status === "submitted" || s.status === "expired" ? (
                    s.attemptId ? (
                      <div className="flex justify-end gap-1.5">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/teacher/submissions/${s.attemptId}`}>Xem bài</Link>
                        </Button>
                        {examHasWriting && (s.writingGraded ?? (s.writing != null)) === false && (
                          <Button variant="default" size="sm" className="font-semibold" asChild>
                            <Link href={`/teacher/grading/${s.attemptId}`}>Chấm Writing</Link>
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span
                        className="text-xs text-muted-foreground"
                        title="Xem bài làm tại trang Bài nộp"
                      >
                        —
                      </span>
                    )
                  ) : s.status === "in_progress" ? (
                    <Badge variant="warning" className="ml-auto font-normal">
                      Đang thi
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
