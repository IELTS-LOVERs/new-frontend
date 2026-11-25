"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, useQueryState } from "nuqs"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/shared/status-badge"
import { PageHeader } from "@/components/shared/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  IconAward,
  IconBook,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react"
import { ApiError } from "@/lib/api/client"
import { formatBand, formatDate } from "@/lib/format"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import type { MyAttemptItem } from "@/lib/api/attempts"

const PAGE_LIMIT = 10

export default function StudentResultsListPage() {
  return <RealResultsList />
}

// ─── REAL ────────────────────────────────────────────────────────────────────
function RealResultsList() {
  const [rawPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const page = Math.max(1, rawPage)

  // Gọi 1 query gộp submitted & expired (auto-submit hết giờ) với pagination server-side
  const attemptsQuery = useMyAttemptsQuery({
    status: "submitted,expired",
    page,
    limit: PAGE_LIMIT,
  })

  const isLoading = attemptsQuery.isLoading
  const error = attemptsQuery.error
  const items = attemptsQuery.data?.items ?? []
  const pagination = attemptsQuery.data?.pagination ?? {
    total: 0,
    page,
    limit: PAGE_LIMIT,
    totalPages: 1,
  }

  const refetch = () => {
    void attemptsQuery.refetch()
  }

  return (
    <ResultsListView
      items={items}
      isLoading={isLoading}
      error={error}
      refetch={refetch}
      pagination={pagination}
    />
  )
}

// ─── Shared View ─────────────────────────────────────────────────────────────
function ResultsListView({
  items,
  isLoading,
  error,
  refetch,
  pagination,
}: {
  items: MyAttemptItem[]
  isLoading: boolean
  error: unknown
  refetch: () => void
  pagination: { total: number; page: number; limit: number; totalPages: number }
}) {
  const [rawPage, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const page = Math.max(1, rawPage)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          title="Lịch sử kết quả thi & bảng điểm"
          description="Xem lại chi tiết từng bài thi và nhận xét đánh giá của giáo viên"
        />
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    const message =
      error instanceof ApiError
        ? error.message
        : "Không tải được danh sách kết quả."
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          title="Lịch sử kết quả thi & bảng điểm"
          description="Xem lại chi tiết từng bài thi và nhận xét đánh giá của giáo viên"
        />
        <EmptyState
          icon={IconAward}
          title="Không tải được kết quả"
          description={message}
          action={
            <Button variant="default" size="sm" onClick={refetch} className="font-semibold">
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          title="Lịch sử kết quả thi & bảng điểm"
          description="Xem lại chi tiết từng bài thi và nhận xét đánh giá của giáo viên"
        />
        <EmptyState
          icon={IconBook}
          title="Chưa có bài thi nào đã nộp"
          description="Hoàn thành bài thi đầu tiên để xem điểm số và nhận xét chi tiết tại đây."
          action={
            <Button variant="default" size="sm" asChild className="font-semibold">
              <Link href="/student/exams">Xem danh sách đề thi</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Lịch sử kết quả thi & bảng điểm"
        description="Xem lại chi tiết từng bài thi và nhận xét đánh giá của giáo viên"
      />

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Tên đề thi</TableHead>
              <TableHead className="text-center font-mono text-xs w-24">Listening</TableHead>
              <TableHead className="text-center font-mono text-xs w-24">Reading</TableHead>
              <TableHead className="text-center font-mono text-xs w-24">Writing</TableHead>
              <TableHead className="text-center font-mono text-xs w-24">Overall</TableHead>
              <TableHead className="text-xs hidden sm:table-cell w-36">Thời gian nộp</TableHead>
              <TableHead className="text-xs hidden md:table-cell w-32">Trạng thái</TableHead>
              <TableHead className="text-right text-xs w-28">Chi tiết</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((att) => {
              const isPracticeAttempt =
                att.examKind === "practice" || att.exam?.kind === "practice"
              const isRawAttempt =
                att.scoringMode === "raw" ||
                (att.scoringMode !== "band" && isPracticeAttempt)

              // G11 fallback: không biết đề có Writing hay không nếu chưa có exam.skills.
              // Chỉ áp dụng heuristic thiếu band cho bài thi chấm band (không áp dụng cho raw practice).
              const hasWritingSkill =
                att.exam?.skills?.includes("writing") ??
                (!isRawAttempt &&
                  att.scores.writingBand == null &&
                  att.scores.overallBand == null)
              const isWritingPending =
                hasWritingSkill &&
                att.scores.writingBand == null &&
                att.scores.writingTask1Band == null &&
                att.scores.writingTask2Band == null

              const countTotal =
                (att.correctCount ?? 0) +
                (att.wrongCount ?? 0) +
                (att.blankCount ?? 0)
              const isWritingOnlyRaw =
                isRawAttempt &&
                hasWritingSkill &&
                countTotal === 0 &&
                (att.totalPoints ?? 0) === 0

              return (
                <TableRow key={att.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium text-xs sm:text-sm text-foreground">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/student/results/${att.id}`}
                        className="hover:text-primary transition-colors"
                      >
                        {att.exam?.title ?? "Bài thi"}
                      </Link>
                      {isPracticeAttempt && (
                        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          Luyện tập
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(att.scores.listeningBand)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(att.scores.readingBand)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(att.scores.writingBand)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-semibold text-primary">
                    {isWritingOnlyRaw
                      ? formatBand(att.scores.writingBand)
                      : isRawAttempt
                        ? att.correctCount !== undefined
                          ? `${att.correctCount}/${countTotal || att.totalPoints || 0}${
                              countTotal > 0
                                ? ` (${Math.round((att.correctCount / countTotal) * 100)}%)`
                                : ""
                            }`
                          : att.rawScore !== undefined
                            ? `${att.rawScore}/${att.totalPoints ?? 0}${
                                att.percentage !== undefined ? ` (${att.percentage}%)` : ""
                              }`
                            : "—"
                        : formatBand(att.scores.overallBand)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">
                    {formatDate(att.submittedAt)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {isWritingPending ? (
                      <StatusBadge status="warning" label="Chờ chấm Writing" />
                    ) : att.status === "expired" ? (
                      <StatusBadge status="danger" label="Hết giờ" />
                    ) : (
                      <StatusBadge status="completed" label="Đã chấm xong" />
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" className="h-7 text-xs font-medium px-2.5" asChild>
                      <Link href={`/student/results/${att.id}`}>Xem bài</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination — server-side qua nuqs ?page= */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Trang <span className="font-semibold text-foreground">{pagination.page}</span> /{" "}
            {pagination.totalPages} · Tổng{" "}
            <span className="font-semibold text-foreground">{pagination.total}</span> bài
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 text-xs"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <IconChevronLeft size={14} />
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 text-xs"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Sau
              <IconChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
