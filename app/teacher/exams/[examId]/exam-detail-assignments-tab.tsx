"use client"

import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { AssignmentStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { IconChecklist } from "@tabler/icons-react"
import { formatDate } from "@/lib/format"
import type { AssignmentSummary } from "@/lib/api/types"

export interface ExamDetailAssignmentsTabProps {
  isLoading: boolean
  assignments: AssignmentSummary[]
  onOpenAssign: () => void
}

export function ExamDetailAssignmentsTab({
  isLoading,
  assignments,
  onOpenAssign,
}: ExamDetailAssignmentsTabProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    )
  }

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={IconChecklist}
        title="Đề chưa được giao"
        description="Giao đề này cho một lớp hoặc học sinh để theo dõi tiến độ."
        action={
          <Button onClick={onOpenAssign}>
            <IconChecklist data-icon="inline-start" aria-hidden /> Giao bài
          </Button>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {assignments.map((a) => {
        const stats = a.stats ?? { assigned: 0, submitted: 0, inProgress: 0 }
        const pct = stats.assigned ? Math.round((stats.submitted / stats.assigned) * 100) : 0
        return (
          <Card key={a.id} padding="compact" className="border-border shadow-none">
            <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-foreground">{a.className ?? a.targetLabel}</p>
                  <AssignmentStatusBadge status={a.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Giao {formatDate(a.assignedAt)} · Hạn{" "}
                  {a.deadline ? formatDate(a.deadline) : "không giới hạn"}
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex w-40 flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Đã nộp</span>
                    <span className="font-mono tabular-nums">
                      {stats.submitted}/{stats.assigned}
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/teacher/assignments/${a.id}`}>Xem tiến độ</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
