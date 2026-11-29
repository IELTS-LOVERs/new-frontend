"use client"

import * as React from "react"
import { IconCircleCheck, IconCopy } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { ClassDetail } from "@/lib/api/types"

interface ClassSummaryBannerProps {
  classDetail: ClassDetail
  completedCount: number
  pendingCount: number
  progressPct: number
  copiedCode: boolean
  onCopyCode: () => void
}

export function ClassSummaryBanner({
  classDetail,
  completedCount,
  pendingCount,
  progressPct,
  copiedCode,
  onCopyCode,
}: ClassSummaryBannerProps) {
  return (
    <Card padding="default">
      <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary-soft text-sm font-semibold text-primary">
            {(classDetail.teacher?.fullName ?? "GV").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
                Giáo viên: {classDetail.teacher?.fullName ?? "—"}
              </h2>
              <Badge variant="secondary" className="rounded-md text-[11px]">
                Chủ nhiệm
              </Badge>
              <button
                type="button"
                onClick={onCopyCode}
                title="Bấm để sao chép mã lớp"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-bg-subtle/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums transition-colors hover:bg-bg-subtle"
              >
                <span>Mã: {classDetail.code}</span>
                {copiedCode ? (
                  <IconCircleCheck className="size-3 text-[var(--success)]" aria-hidden />
                ) : (
                  <IconCopy className="size-3 text-muted-foreground" aria-hidden />
                )}
              </button>
            </div>
            {classDetail.description && (
              <p className="text-xs text-muted-foreground">{classDetail.description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/50 p-3 sm:w-64">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Tiến độ cá nhân</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {progressPct}%
            </span>
          </div>
          <Progress value={progressPct} className="h-1.5" />
          <p className="text-right text-[11px] text-muted-foreground tabular-nums">
            {completedCount} bài đã nộp · {pendingCount} bài cần làm
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
