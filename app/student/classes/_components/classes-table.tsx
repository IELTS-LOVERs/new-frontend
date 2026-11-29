"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconChevronRight,
  IconCircleCheck,
  IconCopy,
  IconSchool,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassSummary } from "@/lib/api/types"

export interface ClassListItem extends ClassSummary {
  teacherName: string | null
  totalAssignments: number | null
  completedAssignments: number | null
}

interface ClassesTableProps {
  items: ClassListItem[]
  copiedCode: string | null
  onCopyCode: (code: string) => void
}

export function ClassesTable({
  items,
  copiedCode,
  onCopyCode,
}: ClassesTableProps) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[260px]">Lớp học</TableHead>
            <TableHead className="w-[140px]">Mã lớp</TableHead>
            <TableHead className="min-w-[170px]">Giáo viên</TableHead>
            <TableHead className="w-[180px]">Tiến độ bài tập</TableHead>
            <TableHead className="w-[110px] text-right">Sĩ số</TableHead>
            <TableHead className="w-[130px] text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((cls) => {
            const isCopied = copiedCode === cls.code
            const hasProgress =
              cls.totalAssignments !== null && cls.completedAssignments !== null
            const progress =
              hasProgress && (cls.totalAssignments ?? 0) > 0
                ? Math.round(
                    ((cls.completedAssignments ?? 0) / (cls.totalAssignments ?? 1)) * 100
                  )
                : 0

            return (
              <TableRow key={cls.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                      <IconSchool className="size-4" aria-hidden />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link
                        href={`/student/classes/${cls.id}`}
                        className="truncate font-heading text-sm font-semibold text-foreground transition-colors hover:text-primary"
                      >
                        {cls.name}
                      </Link>
                      <p className="max-w-sm truncate text-xs text-muted-foreground">
                        {cls.description || "Lớp học luyện thi IELTS."}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <button
                    type="button"
                    onClick={() => onCopyCode(cls.code)}
                    className="group inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-subtle/60 px-2.5 py-1 font-mono text-xs font-semibold text-foreground tabular-nums transition-colors hover:bg-bg-subtle"
                    title="Bấm để sao chép mã lớp"
                  >
                    <span>{cls.code}</span>
                    {isCopied ? (
                      <IconCircleCheck className="size-3.5 text-[var(--success)]" aria-hidden />
                    ) : (
                      <IconCopy className="size-3.5 text-muted-foreground group-hover:text-foreground" aria-hidden />
                    )}
                  </button>
                </TableCell>

                <TableCell>
                  {cls.teacherName ? (
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">
                        {cls.teacherName.slice(0, 1)}
                      </div>
                      <span className="truncate text-xs font-medium text-foreground">
                        {cls.teacherName}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell>
                  {hasProgress ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="font-mono text-muted-foreground">
                          {cls.completedAssignments}/{cls.totalAssignments} đã nộp
                        </span>
                        <span className="font-mono font-semibold text-foreground">
                          {progress}%
                        </span>
                      </div>
                      <Progress value={progress} className="h-1.5 w-full" />
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-right tabular-nums">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {cls.studentsCount}
                  </span>
                  <span className="ml-1 text-[11px] text-muted-foreground">học sinh</span>
                </TableCell>

                <TableCell className="text-right">
                  <Button variant="default" size="sm" asChild>
                    <Link href={`/student/classes/${cls.id}`}>
                      <span>Vào lớp</span>
                      <IconChevronRight data-icon="inline-end" aria-hidden />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
