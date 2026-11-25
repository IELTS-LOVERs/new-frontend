"use client"

import Link from "next/link"
import { BandBadge } from "@/components/shared/band-badge"
import {
  SubmissionStatusBadge,
  SuspiciousBadge,
} from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format"
import type { AssignmentStudentProgress, SubmissionStatus } from "@/lib/api/types"

export interface AssignmentProgressTableProps {
  students: AssignmentStudentProgress[]
  examHasWriting: boolean
}

export function AssignmentProgressTable({
  students,
  examHasWriting,
}: AssignmentProgressTableProps) {
  return (
    <Card className="border-border shadow-xs">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Học sinh</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-center font-mono">L</TableHead>
              <TableHead className="text-center font-mono">R</TableHead>
              <TableHead className="text-center font-mono">W</TableHead>
              <TableHead className="text-center font-mono">Overall</TableHead>
              <TableHead>Nộp lúc</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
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
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {s.studentEmail}
                    </span>
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={s.status as SubmissionStatus} />
                  </TableCell>
                  <TableCell className="text-center">
                    <BandBadge value={s.listening} skill="listening" size="sm" />
                  </TableCell>
                  <TableCell className="text-center">
                    <BandBadge value={s.reading} skill="reading" size="sm" />
                  </TableCell>
                  <TableCell className="text-center">
                    <BandBadge value={s.writing} skill="writing" size="sm" />
                  </TableCell>
                  <TableCell className="text-center">
                    <BandBadge value={s.overall} size="sm" />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {s.submittedAt ? formatDate(s.submittedAt) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {s.status === "submitted" || s.status === "expired" ? (
                      s.attemptId ? (
                        <div className="flex justify-end gap-1.5">
                          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                            <Link href={`/teacher/submissions/${s.attemptId}`}>Xem bài</Link>
                          </Button>
                          {examHasWriting && s.writing == null && (
                            <Button size="sm" className="h-7 text-xs font-semibold" asChild>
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
      </CardContent>
    </Card>
  )
}
