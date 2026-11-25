"use client"

import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
import { StatusBadge } from "@/components/shared/status-badge"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format"
import { IconInbox } from "@tabler/icons-react"
import {
  formatRecentSubmissionScore,
  type RecentSubmissionItem,
} from "./admin-overview-helpers"

export interface RecentSubmissionsCardProps {
  submissions: RecentSubmissionItem[]
  pendingGradingCount: number
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function RecentSubmissionsCard({
  submissions,
  pendingGradingCount,
  isLoading,
  isError,
  error,
  onRetry,
}: RecentSubmissionsCardProps) {
  return (
    <Card>
      <CardHeader hasAction>
        <div className="min-w-0 flex flex-col gap-1">
          <CardTitle>Bài nộp gần đây</CardTitle>
          <CardDescription>Hoạt động nộp bài mới nhất trên toàn nền tảng</CardDescription>
        </div>
        <CardAction className="flex flex-wrap items-center gap-2">
          {pendingGradingCount > 0 && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/submissions?tab=pending">
                Chờ chấm ({pendingGradingCount})
              </Link>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href="/teacher/submissions">Tất cả bài nộp</Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <QueryError
            error={error}
            onRetry={onRetry}
            fallbackMessage="Không tải được danh sách bài nộp gần đây."
          />
        ) : submissions.length === 0 ? (
          <EmptyState
            icon={IconInbox}
            title="Chưa có bài nộp nào"
            description="Các bài thi và luyện tập học sinh nộp sẽ hiển thị tại đây."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Học sinh</TableHead>
                <TableHead>Đề thi</TableHead>
                <TableHead className="hidden md:table-cell">Thời gian nộp</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Kết quả</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((sub) => {
                const submittedAt = (sub.submittedAt as string | null | undefined) ?? null
                return (
                  <TableRow key={sub.attemptId}>
                    <TableCell className="font-medium text-foreground">
                      {sub.studentName}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm text-foreground">{sub.examTitle}</span>
                        {sub.examKind && (
                          <Badge variant="outline" className="h-5 px-1.5 text-[11px] font-normal">
                            {sub.examKind === "practice" ? "Luyện tập" : "Thi thử"}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden font-mono text-xs text-muted-foreground tabular-nums md:table-cell">
                      {formatDate(submittedAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={sub.suspicious ? "danger" : "info"}
                        label={sub.suspicious ? "Cần kiểm tra" : "Đã nộp"}
                      />
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                      {formatRecentSubmissionScore(sub)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
                        <Link href={`/teacher/submissions/${sub.attemptId}`}>Xem bài</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
