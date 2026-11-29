"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconAward,
  IconBook,
  IconCalendar,
  IconClockHour4,
  IconPlayerPlay,
} from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { SubmissionStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { MyAssignment } from "@/lib/api/types"
import { formatDate } from "@/lib/format"

interface ClassAssignmentsTabProps {
  assignments: MyAssignment[]
  onOpenStartDialog: (assignment: MyAssignment) => void
}

export function ClassAssignmentsTab({
  assignments,
  onOpenStartDialog,
}: ClassAssignmentsTabProps) {
  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={IconBook}
        title="Không có bài tập nào"
        description="Hiện chưa có bài tập nào thuộc trạng thái này trong lớp học."
      />
    )
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
      {assignments.map((item) => {
        const isSubmitted = item.submissionStatus === "submitted"
        const isInProgress = item.submissionStatus === "in_progress"
        const isNotStarted = item.submissionStatus === "not_started"
        const isExpired = item.submissionStatus === "expired"

        return (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-item-hover sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-sm font-semibold text-foreground sm:text-base">
                  {item.examTitle}
                </h3>
                <Badge
                  variant="secondary"
                  className="rounded-md text-[11px] tabular-nums"
                >
                  {item.durationMinutes} phút
                </Badge>
                <SubmissionStatusBadge status={item.submissionStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                <span className="flex items-center gap-1">
                  <IconCalendar className="size-3.5 shrink-0" aria-hidden />
                  Hạn nộp: {item.deadline ? formatDate(item.deadline) : "Không giới hạn"}
                </span>
                <span>·</span>
                <span>Giáo viên giao: {item.teacherName}</span>
              </div>

              {(isSubmitted || (isExpired && Boolean(item.attemptId))) && item.showScore === false && (
                <Badge variant="warning">Chưa công bố điểm</Badge>
              )}
              {(isSubmitted || (isExpired && Boolean(item.attemptId))) && item.showScore !== false && item.scores && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-xs text-muted-foreground">Kết quả:</span>
                  {item.scores.listeningBand != null && (
                    <Badge variant="outline" className="rounded-md text-[11px] tabular-nums">
                      L: {item.scores.listeningBand}
                    </Badge>
                  )}
                  {item.scores.readingBand != null && (
                    <Badge variant="outline" className="rounded-md text-[11px] tabular-nums">
                      R: {item.scores.readingBand}
                    </Badge>
                  )}
                  {item.scores.writingBand != null && (
                    <Badge variant="outline" className="rounded-md text-[11px] tabular-nums">
                      W: {item.scores.writingBand}
                    </Badge>
                  )}
                  {item.scores.overallBand != null && (
                    <Badge variant="default" className="rounded-md text-[11px] font-semibold tabular-nums">
                      Tổng điểm: {item.scores.overallBand}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            <div className="shrink-0">
              {isNotStarted && (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => onOpenStartDialog(item)}
                >
                  <IconPlayerPlay data-icon="inline-start" aria-hidden />
                  <span>Bắt đầu làm bài</span>
                </Button>
              )}

              {isInProgress &&
                (item.attemptId ? (
                  <Button variant="default" size="sm" className="w-full sm:w-auto" asChild>
                    <Link href={`/exam/${item.attemptId}`}>
                      <IconClockHour4 data-icon="inline-start" aria-hidden />
                      <span>Tiếp tục làm bài</span>
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => onOpenStartDialog(item)}
                  >
                    <IconClockHour4 data-icon="inline-start" aria-hidden />
                    <span>Tiếp tục làm bài</span>
                  </Button>
                ))}

              {isSubmitted &&
                (item.attemptId ? (
                  <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                    <Link href={`/student/results/${item.attemptId}`}>
                      <IconAward data-icon="inline-start" aria-hidden />
                      <span>Xem bài giải chi tiết</span>
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled className="w-full sm:w-auto">
                    <IconAward data-icon="inline-start" aria-hidden />
                    <span>Chưa có bài làm</span>
                  </Button>
                ))}

              {isExpired &&
                (item.attemptId ? (
                  <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                    <Link href={`/student/results/${item.attemptId}`}>
                      <IconAward data-icon="inline-start" aria-hidden />
                      <span>Xem bài giải chi tiết</span>
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled className="w-full sm:w-auto">
                    <IconClockHour4 data-icon="inline-start" aria-hidden />
                    <span>Đã quá hạn</span>
                  </Button>
                ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
