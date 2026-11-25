"use client"

import Link from "next/link"
import { IconChecklist } from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { SKILL_LABEL, formatDateShort } from "@/lib/format"
import type { AssignmentSummary } from "@/lib/api/types"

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
      <>
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </>
    )
  }

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={IconChecklist}
        title="Chưa có bài tập nào"
        description="Giao bài thi đầu tiên cho lớp học này."
        action={
          <Button className="gap-2" onClick={onOpenAssign}>
            <IconChecklist size={16} /> Giao bài ngay
          </Button>
        }
      />
    )
  }

  return (
    <>
      {assignments.map((a) => {
        // G3: GET /assignments không có stats → ẩn cột tiến độ khi không có dữ liệu
        const hasStats = a.stats && a.stats.assigned > 0
        const pct = hasStats ? Math.round((a.stats.submitted / a.stats.assigned) * 100) : 0
        return (
          <div
            key={a.id}
            className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
          >
            <div className="min-w-0 space-y-1">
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
              <div className="w-36 space-y-1">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Đã nộp</span>
                  <span className="font-mono">
                    {hasStats ? `${a.stats.submitted}/${a.stats.assigned}` : "—"}
                  </span>
                </div>
                {hasStats ? (
                  <Progress value={pct} className="h-1.5" />
                ) : (
                  <div
                    className="h-1.5 rounded-full bg-muted"
                    title="Chưa có thống kê tiến độ"
                  />
                )}
              </div>
              <Button variant="outline" size="sm" className="h-8 text-xs font-medium" asChild>
                <Link href={`/teacher/assignments/${a.id}`}>Xem tiến độ</Link>
              </Button>
            </div>
          </div>
        )
      })}
    </>
  )
}
