"use client"

import Link from "next/link"
import {
  IconAlertTriangle,
  IconChartBar,
  IconChecklist,
  IconDots,
  IconUserMinus,
  IconUserPlus,
} from "@tabler/icons-react"
import { computeExamAlertDisplay } from "@/features/students/lib/milestone-helpers"
import { EmptyState } from "@/components/shared/empty-state"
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
import type { ClassRosterStudent } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

export interface ClassRosterTableProps {
  roster: ClassRosterStudent[]
  readOnly?: boolean
  onOpenAddStudents: () => void
  onSelectStudent: (student: ClassRosterStudent) => void
  onAssignStudent: (studentId: string) => void
  onRequestRemove: (student: ClassRosterStudent) => void
}

export function ClassRosterTable({
  roster,
  readOnly = false,
  onOpenAddStudents,
  onSelectStudent,
  onAssignStudent,
  onRequestRemove,
}: ClassRosterTableProps) {
  if (roster.length === 0) {
    return (
      <EmptyState
        icon={IconUserPlus}
        title="Lớp chưa có học sinh"
        description={
          readOnly
            ? "Lớp học hiện chưa có học sinh nào."
            : "Mời học sinh bằng mã lớp hoặc thêm trực tiếp qua danh sách email."
        }
        action={
          !readOnly ? (
            <Button variant="default" size="sm" onClick={onOpenAddStudents}>
              <IconUserPlus data-icon="inline-start" aria-hidden />
              <span>Thêm học sinh</span>
            </Button>
          ) : undefined
        }
      />
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Học sinh</TableHead>
            <TableHead>Email</TableHead>
            <TableHead className="w-20 text-center font-mono">Mục tiêu</TableHead>
            <TableHead className="w-16 text-center font-mono">L</TableHead>
            <TableHead className="w-16 text-center font-mono">R</TableHead>
            <TableHead className="w-16 text-center font-mono">W</TableHead>
            <TableHead className="w-20 text-center font-mono">Tổng</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {roster.map((student) => (
            <TableRow
              key={student.id}
              className="cursor-pointer"
              onClick={() => onSelectStudent(student)}
            >
              <TableCell className="font-medium text-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>{student.fullName}</span>
                  {(() => {
                    const alert = computeExamAlertDisplay(
                      student.examDate,
                      student.daysToExam
                    )
                    if (!alert.isUpcoming || !alert.badgeText) return null
                    return (
                      <Badge
                        variant={alert.isUrgent ? "overdue" : "warning"}
                        className="h-4 gap-0.5 px-1.5 text-[10px] font-semibold tabular-nums"
                      >
                        <IconAlertTriangle size={10} aria-hidden />
                        <span>{alert.badgeText}</span>
                      </Badge>
                    )
                  })()}
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {student.email}
              </TableCell>
              <TableCell className="text-center tabular-nums">
                <Badge variant="outline" className="font-mono text-xs tabular-nums">
                  {formatBand(student.targetBand)}
                </Badge>
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                {formatBand(student.listening)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                {formatBand(student.reading)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                {formatBand(student.writing)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-semibold text-primary tabular-nums">
                {formatBand(student.overall)}
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Thao tác với ${student.fullName}`}
                    >
                      <IconDots aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => onSelectStudent(student)}>
                        <IconChartBar aria-hidden />
                        Xem nhanh
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/teacher/students/${student.id}/progress`}>
                          <IconChartBar aria-hidden />
                          Xem tiến độ
                        </Link>
                      </DropdownMenuItem>
                      {!readOnly && (
                        <DropdownMenuItem onClick={() => onAssignStudent(student.id)}>
                          <IconChecklist aria-hidden />
                          Giao bài riêng
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                    {!readOnly && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onRequestRemove(student)}
                          >
                            <IconUserMinus aria-hidden />
                            Xoá khỏi lớp
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
