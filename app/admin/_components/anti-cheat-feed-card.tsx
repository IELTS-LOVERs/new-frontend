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
import type { AntiCheatTriageItem } from "@/lib/api/anti-cheat"
import { formatDate } from "@/lib/format"
import { IconShieldCheck } from "@tabler/icons-react"

export interface AntiCheatFeedCardProps {
  attempts: AntiCheatTriageItem[]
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
    <Card data-testid="admin-monitoring-feed-card">
      <CardHeader hasAction>
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>Giám sát chống gian lận</CardTitle>
          <CardDescription>Phiên rủi ro cao đang chờ rà soát</CardDescription>
        </div>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/monitoring?risk=high">Xem tất cả</Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <QueryError
            error={error}
            onRetry={onRetry}
            fallbackMessage="Không tải được danh sách phiên cần kiểm tra."
          />
        ) : attempts.length === 0 ? (
          <EmptyState
            icon={IconShieldCheck}
            title="Chưa có cảnh báo bất thường"
            description="Hệ thống chưa ghi nhận phiên làm bài nào cần kiểm tra quy chế."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {attempts.map((item) => {
              const reasons = item.riskReasons.slice(0, 3)
              const submittedAt = item.submittedAt ?? null
              return (
                <li
                  key={item.attemptId}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {item.studentName}
                      </span>
                      <Badge variant="destructive" className="tabular-nums">
                        {item.riskScore}/100
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.examTitle} ·{" "}
                      <span className="tabular-nums">
                        {submittedAt ? formatDate(submittedAt) : "Đang làm bài"}
                      </span>
                    </p>
                    {reasons.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {reasons.map((reason) => (
                          <Badge
                            key={reason}
                            variant="categoryGray"
                            className="h-auto whitespace-normal px-1.5 text-[11px] font-normal"
                          >
                            {reason}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button variant="outline" size="sm" asChild className="h-7 shrink-0 text-xs">
                    <Link href={`/admin/monitoring?risk=high&attemptId=${item.attemptId}`}>
                      Kiểm tra
                    </Link>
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
