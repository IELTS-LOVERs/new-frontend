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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
  onAssign: (cls: ClassSummary) => void
  onEdit: (cls: ClassSummary) => void
  onDelete: (cls: ClassSummary) => void
  readOnly?: boolean
}

export function ClassListTable({
  classes,
  copiedCode,
  onCopyCode,
  onAssign,
  onEdit,
  onDelete,
  readOnly = false,
}: ClassListViewProps) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[260px]">Lớp học</TableHead>
            <TableHead className="w-[160px]">Mã mời</TableHead>
            <TableHead className="w-[110px] text-right">Sĩ số</TableHead>
            <TableHead className="w-[130px] text-center">Đợt giao bài</TableHead>
            <TableHead className="w-[130px] text-center">Trạng thái</TableHead>
            <TableHead className="w-[190px] text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {classes.map((c) => {
            const assignmentCount = c.assignmentsCount ?? 0
            const isCopied = copiedCode === c.code

            return (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <IconSchool size={16} aria-hidden />
                    </span>
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <Link
                        href={`/teacher/classes/${c.id}`}
                        className="block truncate font-heading text-sm font-semibold text-foreground transition-colors hover:text-primary"
                      >
                        {c.name}
                      </Link>
                      <p className="max-w-sm truncate text-xs text-muted-foreground">
                        {c.description || "Chưa có mô tả chi tiết."}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <button
                    type="button"
                    onClick={() => onCopyCode(c.code)}
                    className="group inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-foreground tabular-nums transition-colors hover:bg-muted"
                    title="Bấm để sao chép mã mời"
                  >
                    <span>{c.code}</span>
                    {isCopied ? (
                      <IconCircleCheck
                        size={13}
                        className="text-[var(--success)]"
                        aria-hidden
                      />
                    ) : (
                      <IconCopy
                        size={13}
                        className="text-muted-foreground group-hover:text-foreground"
                        aria-hidden
                      />
                    )}
                  </button>
                </TableCell>

                <TableCell className="text-right font-mono text-sm font-semibold text-foreground tabular-nums">
                  {c.studentsCount}
                  <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">
                    hs
                  </span>
                </TableCell>

                <TableCell className="text-center tabular-nums">
                  {assignmentCount > 0 ? (
                    <Badge variant="secondary" className="font-mono text-xs tabular-nums">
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
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/teacher/classes/${c.id}`}>Chi tiết</Link>
                    </Button>
                    {!readOnly && (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        className="font-semibold"
                        onClick={() => onAssign(c)}
                      >
                        Giao bài
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-foreground"
                          aria-label="Thao tác"
                        >
                          <IconDots aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => onCopyCode(c.code)}
                            className="text-xs"
                          >
                            <IconCopy aria-hidden />
                            Sao chép mã lớp
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild className="text-xs">
                            <Link href={`/teacher/classes/${c.id}?tab=analytics`}>
                              <IconChartBar aria-hidden />
                              Xem bảng điểm & tiến độ
                            </Link>
                          </DropdownMenuItem>
                          {!readOnly && (
                            <>
                              <DropdownMenuItem asChild className="text-xs">
                                <Link href={`/teacher/classes/${c.id}/reports`}>
                                  <IconCalendar aria-hidden />
                                  Báo cáo tuần
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => onEdit(c)}
                                className="text-xs"
                              >
                                <IconEdit aria-hidden />
                                Đổi tên / mô tả
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuGroup>
                        {!readOnly && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                onClick={() => onDelete(c)}
                                variant="destructive"
                                className="text-xs"
                              >
                                <IconTrash aria-hidden />
                                Xóa lớp học
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
