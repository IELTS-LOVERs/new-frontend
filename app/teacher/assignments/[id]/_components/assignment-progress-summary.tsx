"use client"

import {
  IconAlertTriangle,
  IconCalendar,
  IconClock,
} from "@tabler/icons-react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { formatBand, formatDate, formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface AssignmentProgressSummaryProps {
  submitted: number
  onTime: number
  late: number
  expired: number
  practice?: boolean
  meanAccuracy?: number | null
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
  onTime,
  late,
  expired,
  practice,
  meanAccuracy,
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
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border sm:grid-cols-3 xl:flex xl:divide-x">
        {[
          ["Nộp đúng hạn", onTime],
          ["Nộp muộn", late],
          ["Đang làm", inProgress],
          ["Chưa mở", notStarted],
          ["Quá hạn chưa nộp", expired],
          [practice ? "Độ chính xác TB" : "Band trung bình", practice ? meanAccuracy == null ? "—" : `${meanAccuracy}%` : formatBand(averageBand)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 flex-1 border-b px-3 py-2.5 last:border-b-0 xl:border-b-0">
            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Tiến độ tổng thể</CardTitle>
          <CardDescription className="text-xs tabular-nums">
            {submitted}/{total} học sinh đã hoàn thành bài
          </CardDescription>
          <CardAction>
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums",
                overdue
                  ? "border-[var(--error-border)] bg-[var(--danger-bg)] text-[var(--danger)]"
                  : "border-primary/20 bg-primary-soft text-primary"
              )}
            >
              {overdue ? (
                <IconAlertTriangle size={14} aria-hidden />
              ) : (
                <IconClock size={14} aria-hidden />
              )}
              <span>
                {overdue
                  ? "Đã quá hạn"
                  : deadlineMs !== null && now === 0
                    ? "—"
                    : remainingSeconds !== null
                      ? `Còn ${formatDuration(remainingSeconds)}`
                      : "Không giới hạn"}
              </span>
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Progress value={pct} className="h-2.5" />
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground tabular-nums">
            <span className="flex items-center gap-1.5">
              <IconCalendar size={13} aria-hidden /> Hạn nộp:{" "}
              {deadlineIso ? formatDate(deadlineIso) : "Không giới hạn"}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
