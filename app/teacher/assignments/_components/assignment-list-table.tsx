"use client"

import Link from "next/link"
import { IconCalendar, IconDots, IconDownload } from "@tabler/icons-react"
import { AssignmentStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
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
import { cn } from "@/lib/utils"
import { formatDateShort } from "@/lib/format"
import type { AssignmentSummary } from "@/lib/api/types"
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
    <Card className="border-border">
      <CardContent className="p-0">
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
              // G3: server không trả stats tiến độ → hiện "—"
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
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateShort(a.assignedAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <IconCalendar size={13} className="text-muted-foreground" />
                      <span
                        className={cn(
                          "text-xs",
                          overdue || soon
                            ? "font-medium text-destructive"
                            : "text-muted-foreground"
                        )}
                      >
                        {a.deadline ? formatDateShort(a.deadline) : "Không giới hạn"}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {deadlineLabel(a.deadline, now)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {hasStats ? (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-muted-foreground">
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
                          <IconDots size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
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
                          <IconDownload size={15} />
                          {exportingId === a.id ? "Đang xuất..." : "Xuất CSV"}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onToggleArchive(a)}>
                          {a.status === "active" ? "Lưu trữ" : "Mở lại"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onOpenDelete(a)}
                        >
                          Xoá
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
