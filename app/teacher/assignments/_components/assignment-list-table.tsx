"use client"

import Link from "next/link"
import { IconCalendar, IconDots, IconDownload } from "@tabler/icons-react"
import { AssignmentStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AssignmentSummary } from "@/lib/api/types"
import { formatDateShort } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  deadlineLabel,
  isDeadlineOverdue,
  isDeadlineSoon,
} from "../assignment-helpers"

export interface AssignmentListTableProps {
  items: AssignmentSummary[]
  now: number
  exportingId: string | null
  onOpenExtend: (assignment: AssignmentSummary) => void
  onExportCsv: (assignment: AssignmentSummary) => void
  onToggleArchive: (assignment: AssignmentSummary) => void
  onOpenDelete: (assignment: AssignmentSummary) => void
}

export function AssignmentListTable({
  items,
  now,
  exportingId,
  onOpenExtend,
  onExportCsv,
  onToggleArchive,
  onOpenDelete,
}: AssignmentListTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Đề thi</TableHead>
            <TableHead>Giao cho</TableHead>
            <TableHead>Ngày giao</TableHead>
            <TableHead>Hạn nộp</TableHead>
            <TableHead className="w-44">Tiến độ</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((a) => {
            const hasStats = a.stats && a.stats.assigned > 0
            const pct = hasStats
              ? Math.round((a.stats.submitted / a.stats.assigned) * 100)
              : 0
            const overdue = isDeadlineOverdue(a.deadline, now)
            const soon = isDeadlineSoon(a.deadline, now)
            const targetLabel = a.targetLabel || a.className || "—"
            return (
              <TableRow key={a.id}>
                <TableCell className="font-medium text-foreground">{a.examTitle}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal">
                    {targetLabel}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                  {formatDateShort(a.assignedAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <IconCalendar size={13} className="text-muted-foreground" aria-hidden />
                    <span
                      className={cn(
                        "font-mono text-xs tabular-nums",
                        overdue || soon
                          ? "font-medium text-destructive"
                          : "text-muted-foreground"
                      )}
                    >
                      {a.deadline ? formatDateShort(a.deadline) : "Không giới hạn"}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {deadlineLabel(a.deadline, now)}
                  </span>
                </TableCell>
                <TableCell>
                  {hasStats ? (
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          {a.stats.submitted}/{a.stats.assigned} đã nộp
                        </span>
                        <span className="font-mono">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  ) : (
                    <span
                      className="text-xs text-muted-foreground"
                      title="Chưa có thống kê tiến độ"
                    >
                      —
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <AssignmentStatusBadge status={a.status} />
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Thao tác">
                        <IconDots aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuItem asChild>
                          <Link href={`/teacher/assignments/${a.id}`}>Xem tiến độ</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onOpenExtend(a)}>
                          Gia hạn
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={exportingId === a.id}
                          onClick={() => onExportCsv(a)}
                        >
                          <IconDownload aria-hidden />
                          {exportingId === a.id ? "Đang xuất..." : "Xuất CSV"}
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                      <DropdownMenuSeparator />
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => onToggleArchive(a)}>
                          {a.status === "active" ? "Lưu trữ" : "Mở lại"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onOpenDelete(a)}
                        >
                          Xoá
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
