"use client"

import Link from "next/link"
import { IconAward } from "@tabler/icons-react"
import { SuspiciousBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PendingWritingSubmission } from "@/lib/api/types"
import { formatDate } from "@/lib/format"

export interface PendingQueueTableProps {
  items: PendingWritingSubmission[]
}

export function PendingQueueTable({ items }: PendingQueueTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Học sinh</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Đề thi</TableHead>
            <TableHead>Thời gian nộp</TableHead>
            <TableHead>Ghi chú</TableHead>
            <TableHead className="text-right">Hành động</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.attemptId}>
              <TableCell className="font-semibold text-foreground">
                {item.studentName}
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {item.studentEmail}
              </TableCell>
              <TableCell className="text-xs font-medium text-foreground">
                {item.examTitle}
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                {formatDate(item.submittedAt)}
              </TableCell>
              <TableCell>
                {item.hasSuspiciousActivity ? (
                  <SuspiciousBadge label="Có sự kiện bất thường" />
                ) : (
                  <span className="text-xs text-muted-foreground">Bình thường</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1.5">
                  <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                    <Link href={`/teacher/submissions/${item.attemptId}`}>Xem bài</Link>
                  </Button>
                  <Button size="sm" className="h-8 text-xs font-semibold" asChild>
                    <Link href={`/teacher/grading/${item.attemptId}`}>
                      <IconAward data-icon="inline-start" aria-hidden />
                      <span>Chấm ngay</span>
                    </Link>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
