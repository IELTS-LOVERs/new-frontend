"use client"

import Link from "next/link"
import {
  IconCalendar,
  IconChartBar,
  IconChecklist,
  IconCircleCheck,
  IconCopy,
  IconDots,
  IconEdit,
  IconSchool,
  IconTrash,
  IconUser,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ClassListViewProps } from "./class-list-table"

export function ClassListMobileCards({
  classes,
  copiedCode,
  onCopyCode,
  onAssign,
  onEdit,
  onDelete,
  readOnly = false,
}: ClassListViewProps) {
  return (
    <div className="flex flex-col gap-3 md:hidden">
      {classes.map((c) => {
        const assignmentCount = c.assignmentsCount ?? 0
        const isCopied = copiedCode === c.code

        return (
          <Card key={c.id}>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <IconSchool size={16} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/teacher/classes/${c.id}`}
                      className="block truncate font-heading text-sm font-semibold text-foreground"
                    >
                      {c.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.description || "Chưa có mô tả chi tiết."}
                    </p>
                  </div>
                </div>
                <Badge variant="success" withDot className="shrink-0 text-[10px] font-normal">
                  Hoạt động
                </Badge>
              </div>

              <div className="flex items-center justify-between border-y border-border py-2 text-xs">
                <button
                  type="button"
                  onClick={() => onCopyCode(c.code)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-subtle px-2 py-0.5 font-mono font-semibold text-foreground tabular-nums"
                >
                  <span>MÃ: {c.code}</span>
                  {isCopied ? (
                    <IconCircleCheck
                      size={12}
                      className="text-[var(--success)]"
                      aria-hidden
                    />
                  ) : (
                    <IconCopy size={12} className="text-muted-foreground" aria-hidden />
                  )}
                </button>
                <div className="flex items-center gap-3 text-muted-foreground tabular-nums">
                  <span className="flex items-center gap-1">
                    <IconUser size={13} aria-hidden />
                    <strong className="font-mono font-semibold text-foreground">
                      {c.studentsCount}
                    </strong>{" "}
                    hs
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <IconChecklist size={13} aria-hidden />
                    <strong className="font-mono font-semibold text-foreground">
                      {assignmentCount}
                    </strong>{" "}
                    đợt
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <Button variant="outline" size="sm" className="flex-1" asChild>
                  <Link href={`/teacher/classes/${c.id}`}>Chi tiết</Link>
                </Button>
                {!readOnly && (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="flex-1 font-semibold"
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
                      className="text-muted-foreground"
                      aria-label={`Thao tác ${c.name}`}
                    >
                      <IconDots aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuGroup>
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
                          <DropdownMenuItem onClick={() => onEdit(c)} className="text-xs">
                            <IconEdit aria-hidden />
                            Chỉnh sửa lớp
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
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
