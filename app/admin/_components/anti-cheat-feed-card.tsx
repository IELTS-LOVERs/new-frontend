"use client"

import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { SuspiciousAttemptReport } from "@/lib/api/anti-cheat"
import { formatDate } from "@/lib/format"
import { IconShieldCheck } from "@tabler/icons-react"
import { formatEventBreakdown } from "./admin-overview-helpers"

export interface AntiCheatFeedCardProps {
  attempts: SuspiciousAttemptReport[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function AntiCheatFeedCard({
  attempts,
  isLoading,
  isError,
  error,
  onRetry,
}: AntiCheatFeedCardProps) {
  return (
    <Card>
      <CardHeader hasAction>
        <div className="min-w-0 flex flex-col gap-1">
          <CardTitle>Giám sát Anti-Cheat</CardTitle>
          <CardDescription>Các phiên làm bài có dấu hiệu bất thường</CardDescription>
        </div>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href="/teacher/submissions?tab=suspicious">Xem tất cả</Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <QueryError
            error={error}
            onRetry={onRetry}
            fallbackMessage="Không tải được danh sách cảnh báo anti-cheat."
          />
        ) : attempts.length === 0 ? (
          <EmptyState
            icon={IconShieldCheck}
            title="Chưa có cảnh báo bất thường"
            description="Hệ thống chưa ghi nhận phiên làm bài nào vi phạm quy chế."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {attempts.map((item) => {
              const events = formatEventBreakdown(item.eventsByType, 3)
              const submittedAt = (item.submittedAt as string | null | undefined) ?? null
              return (
                <li
                  key={item.attemptId}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {item.studentName}
                      </span>
                      <Badge variant="destructive" className="font-mono tabular-nums">
                        {item.totalEvents} sự kiện
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.examTitle} ·{" "}
                      <span className="font-mono tabular-nums">{formatDate(submittedAt)}</span>
                    </p>
                    {events.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {events.map((ev) => (
                          <Badge
                            key={ev.type}
                            variant="outline"
                            className="h-5 px-1.5 text-[11px] font-normal tabular-nums"
                          >
                            {ev.label}: {ev.count}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button variant="outline" size="sm" asChild className="h-7 shrink-0 text-xs">
                    <Link href={`/teacher/submissions/${item.attemptId}?tab=log`}>Kiểm tra</Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
