"use client"

import Link from "next/link"
import {
  IconCalendar,
  IconChartBar,
  IconCircleCheck,
  IconCopy,
  IconDots,
  IconEdit,
  IconSchool,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassSummary } from "@/lib/api/types"

export interface ClassListViewProps {
  classes: ClassSummary[]
  copiedCode: string | null
  onCopyCode: (code: string) => void
  onEdit: (cls: ClassSummary) => void
  onDelete: (cls: ClassSummary) => void
}

export function ClassListTable({
  classes,
  copiedCode,
  onCopyCode,
  onEdit,
  onDelete,
}: ClassListViewProps) {
  return (
    <Card className="border-border hidden md:block overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow>
            <TableHead className="min-w-[280px]">Lớp học</TableHead>
            <TableHead className="w-[170px]">Mã mời</TableHead>
            <TableHead className="w-[120px] text-right">Sĩ số</TableHead>
            <TableHead className="w-[140px] text-center">Đợt giao bài</TableHead>
            <TableHead className="w-[140px] text-center">Trạng thái</TableHead>
            <TableHead className="w-[190px] text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {classes.map((c) => {
            const assignmentCount = c.assignmentsCount ?? 0
            const isCopied = copiedCode === c.code

            return (
              <TableRow key={c.id} className="hover:bg-muted/20 transition-colors">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <IconSchool size={18} />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <Link
                        href={`/teacher/classes/${c.id}`}
                        className="font-heading text-sm font-semibold text-foreground hover:text-primary transition-colors block truncate"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-muted-foreground truncate max-w-sm">
                        {c.description || "Chưa có mô tả chi tiết."}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <button
                    type="button"
                    onClick={() => onCopyCode(c.code)}
                    className="group inline-flex items-center gap-2 rounded-md border border-border bg-muted/40 hover:bg-muted px-2.5 py-1 text-xs font-mono font-bold text-foreground transition-colors"
                    title="Bấm để sao chép mã mời"
                  >
                    <span>{c.code}</span>
                    {isCopied ? (
                      <IconCircleCheck size={13} className="text-[var(--success)]" />
                    ) : (
                      <IconCopy
                        size={13}
                        className="text-muted-foreground group-hover:text-foreground"
                      />
                    )}
                  </button>
                </TableCell>

                <TableCell className="text-right">
                  <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {c.studentsCount}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1">hs</span>
                </TableCell>

                <TableCell className="text-center">
                  {assignmentCount > 0 ? (
                    <Badge variant="secondary" className="font-mono text-xs">
                      {assignmentCount} đợt
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-center">
                  <Badge variant="success" withDot className="font-normal">
                    Hoạt động
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" asChild>
                      <Link href={`/teacher/classes/${c.id}`}>Chi tiết</Link>
                    </Button>
                    <Button size="sm" className="h-8 px-2.5 text-xs font-semibold" asChild>
                      <Link href={`/teacher/assignments?action=assign&classId=${c.id}`}>
                        Giao bài
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <IconDots size={15} />
                          <span className="sr-only">Thao tác</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => onCopyCode(c.code)}
                          className="gap-2 text-xs"
                        >
                          <IconCopy size={14} />
                          Sao chép mã lớp
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2 text-xs">
                          <Link href={`/teacher/classes/${c.id}?tab=analytics`}>
                            <IconChartBar size={14} />
                            Xem bảng điểm & tiến độ
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2 text-xs">
                          <Link href={`/teacher/classes/${c.id}/reports`}>
                            <IconCalendar size={14} />
                            Báo cáo tuần
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onEdit(c)}
                          className="gap-2 text-xs"
                        >
                          <IconEdit size={14} />
                          Đổi tên / mô tả
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDelete(c)}
                          className="gap-2 text-xs text-destructive focus:text-destructive"
                        >
                          <IconTrash size={14} />
                          Xóa lớp học
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}
