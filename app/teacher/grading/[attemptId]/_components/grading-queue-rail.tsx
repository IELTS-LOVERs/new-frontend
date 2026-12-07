"use client"

import Link from "next/link"
import { IconAlertTriangle, IconInbox, IconSearch } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import type { ClassSummary, ExamListItem, PendingWritingSubmission } from "@/lib/api/types"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface QueueRailFilters {
  search: string
  classId: string
  examId: string
  suspiciousOnly: boolean
}

export interface GradingQueueRailProps {
  attemptId: string
  items: PendingWritingSubmission[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  remainingCount: number
  filters: QueueRailFilters
  onFiltersChange: (next: QueueRailFilters) => void
  onResetFilters: () => void
  classes: ClassSummary[]
  exams: ExamListItem[]
  onSelectAttempt?: () => void
  inSheet?: boolean
  className?: string
}

export function GradingQueueRail({
  attemptId,
  items,
  isLoading,
  isError,
  error,
  onRetry,
  remainingCount,
  filters,
  onFiltersChange,
  onResetFilters,
  classes,
  exams,
  onSelectAttempt,
  inSheet = false,
  className,
}: GradingQueueRailProps) {
  const hasFilters = Boolean(
    filters.search.trim() ||
      filters.classId !== "all" ||
      filters.examId !== "all" ||
      filters.suspiciousOnly
  )

  return (
    <aside
      aria-label="Hàng đợi chấm Writing"
      className={cn(
        "flex w-full shrink-0 flex-col overflow-hidden border-b border-border bg-bg-sidebar/60 lg:h-full lg:w-[260px] lg:border-r lg:border-b-0",
        className
      )}
    >
      <div className="flex flex-col gap-2.5 border-b border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-xs font-semibold tracking-wide text-foreground uppercase">
            Hàng đợi chờ chấm
          </h2>
          <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
            Còn {remainingCount}
          </Badge>
        </div>

        <FieldGroup className="gap-2">
          <Field className="gap-1">
            <FieldLabel htmlFor="queue-search" className="sr-only">
              Tìm trong hàng đợi
            </FieldLabel>
            <InputGroup className="h-8 bg-surface">
              <InputGroupAddon align="inline-start">
                <IconSearch className="size-3.5 text-muted-foreground" aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                id="queue-search"
                value={filters.search}
                onChange={(e) =>
                  onFiltersChange({ ...filters, search: e.target.value })
                }
                placeholder="Tìm học sinh, đề..."
                className="text-xs"
              />
            </InputGroup>
          </Field>

          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            <Field className="gap-1">
              <FieldLabel htmlFor="queue-class" className="sr-only">
                Lọc theo lớp
              </FieldLabel>
              <Select
                value={filters.classId}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, classId: value })
                }
              >
                <SelectTrigger id="queue-class" size="sm" aria-label="Lọc theo lớp" className="w-full bg-surface text-xs">
                  <SelectValue placeholder="Tất cả lớp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Tất cả lớp</SelectItem>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="gap-1">
              <FieldLabel htmlFor="queue-exam" className="sr-only">
                Lọc theo đề thi
              </FieldLabel>
              <Select
                value={filters.examId}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, examId: value })
                }
              >
                <SelectTrigger id="queue-exam" size="sm" aria-label="Lọc theo đề thi" className="w-full bg-surface text-xs">
                  <SelectValue placeholder="Tất cả đề" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Tất cả đề</SelectItem>
                    {exams.map((exam) => (
                      <SelectItem key={exam.id} value={exam.id}>
                        {exam.title}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field orientation="horizontal" className="gap-2 pt-0.5">
            <Checkbox
              id="queue-suspicious"
              checked={filters.suspiciousOnly}
              onCheckedChange={(checked) =>
                onFiltersChange({ ...filters, suspiciousOnly: checked === true })
              }
            />
            <FieldLabel
              htmlFor="queue-suspicious"
              className="cursor-pointer text-xs font-normal text-muted-foreground"
            >
              Chỉ bài cần kiểm tra
            </FieldLabel>
          </Field>
        </FieldGroup>
      </div>

      <ScrollArea className={cn("min-h-0 flex-1", !inSheet && "max-h-60 lg:max-h-none")}>
        <div className="flex flex-col gap-1.5 p-2.5">
          {isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-md" />
              ))}
            </div>
          ) : isError ? (
            <QueryError error={error} onRetry={onRetry} />
          ) : items.length === 0 ? (
            <Empty className="border border-border bg-surface p-4">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconInbox aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="text-sm">
                  {hasFilters ? "Không có bài phù hợp" : "Hết bài chờ chấm"}
                </EmptyTitle>
                <EmptyDescription className="text-xs">
                  {hasFilters
                    ? "Thử xóa bộ lọc để xem các bài khác."
                    : "Tất cả bài Writing trong hàng đợi đã được xử lý."}
                </EmptyDescription>
              </EmptyHeader>
              {hasFilters && (
                <EmptyContent>
                  <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                    Xóa bộ lọc
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            items.map((item) => {
              const isCurrent = item.attemptId === attemptId
              return (
                <Link
                  key={item.attemptId}
                  href={`/teacher/grading/${item.attemptId}`}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={onSelectAttempt}
                  className={cn(
                    "flex flex-col gap-1 rounded-md border p-2.5 text-left transition-colors",
                    isCurrent
                      ? "border-primary/50 bg-primary-soft text-foreground"
                      : "border-border bg-surface text-foreground hover:bg-surface-hover"
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold">
                      {item.studentName}
                    </span>
                    {item.hasSuspiciousActivity && (
                      <IconAlertTriangle
                        className="size-3.5 shrink-0 text-[var(--warning)]"
                        aria-label="Cần kiểm tra"
                      />
                    )}
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.examTitle}
                  </p>
                  {item.activeClaim && (
                    <Badge variant="warning" className="w-fit px-1.5 py-0 text-[10px] font-normal">
                      Đang chấm: {item.activeClaim.teacherName}
                    </Badge>
                  )}
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {formatDate(item.submittedAt)}
                  </span>
                </Link>
              )
            })
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}
