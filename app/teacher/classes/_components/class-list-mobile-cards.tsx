"use client"

import Link from "next/link"
import {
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
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ClassListViewProps } from "./class-list-table"

export function ClassListMobileCards({
  classes,
  copiedCode,
  onCopyCode,
  onEdit,
  onDelete,
}: ClassListViewProps) {
  return (
    <div className="space-y-3 md:hidden">
      {classes.map((c) => {
        const assignmentCount = c.assignmentsCount ?? 0
        const isCopied = copiedCode === c.code

        return (
          <Card key={c.id} className="border-border shadow-xs p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <IconSchool size={16} />
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/teacher/classes/${c.id}`}
                    className="font-heading font-semibold text-sm text-foreground truncate block"
                  >
                    {c.name}
                  </Link>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {c.description || "Chưa có mô tả chi tiết."}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="gap-1 text-[10px] shrink-0 font-normal">
                <span className="size-1 rounded-full bg-emerald-500" /> Hoạt động
              </Badge>
            </div>

            <div className="flex items-center justify-between border-y border-border py-2 text-xs">
              <button
                type="button"
                onClick={() => onCopyCode(c.code)}
                className="inline-flex items-center gap-1.5 font-mono font-bold text-foreground bg-muted/50 px-2 py-0.5 rounded border border-border"
              >
                <span>MÃ: {c.code}</span>
                {isCopied ? (
                  <IconCircleCheck size={12} className="text-emerald-600" />
                ) : (
                  <IconCopy size={12} className="text-muted-foreground" />
                )}
              </button>
              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="flex items-center gap-1">
                  <IconUser size={13} />
                  <strong className="font-mono text-foreground font-semibold">
                    {c.studentsCount}
                  </strong>{" "}
                  hs
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <IconChecklist size={13} />
                  <strong className="font-mono text-foreground font-semibold">
                    {assignmentCount}
                  </strong>{" "}
                  đợt
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <Button variant="outline" size="sm" className="flex-1 text-xs" asChild>
                <Link href={`/teacher/classes/${c.id}`}>Chi tiết</Link>
              </Button>
              <Button size="sm" className="flex-1 text-xs font-semibold" asChild>
                <Link href={`/teacher/assignments?action=assign&classId=${c.id}`}>
                  Giao bài
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground">
                    <IconDots size={15} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => onEdit(c)} className="text-xs gap-2">
                    <IconEdit size={13} />
                    Chỉnh sửa lớp
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onDelete(c)}
                    className="text-xs gap-2 text-destructive"
                  >
                    <IconTrash size={13} />
                    Xóa lớp học
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
