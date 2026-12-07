"use client"

import Link from "next/link"
import { IconAward, IconLock } from "@tabler/icons-react"
import { SuspiciousBadge } from "@/components/shared/status-badge"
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
import type {
  PendingSpeakingSubmission,
  PendingWritingSubmission,
} from "@/lib/api/types"
import { formatDate } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"

export interface PendingQueueTableProps {
  items: Array<PendingWritingSubmission | PendingSpeakingSubmission>
  gradingHrefPrefix?: string
}

export function PendingQueueTable({
  items,
  gradingHrefPrefix = "/teacher/grading",
}: PendingQueueTableProps) {
  const currentUserId = useAuthStore((s) => s.user?.id)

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
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.activeClaim && (
                    <Badge
                      variant={
                        currentUserId && item.activeClaim.teacherId === currentUserId
                          ? "info"
                          : "warning"
                      }
                      className="gap-1 font-normal"
                    >
                      <IconLock className="size-3" aria-hidden />
                      <span>
                        {currentUserId && item.activeClaim.teacherId === currentUserId
                          ? "Bạn đang chấm"
                          : `Đang chấm bởi ${item.activeClaim.teacherName}`}
                      </span>
                    </Badge>
                  )}
                  {item.hasSuspiciousActivity ? (
                    <SuspiciousBadge label="Có sự kiện bất thường" />
                  ) : !item.activeClaim ? (
                    <span className="text-xs text-muted-foreground">Bình thường</span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1.5">
                  <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                    <Link href={`/teacher/submissions/${item.attemptId}`}>Xem bài</Link>
                  </Button>
                  <Button size="sm" className="h-8 text-xs font-semibold" asChild>
                    <Link href={`${gradingHrefPrefix}/${item.attemptId}`}>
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
