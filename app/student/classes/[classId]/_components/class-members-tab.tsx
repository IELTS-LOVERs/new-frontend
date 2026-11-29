"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassDetail } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface ClassMembersTabProps {
  students: ClassDetail["students"]
  currentUserId?: string
}

export function ClassMembersTab({
  students,
  currentUserId,
}: ClassMembersTabProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Học sinh</TableHead>
            <TableHead className="w-36 text-center">Mục tiêu (Band)</TableHead>
            <TableHead className="w-28 text-right">Vai trò</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((student) => {
            const isMe = Boolean(currentUserId) && student.id === currentUserId
            return (
              <TableRow key={student.id} className={cn(isMe && "bg-primary-soft/60")}>
                <TableCell className="font-medium text-foreground">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-bg-subtle text-xs font-semibold text-foreground">
                      {student.fullName.slice(0, 1)}
                    </div>
                    <span className="truncate">{student.fullName}</span>
                    {isMe && (
                      <Badge variant="default" className="rounded-md text-[11px]">
                        Bạn
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-center text-xs font-semibold tracking-[-0.03em] text-primary tabular-nums">
                  {student.targetBand ? `Band ${student.targetBand}` : "—"}
                </TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">
                  {isMe ? "Thành viên" : "Học viên"}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
