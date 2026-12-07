"use client"

import Link from "next/link"
import { IconAward, IconClock } from "@tabler/icons-react"
import { SuspiciousBadge, WritingPendingBadge } from "@/components/shared/status-badge"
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
import type { TeacherSubmissionItem } from "@/lib/api/types"
import { formatBand, formatDate, formatDurationHuman } from "@/lib/format"

function renderSubmissionScore(item: TeacherSubmissionItem) {
  if (item.scoringMode !== "raw" && item.overallBand != null) {
    return (
      <span className="font-mono text-xs font-semibold text-primary tabular-nums">
        Band {formatBand(item.overallBand)}
      </span>
    )
  }

  const total = item.totalPoints ?? item.questionCount ?? 0
  if (total > 0) {
    const score = item.correctCount ?? item.rawScore ?? 0
    const pct = item.percentage ?? Math.round((score / total) * 100)
    return (
      <div className="flex flex-col items-center leading-tight">
        <span className="font-mono text-xs font-semibold text-[var(--success)] tabular-nums">
          {score}/{total} đúng
        </span>
        <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{pct}%</span>
      </div>
    )
  }

  if (item.skills.includes("writing")) {
    if (item.writingBand != null) {
      return (
        <span className="font-mono text-xs font-semibold text-primary tabular-nums">
          Writing {formatBand(item.writingBand)}
        </span>
      )
    }
    return (
      <span className="text-[11px] font-medium text-[var(--warning)]">
        {item.writingGraded ? "Đã chấm" : "Chờ chấm"}
      </span>
    )
  }

  if (item.skills.includes("speaking")) {
    if (item.speakingBand != null) {
      return (
        <span className="font-mono text-xs font-semibold text-primary tabular-nums">
          Speaking {formatBand(item.speakingBand)}
        </span>
      )
    }
    return (
      <span className="text-[11px] font-medium text-[var(--warning)]">
        {item.speakingGraded ? "Đã chấm" : "Chờ chấm Speaking"}
      </span>
    )
  }

  return <span className="font-mono text-xs text-muted-foreground">—</span>
}

export interface SubmissionsTableProps {
  items: TeacherSubmissionItem[]
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (nextPage: number) => void
}

export function SubmissionsTable({
  items,
  page,
  totalPages,
  totalCount,
  onPageChange,
}: SubmissionsTableProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Học sinh</TableHead>
              <TableHead>Đề thi</TableHead>
              <TableHead>Thời gian nộp</TableHead>
              <TableHead className="text-center">Kết quả</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const needsWritingGrading =
                item.skills.includes("writing") && !item.writingGraded
              const needsSpeakingGrading =
                item.skills.includes("speaking") && !item.speakingGraded
              const needsAnyGrading = needsWritingGrading || needsSpeakingGrading
              return (
                <TableRow key={item.attemptId}>
                  <TableCell>
                    <div className="font-semibold text-foreground">
                      {item.studentName}
                    </div>
                    {item.studentEmail && (
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {item.studentEmail}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs font-medium text-foreground">
                        {item.examTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge variant="outline" className="text-[10px] font-normal">
                          {item.examKind === "practice" ? "Luyện tập" : "Đề thi thử"}
                        </Badge>
                        {item.partLabels.map((lbl) => (
                          <Badge
                            key={lbl}
                            variant="secondary"
                            className="text-[10px] font-normal"
                          >
                            {lbl}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    <div className="flex items-center gap-1 font-mono tabular-nums">
                      <IconClock className="size-3 shrink-0" aria-hidden />
                      <span>{formatDate(item.submittedAt)}</span>
                    </div>
                    {item.durationSeconds !== null && (
                      <div className="font-mono text-[10px] tabular-nums">
                        Thời lượng: {formatDurationHuman(item.durationSeconds)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {renderSubmissionScore(item)}
                  </TableCell>
                  <TableCell>
                    {item.suspicious ? (
                      <SuspiciousBadge />
                    ) : needsAnyGrading ? (
                      needsSpeakingGrading && !needsWritingGrading ? (
                        <Badge variant="warning" className="gap-1 font-normal">
                          <IconClock size={14} aria-hidden />
                          Chờ chấm Speaking
                        </Badge>
                      ) : (
                        <WritingPendingBadge />
                      )
                    ) : (
                      <span className="text-xs text-muted-foreground">Bình thường</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                        <Link href={`/teacher/submissions/${item.attemptId}`}>
                          Xem bài
                        </Link>
                      </Button>
                      {needsWritingGrading && (
                        <Button
                          size="sm"
                          className="h-8 text-xs font-semibold"
                          asChild
                        >
                          <Link href={`/teacher/grading/${item.attemptId}`}>
                            <IconAward data-icon="inline-start" aria-hidden />
                            <span>Chấm ngay</span>
                          </Link>
                        </Button>
                      )}
                      {needsSpeakingGrading && (
                        <Button
                          size="sm"
                          variant={needsWritingGrading ? "secondary" : "default"}
                          className="h-8 text-xs font-semibold"
                          asChild
                        >
                          <Link href={`/teacher/grading/speaking/${item.attemptId}`}>
                            <IconAward data-icon="inline-start" aria-hidden />
                            <span>Chấm Speaking</span>
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Trang <span className="font-mono font-semibold text-foreground tabular-nums">{page}</span>/
            <span className="font-mono tabular-nums">{totalPages}</span> ·{" "}
            <span className="font-mono tabular-nums">{totalCount}</span> bài nộp
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
