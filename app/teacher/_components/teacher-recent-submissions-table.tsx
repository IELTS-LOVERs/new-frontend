"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconChevronRight } from "@tabler/icons-react"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { SuspiciousAttemptReport } from "@/lib/api/anti-cheat"
import type { PendingWritingSubmission, TeacherDashboardStats } from "@/lib/api/types"
import { formatBand, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

type SubmissionFilterTab = "all" | "pending_writing" | "suspicious"

interface NormalizedSubmissionRow {
  attemptId: string
  studentName: string
  examTitle: string
  submittedAt: string | null
  needsGrading: boolean
  isSuspicious: boolean
  scoreText: string
  hasBandScore: boolean
}

export interface TeacherRecentSubmissionsTableProps {
  submissions: TeacherDashboardStats["recentSubmissions"]
  pendingItems: PendingWritingSubmission[]
  suspiciousItems?: SuspiciousAttemptReport[]
}

export function TeacherRecentSubmissionsTable({
  submissions,
  pendingItems,
  suspiciousItems = [],
}: TeacherRecentSubmissionsTableProps) {
  const [activeTab, setActiveTab] = React.useState<SubmissionFilterTab>("all")

  const { allRows, pendingRows, suspiciousRows } = React.useMemo(() => {
    const pendingIds = new Set(pendingItems.map((p) => p.attemptId))
    const suspiciousIds = new Set(suspiciousItems.map((s) => s.attemptId))

    const normalizedAll: NormalizedSubmissionRow[] = submissions.map((sub) => {
      const needsGrading = pendingIds.has(sub.attemptId)
      const isSuspicious = Boolean(sub.suspicious || suspiciousIds.has(sub.attemptId))
      const hasBandScore = sub.examKind !== "practice" && sub.scoringMode !== "raw" && sub.overallBand != null
      const total = sub.totalPoints ?? sub.questionCount ?? 0
      const correct = sub.correctCount ?? sub.rawScore
      const scoreText = hasBandScore
        ? `Band ${formatBand(sub.overallBand)}`
        : total > 0 && correct != null
          ? `${correct}/${total} câu (${sub.percentage ?? Math.round(correct * 100 / total)}%)`
          : "—"

      return {
        attemptId: sub.attemptId,
        studentName: sub.studentName,
        examTitle: sub.examTitle,
        submittedAt: sub.submittedAt,
        needsGrading,
        isSuspicious,
        scoreText,
        hasBandScore,
      }
    })

    const existingIds = new Set(normalizedAll.map((r) => r.attemptId))

    const normalizedPending: NormalizedSubmissionRow[] = normalizedAll.filter(
      (r) => r.needsGrading
    )
    const pendingSeenIds = new Set(normalizedPending.map((r) => r.attemptId))
    for (const item of pendingItems) {
      if (!existingIds.has(item.attemptId) && !pendingSeenIds.has(item.attemptId)) {
        pendingSeenIds.add(item.attemptId)
        normalizedPending.push({
          attemptId: item.attemptId,
          studentName: item.studentName,
          examTitle: item.examTitle,
          submittedAt: item.submittedAt,
          needsGrading: true,
          isSuspicious: Boolean(
            item.hasSuspiciousActivity || suspiciousIds.has(item.attemptId)
          ),
          scoreText: "—",
          hasBandScore: false,
        })
      }
    }

    const normalizedSuspicious: NormalizedSubmissionRow[] = normalizedAll.filter(
      (r) => r.isSuspicious
    )
    const suspiciousSeenIds = new Set(normalizedSuspicious.map((r) => r.attemptId))
    for (const item of suspiciousItems) {
      if (!existingIds.has(item.attemptId) && !suspiciousSeenIds.has(item.attemptId)) {
        suspiciousSeenIds.add(item.attemptId)
        normalizedSuspicious.push({
          attemptId: item.attemptId,
          studentName: item.studentName,
          examTitle: item.examTitle,
          submittedAt: item.submittedAt,
          needsGrading: pendingIds.has(item.attemptId),
          isSuspicious: true,
          scoreText: "—",
          hasBandScore: false,
        })
      }
    }

    return {
      allRows: normalizedAll,
      pendingRows: normalizedPending,
      suspiciousRows: normalizedSuspicious,
    }
  }, [submissions, pendingItems, suspiciousItems])

  const visibleRows =
    activeTab === "pending_writing"
      ? pendingRows
      : activeTab === "suspicious"
        ? suspiciousRows
        : allRows

  const emptyMessage =
    activeTab === "pending_writing"
      ? "Không có bài Writing nào đang chờ chấm."
      : activeTab === "suspicious"
        ? "Không có bài nộp nào có dấu hiệu bất thường."
        : "Chưa có bài nộp nào."

  return (
    <section aria-labelledby="recent-submissions-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2
          id="recent-submissions-heading"
          className="font-heading text-sm font-semibold text-foreground sm:text-base"
        >
          Bài thi nộp gần đây
        </h2>
        <p className="text-xs text-muted-foreground">
          Các bài làm của học sinh vừa hoàn thành cần theo dõi và chấm điểm
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (
              value === "all" ||
              value === "pending_writing" ||
              value === "suspicious"
            ) {
              setActiveTab(value)
            }
          }}
          className="gap-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <TabsList className="group-data-horizontal/tabs:h-auto max-w-full flex-wrap bg-bg-subtle p-0.5 sm:group-data-horizontal/tabs:h-8 sm:flex-nowrap">
              <TabsTrigger value="all" className="h-7 gap-1.5 px-2.5 text-xs">
                <span>Tất cả</span>
                <span className="font-sans text-[11px] text-muted-foreground tabular-nums">
                  {allRows.length}
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="pending_writing"
                className="h-7 gap-1.5 px-2.5 text-xs"
              >
                <span>Chờ chấm Writing</span>
                <span className="font-sans text-[11px] text-muted-foreground tabular-nums">
                  {pendingRows.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="suspicious" className="h-7 gap-1.5 px-2.5 text-xs">
                <span>Cần kiểm tra</span>
                <span className="font-sans text-[11px] text-muted-foreground tabular-nums">
                  {suspiciousRows.length}
                </span>
              </TabsTrigger>
            </TabsList>

            <Button variant="ghost" size="sm" asChild className="shrink-0">
              <Link href="/teacher/submissions">
                <span>Xem tất cả bài nộp</span>
                <IconChevronRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </div>

          <TabsContent value={activeTab} className="mt-0">
            <Table className="table-fixed sm:table-auto">
              <TableHeader>
                <TableRow>
                  <TableHead>Học sinh</TableHead>
                  <TableHead className="hidden sm:table-cell">Đề thi</TableHead>
                  <TableHead className="hidden w-40 sm:table-cell">
                    Thời gian nộp
                  </TableHead>
                  <TableHead className="hidden w-40 md:table-cell">Trạng thái</TableHead>
                  <TableHead className="w-24 px-2 text-right sm:w-32 sm:px-4">Kết quả</TableHead>
                  <TableHead className="w-24 pl-1 pr-3 text-right sm:w-32 sm:px-4">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      {emptyMessage}
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleRows.map((row) => (
                    <TableRow key={row.attemptId}>
                      <TableCell className="min-w-0 font-medium text-foreground">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <UserAvatar
                            fullName={row.studentName}
                            size="xs"
                            className="rounded-full bg-primary-soft font-sans font-semibold text-primary ring-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex min-w-0 flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:gap-1.5">
                              <span className="whitespace-normal text-sm font-medium text-foreground sm:truncate sm:whitespace-nowrap">
                                {row.studentName}
                              </span>
                              {row.isSuspicious && activeTab !== "suspicious" && (
                                <Badge
                                  variant="destructive"
                                  withDot
                                  className="shrink-0 border-transparent px-1.5 py-0 text-[10px] font-medium"
                                >
                                  Cần chú ý
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-[11px] font-normal text-muted-foreground sm:hidden">
                              {row.examTitle}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden max-w-[130px] truncate text-xs text-muted-foreground sm:table-cell sm:max-w-xs">
                        {row.examTitle}
                      </TableCell>
                      <TableCell className="hidden font-sans text-xs text-muted-foreground tabular-nums sm:table-cell">
                        {formatDate(row.submittedAt)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {row.needsGrading ? (
                          <Badge
                            variant="warning"
                            withDot
                            className="border-transparent font-medium"
                          >
                            Chờ chấm Writing
                          </Badge>
                        ) : row.isSuspicious ? (
                          <Badge
                            variant="destructive"
                            withDot
                            className="border-transparent font-medium"
                          >
                            Cần kiểm tra
                          </Badge>
                        ) : (
                          <Badge
                            variant="success"
                            withDot
                            className="border-transparent font-medium"
                          >
                            Đã nộp
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "w-24 whitespace-normal px-2 text-right font-sans text-xs font-semibold tracking-[-0.03em] tabular-nums sm:w-32 sm:px-4 sm:text-sm",
                          row.hasBandScore ? "text-primary" : "text-muted-foreground"
                        )}
                      >
                        {row.scoreText}
                      </TableCell>
                      <TableCell className="w-24 pl-1 pr-3 text-right sm:w-32 sm:px-4">
                        {row.needsGrading ? (
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                            className="h-7 border-primary/25 bg-primary-soft/60 px-2 text-xs font-medium text-primary hover:bg-primary-soft hover:text-primary sm:px-2.5"
                          >
                            <Link href={`/teacher/grading/${row.attemptId}`}>
                              <span>Chấm ngay</span>
                              <IconArrowRight data-icon="inline-end" aria-hidden />
                            </Link>
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            asChild
                            className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                          >
                            <Link href={`/teacher/submissions/${row.attemptId}`}>
                              Xem bài
                            </Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  )
}
