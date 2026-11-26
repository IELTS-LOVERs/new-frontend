"use client"

import Link from "next/link"
import {
  IconChartBar,
  IconChecklist,
  IconDots,
  IconUserMinus,
  IconUserPlus,
} from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { formatBand } from "@/lib/format"
import type { ClassRosterStudent } from "@/lib/api/types"

export interface ClassRosterTableProps {
  roster: ClassRosterStudent[]
  onOpenAddStudents: () => void
  onSelectStudent: (student: ClassRosterStudent) => void
  onAssignStudent: (studentId: string) => void
  onRequestRemove: (student: ClassRosterStudent) => void
}

export function ClassRosterTable({
  roster,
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
        description="Mời học sinh bằng mã lớp hoặc thêm trực tiếp qua danh sách email."
        action={
          <Button className="gap-2" onClick={onOpenAddStudents}>
            <IconUserPlus size={16} /> Thêm học sinh
          </Button>
        }
      />
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs">Học sinh</TableHead>
            <TableHead className="text-xs">Email</TableHead>
            <TableHead className="text-center font-mono text-xs w-20">Mục tiêu</TableHead>
            <TableHead className="text-center font-mono text-xs w-16">L</TableHead>
            <TableHead className="text-center font-mono text-xs w-16">R</TableHead>
            <TableHead className="text-center font-mono text-xs w-16">W</TableHead>
            <TableHead className="text-center font-mono text-xs w-20">Overall</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {roster.map((student) => (
            <TableRow
              key={student.id}
              className="cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={() => onSelectStudent(student)}
            >
              <TableCell>
                <span className="font-medium text-xs sm:text-sm text-foreground">
                  {student.fullName}
                </span>
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {student.email}
              </TableCell>
              <TableCell className="text-center">
                <Badge variant="outline" className="font-mono text-xs">
                  {formatBand(student.targetBand)}
                </Badge>
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium">
                {formatBand(student.listening)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium">
                {formatBand(student.reading)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-medium">
                {formatBand(student.writing)}
              </TableCell>
              <TableCell className="text-center font-mono text-xs font-semibold text-primary">
                {formatBand(student.overall)}
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8" aria-label={`Thao tác với ${student.fullName}`}>
                      <IconDots size={15} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onSelectStudent(student)}>
                      <IconChartBar size={14} /> Xem nhanh
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/teacher/students/${student.id}/progress`}>
                        <IconChartBar size={14} /> Xem tiến độ
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAssignStudent(student.id)}>
                      <IconChecklist size={14} /> Giao bài riêng
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => onRequestRemove(student)}
                    >
                      <IconUserMinus size={14} /> Xoá khỏi lớp
                    </DropdownMenuItem>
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
