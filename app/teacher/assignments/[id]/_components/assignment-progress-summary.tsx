"use client"

import {
  IconAlertTriangle,
  IconCalendar,
  IconCircleCheck,
  IconClock,
  IconClockHour4,
  IconUser,
} from "@tabler/icons-react"
import { StatCard } from "@/components/shared/stat-card"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { formatBand, formatDate, formatDuration } from "@/lib/format"

export interface AssignmentProgressSummaryProps {
  submitted: number
  inProgress: number
  notStarted: number
  total: number
  pct: number
  averageBand: number | null
  deadlineIso: string | null
  deadlineMs: number | null
  remainingSeconds: number | null
  overdue: boolean
  now: number
}

export function AssignmentProgressSummary({
  submitted,
  inProgress,
  notStarted,
  total,
  pct,
  averageBand,
  deadlineIso,
  deadlineMs,
  remainingSeconds,
  overdue,
  now,
}: AssignmentProgressSummaryProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Đã nộp"
          value={`${submitted}/${total}`}
          icon={IconCircleCheck}
          accent
          hint={`${pct}% hoàn thành`}
        />
        <StatCard
          label="Đang làm"
          value={inProgress}
          icon={IconClockHour4}
          hint="Học sinh đang thi"
        />
        <StatCard
          label="Chưa làm"
          value={notStarted}
          icon={IconUser}
          hint="Chưa bắt đầu"
        />
        <StatCard
          label="Band TB"
          value={formatBand(averageBand)}
          icon={IconCircleCheck}
          hint="Điểm Overall trung bình"
        />
      </div>

      <Card className="border-border shadow-xs">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="font-heading text-sm font-bold">
                Tiến độ tổng thể
              </CardTitle>
              <CardDescription className="text-xs">
                {submitted}/{total} học sinh đã hoàn thành bài
              </CardDescription>
            </div>
            <div
              className={cn(
                "flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-sm font-bold",
                overdue ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
              )}
            >
              {overdue ? <IconAlertTriangle size={16} /> : <IconClock size={16} />}
              {overdue
                ? "Đã quá hạn"
                : deadlineMs !== null && now === 0
                  ? "—"
                  : remainingSeconds !== null
                    ? `Còn ${formatDuration(remainingSeconds)}`
                    : "Không giới hạn"}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-5">
          <Progress value={pct} className="h-2.5" />
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <IconCalendar size={13} /> Hạn nộp:{" "}
              {deadlineIso ? formatDate(deadlineIso) : "Không giới hạn"}
            </span>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
