"use client"

import Link from "next/link"
import { IconChecklist } from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { AssignmentSummary } from "@/lib/api/types"
import { SKILL_LABEL, formatDateShort } from "@/lib/format"

export interface ClassAssignmentsTabProps {
  assignments: AssignmentSummary[]
  isLoading: boolean
  onOpenAssign: () => void
}

export function ClassAssignmentsTab({
  assignments,
  isLoading,
  onOpenAssign,
}: ClassAssignmentsTabProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    )
  }

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={IconChecklist}
        title="Chưa có bài tập nào"
        description="Giao bài thi đầu tiên cho lớp học này."
        action={
          <Button variant="default" size="sm" onClick={onOpenAssign}>
            <IconChecklist data-icon="inline-start" aria-hidden />
            <span>Giao bài ngay</span>
          </Button>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {assignments.map((a) => {
        const hasStats = a.stats && a.stats.assigned > 0
        const pct = hasStats ? Math.round((a.stats.submitted / a.stats.assigned) * 100) : 0
        return (
          <div
            key={a.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] transition-colors hover:bg-item-hover md:flex-row md:items-center"
          >
            <div className="min-w-0 flex flex-col gap-1">
              <p className="font-medium text-sm text-foreground">{a.examTitle}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{a.skills?.map((s) => SKILL_LABEL[s]).join(" · ")}</span>
                <span>·</span>
                <span>
                  {a.deadline ? `Hạn ${formatDateShort(a.deadline)}` : "Không giới hạn"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="flex w-36 flex-col gap-1">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Đã nộp</span>
                  <span className="font-mono tabular-nums">
                    {hasStats ? `${a.stats.submitted}/${a.stats.assigned}` : "—"}
                  </span>
                </div>
                {hasStats ? (
                  <Progress value={pct} className="h-1.5" />
                ) : (
                  <div
                    className="h-1.5 rounded-sm bg-muted"
                    title="Chưa có thống kê tiến độ"
                  />
                )}
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/teacher/assignments/${a.id}`}>Xem tiến độ</Link>
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
