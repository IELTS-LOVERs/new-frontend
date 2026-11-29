"use client"

import { IconFilter } from "@tabler/icons-react"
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
import type { AttemptResultDetail } from "@/lib/api/types"
import { computeMistakeMatrix } from "./result-helpers"

export interface ResultMistakeMatrixProps {
  details: readonly AttemptResultDetail[]
  isScoreHidden: boolean
  onFilterWrongOrBlank?: () => void
}

export function ResultMistakeMatrix({
  details,
  isScoreHidden,
  onFilterWrongOrBlank,
}: ResultMistakeMatrixProps) {
  if (isScoreHidden) return null

  const rows = computeMistakeMatrix(details)
  if (rows.length === 0) return null

  const hasAnyMistakes = rows.some((r) => r.errorCount > 0)

  return (
    <section
      data-slot="result-mistake-matrix"
      className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]"
    >
      <header className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-base font-semibold leading-tight text-foreground">
            Ma trận lỗi sai theo dạng câu hỏi
          </h2>
          <p className="text-sm text-muted-foreground">
            Thống kê độ chính xác theo từng dạng bài để ưu tiên ôn tập phần còn yếu.
          </p>
        </div>
        {hasAnyMistakes && onFilterWrongOrBlank && (
          <div className="shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onFilterWrongOrBlank}
            >
              <IconFilter data-icon="inline-start" aria-hidden />
              Chỉ xem câu sai / bỏ trống
            </Button>
          </div>
        )}
      </header>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dạng câu hỏi</TableHead>
            <TableHead className="hidden w-20 text-right sm:table-cell">Tổng</TableHead>
            <TableHead className="w-12 px-2 text-right sm:w-20 sm:px-3">Đúng</TableHead>
            <TableHead className="w-12 px-2 text-right sm:w-20 sm:px-3">Sai</TableHead>
            <TableHead className="hidden w-24 text-right sm:table-cell">Bỏ trống</TableHead>
            <TableHead className="w-16 px-2 text-right sm:w-28 sm:px-3">Tỷ lệ sai</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.groupType}>
              <TableCell className="min-w-0 whitespace-normal font-medium text-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>{row.label}</span>
                  {row.isHighestErrorRate && (
                    <Badge variant="destructive">Sai nhiều nhất</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] font-normal text-muted-foreground tabular-nums sm:hidden">
                  {row.total} câu · Bỏ trống {row.blank}
                </p>
              </TableCell>
              <TableCell className="hidden text-right text-xs tabular-nums sm:table-cell">
                {row.total}
              </TableCell>
              <TableCell className="px-2 text-right text-xs text-[var(--success)] tabular-nums sm:px-3">
                {row.correct}
              </TableCell>
              <TableCell className="px-2 text-right text-xs text-destructive tabular-nums sm:px-3">
                {row.wrong}
              </TableCell>
              <TableCell className="hidden text-right text-xs text-muted-foreground tabular-nums sm:table-cell">
                {row.blank}
              </TableCell>
              <TableCell className="px-2 text-right text-xs font-semibold tabular-nums sm:px-3">
                <span
                  className={
                    row.isHighestErrorRate
                      ? "text-destructive"
                      : row.errorRate === 0
                        ? "text-[var(--success)]"
                        : "text-foreground"
                  }
                >
                  {row.errorRate}%
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
