"use client"

import * as React from "react"
import Link from "next/link"
import { IconChevronRight, IconCopy, IconSchool } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { ClassListItem } from "./classes-table"

interface ClassesMobileListProps {
  items: ClassListItem[]
  onCopyCode: (code: string) => void
}

export function ClassesMobileList({ items, onCopyCode }: ClassesMobileListProps) {
  return (
    <div className="flex flex-col gap-3 md:hidden">
      {items.map((cls) => {
        const hasProgress =
          cls.totalAssignments !== null && cls.completedAssignments !== null
        const progress =
          hasProgress && (cls.totalAssignments ?? 0) > 0
            ? Math.round(
                ((cls.completedAssignments ?? 0) / (cls.totalAssignments ?? 1)) * 100
              )
            : 0

        return (
          <Card key={cls.id} padding="compact">
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <IconSchool className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-heading text-sm font-semibold text-foreground">
                    {cls.name}
                  </h2>
                  <p className="truncate text-xs text-muted-foreground tabular-nums">
                    {cls.teacherName ? `GV: ${cls.teacherName} · ` : ""}
                    {cls.studentsCount} học sinh
                  </p>
                </div>
              </div>

              {hasProgress ? (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                    <span>Tiến độ bài tập</span>
                    <span className="font-mono font-semibold text-foreground">
                      {cls.completedAssignments}/{cls.totalAssignments} ({progress}%)
                    </span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Tiến độ: —</p>
              )}

              <div className="flex items-center justify-between border-t border-border pt-2">
                <button
                  type="button"
                  onClick={() => onCopyCode(cls.code)}
                  className="flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums hover:text-foreground"
                >
                  <span>Mã: {cls.code}</span>
                  <IconCopy className="size-3.5" aria-hidden />
                </button>
                <Button variant="default" size="sm" asChild>
                  <Link href={`/student/classes/${cls.id}`}>
                    <span>Vào lớp</span>
                    <IconChevronRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
