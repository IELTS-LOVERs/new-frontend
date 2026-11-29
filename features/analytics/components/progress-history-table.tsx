"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import {
  IconAward,
  IconBook,
  IconChevronLeft,
  IconChevronRight,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { BandBadge } from "@/components/shared/band-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import type { ListMyAttemptsParams } from "@/lib/api/attempts"
import { formatApiError } from "@/lib/api/error-messages"
import type { SkillType, StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand, formatDate, formatDateShort } from "@/lib/format"
import { formatStudentAttemptScore } from "@/lib/score-format"

const PAGE_LIMIT = 10

const STATUS_FILTER_LABELS: Record<string, string> = {
  submitted: "Đã nộp",
  expired: "Hết giờ",
  in_progress: "Đang làm",
}

export interface ProgressHistoryTableProps {
  allowStaffLinks?: boolean
  isStudent: boolean
  fallbackPoints: StudentProgressAnalytics["points"]
}

export function ProgressHistoryTable({
  allowStaffLinks = true,
  isStudent,
  fallbackPoints,
}: ProgressHistoryTableProps) {
  if (isStudent) {
    return <StudentAttemptsHistorySection />
  }
  return <StaffPointsHistorySection points={fallbackPoints} allowStaffLinks={allowStaffLinks} />
}

function StudentAttemptsHistorySection() {
  const sectionRef = React.useRef<HTMLElement | null>(null)
  const [tab] = useQueryState("tab", parseAsString.withDefault(""))
  const [rawPage, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1)
  )
  const [urlStatus, setUrlStatus] = useQueryState(
    "status",
    parseAsString.withDefault("")
  )
  const [urlExamId, setUrlExamId] = useQueryState(
    "examId",
    parseAsString.withDefault("")
  )
  const [examKind, setExamKind] = useQueryState(
    "examKind",
    parseAsString.withDefault("all")
  )
  const [skill, setSkill] = useQueryState(
    "skill",
    parseAsString.withDefault("all")
  )
  const [searchQuery, setSearchQuery] = useQueryState(
    "historySearch",
    parseAsString.withDefault("")
  )
  const [searchDraft, setSearchDraft] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (tab === "history" && sectionRef.current) {
      sectionRef.current.scrollIntoView?.({ behavior: "smooth", block: "start" })
    }
  }, [tab])

  const page = Math.max(1, rawPage)
  const resolvedStatus =
    urlStatus === "submitted" ||
    urlStatus === "expired" ||
    urlStatus === "in_progress" ||
    urlStatus === "submitted,expired"
      ? urlStatus
      : "submitted,expired"

  const queryParams: ListMyAttemptsParams = {
    status: resolvedStatus,
    page,
    limit: PAGE_LIMIT,
  }
  if (urlExamId.trim()) queryParams.examId = urlExamId.trim()
  if (examKind === "mock" || examKind === "practice") {
    queryParams.examKind = examKind
  }
  if (skill === "listening" || skill === "reading" || skill === "writing") {
    queryParams.skill = skill as SkillType
  }
  if (searchQuery.trim()) {
    queryParams.search = searchQuery.trim()
  }

  const attemptsQuery = useMyAttemptsQuery(queryParams)
  const items = attemptsQuery.data?.items ?? []
  const pagination = attemptsQuery.data?.pagination ?? {
    total: 0,
    page,
    limit: PAGE_LIMIT,
    totalPages: 1,
  }
  const searchInput = searchDraft ?? searchQuery

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void setSearchQuery((searchDraft ?? searchQuery).trim() || null)
    setSearchDraft(null)
    void setPage(1)
  }

  const hasStatusFilter =
    urlStatus === "submitted" ||
    urlStatus === "expired" ||
    urlStatus === "in_progress"
  const hasExamIdFilter = Boolean(urlExamId.trim())

  const hasActiveFilters =
    examKind !== "all" ||
    skill !== "all" ||
    Boolean(searchQuery.trim()) ||
    hasStatusFilter ||
    hasExamIdFilter

  const resetFilters = () => {
    setSearchDraft(null)
    void setExamKind(null)
    void setSkill(null)
    void setSearchQuery(null)
    void setUrlStatus(null)
    void setUrlExamId(null)
    void setPage(1)
  }

  return (
    <section
      id="history"
      ref={sectionRef}
      tabIndex={-1}
      data-slot="progress-history-section"
      className="flex flex-col gap-4 scroll-mt-16"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
            Lịch sử bài làm &amp; Bảng điểm
          </h2>
          <p className="text-xs text-muted-foreground">
            Chi tiết từng bài thi thử và bài tự luyện đã hoàn thành.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={examKind}
            onValueChange={(val) => {
              void setExamKind(val === "all" ? null : val)
              void setPage(1)
            }}
          >
            <SelectTrigger size="sm" className="w-[130px] text-xs">
              <SelectValue placeholder="Loại đề" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all" className="text-xs">
                  Tất cả loại đề
                </SelectItem>
                <SelectItem value="mock" className="text-xs">
                  Đề thi thử
                </SelectItem>
                <SelectItem value="practice" className="text-xs">
                  Tự luyện
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={skill}
            onValueChange={(val) => {
              void setSkill(val === "all" ? null : val)
              void setPage(1)
            }}
          >
            <SelectTrigger size="sm" className="w-[140px] text-xs">
              <SelectValue placeholder="Kỹ năng" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all" className="text-xs">
                  Tất cả kỹ năng
                </SelectItem>
                <SelectItem value="listening" className="text-xs">
                  Listening
                </SelectItem>
                <SelectItem value="reading" className="text-xs">
                  Reading
                </SelectItem>
                <SelectItem value="writing" className="text-xs">
                  Writing
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <InputGroup className="h-8 w-48 rounded-md">
              <InputGroupAddon align="inline-start">
                <IconSearch aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                type="text"
                value={searchInput}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Tìm tên đề..."
                aria-label="Tìm lịch sử bài làm"
                className="text-xs"
              />
              {searchInput && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    aria-label="Xóa tìm kiếm"
                    onClick={() => {
                      setSearchDraft(null)
                      void setSearchQuery(null)
                      void setPage(1)
                    }}
                  >
                    <IconX aria-hidden />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </form>
        </div>
      </div>

      {(hasStatusFilter || hasExamIdFilter) && (
        <div
          data-slot="active-url-filters"
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="text-muted-foreground">Đang lọc:</span>
          {hasStatusFilter && (
            <Badge variant="outline" className="gap-1 pr-1">
              <span>
                Trạng thái: {STATUS_FILTER_LABELS[urlStatus] ?? urlStatus}
              </span>
              <button
                type="button"
                aria-label="Xóa lọc trạng thái"
                onClick={() => {
                  void setUrlStatus(null)
                  void setPage(1)
                }}
                className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-bg-subtle hover:text-foreground"
              >
                <IconX className="size-3" aria-hidden />
              </button>
            </Badge>
          )}
          {hasExamIdFilter && (
            <Badge variant="outline" className="gap-1 pr-1">
              <span>Đề thi: {urlExamId.trim()}</span>
              <button
                type="button"
                aria-label="Xóa lọc đề thi"
                onClick={() => {
                  void setUrlExamId(null)
                  void setPage(1)
                }}
                className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-bg-subtle hover:text-foreground"
              >
                <IconX className="size-3" aria-hidden />
              </button>
            </Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="h-6 px-2 text-xs text-primary"
          >
            Xóa tất cả
          </Button>
        </div>
      )}

      {attemptsQuery.isLoading ? (
        <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-surface p-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-md" />
          ))}
        </div>
      ) : attemptsQuery.error ? (
        <EmptyState
          icon={IconAward}
          title="Không tải được kết quả"
          description={formatApiError(
            attemptsQuery.error,
            "Không tải được danh sách kết quả."
          )}
          action={
            <Button
              variant="default"
              size="sm"
              onClick={() => void attemptsQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={IconBook}
          title={
            hasActiveFilters
              ? "Không tìm thấy bài làm phù hợp"
              : "Chưa có bài thi nào đã nộp"
          }
          description={
            hasActiveFilters
              ? "Thử thay đổi bộ lọc loại đề, kỹ năng hoặc từ khóa tìm kiếm."
              : "Hoàn thành bài thi đầu tiên để xem điểm số và nhận xét chi tiết tại đây."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Đặt lại bộ lọc
              </Button>
            ) : (
              <Button variant="default" size="sm" asChild>
                <Link href="/student/exams">Xem danh sách đề thi</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên đề thi</TableHead>
                <TableHead className="hidden w-24 text-right md:table-cell">Listening</TableHead>
                <TableHead className="hidden w-24 text-right md:table-cell">Reading</TableHead>
                <TableHead className="hidden w-24 text-right md:table-cell">Writing</TableHead>
                <TableHead className="px-2 text-right sm:w-28 sm:px-3">Tổng điểm</TableHead>
                <TableHead className="hidden w-36 sm:table-cell">
                  Thời gian nộp
                </TableHead>
                <TableHead className="hidden w-36 md:table-cell">Trạng thái</TableHead>
                <TableHead className="px-2 text-right sm:w-24 sm:px-3">Chi tiết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((att) => {
                const summary = formatStudentAttemptScore(att)
                const showBandSkills = att.showScore !== false && !summary.isRawAttempt

                return (
                  <TableRow key={att.id}>
                    <TableCell className="min-w-0 whitespace-normal font-medium text-foreground">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <Link
                          href={`/student/results/${att.id}`}
                          className="line-clamp-2 transition-colors hover:text-primary sm:line-clamp-none"
                        >
                          {att.exam?.title ?? "Bài thi"}
                        </Link>
                        {summary.isPracticeAttempt && (
                          <Badge variant="default" className="text-[11px]">
                            Luyện tập
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-normal text-muted-foreground tabular-nums sm:hidden">
                        {formatDateShort(att.submittedAt)}
                      </p>
                    </TableCell>
                    <TableCell className="hidden text-right text-xs font-medium tabular-nums md:table-cell">
                      {showBandSkills ? formatBand(att.scores?.listeningBand) : "—"}
                    </TableCell>
                    <TableCell className="hidden text-right text-xs font-medium tabular-nums md:table-cell">
                      {showBandSkills ? formatBand(att.scores?.readingBand) : "—"}
                    </TableCell>
                    <TableCell className="hidden text-right text-xs font-medium tabular-nums md:table-cell">
                      {showBandSkills ? formatBand(att.scores?.writingBand) : "—"}
                    </TableCell>
                    <TableCell className="px-2 whitespace-normal text-right text-xs font-semibold tracking-[-0.03em] text-primary tabular-nums sm:px-3">
                      {att.showScore === false ? <Badge variant="warning" className="h-auto whitespace-normal">Chưa công bố điểm</Badge> : summary.isWritingOnlyRaw && summary.isWritingPending ? "Chờ chấm Writing" : summary.overallText}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground tabular-nums sm:table-cell">
                      {formatDate(att.submittedAt)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <StatusBadge
                        status={summary.statusBadge.status}
                        label={summary.statusBadge.label}
                      />
                    </TableCell>
                    <TableCell className="px-2 text-right sm:px-3">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/student/results/${att.id}`}>Xem bài</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-border bg-bg-subtle/40 px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Trang{" "}
                <strong className="text-foreground">{pagination.page}</strong> /{" "}
                {pagination.totalPages} · Tổng{" "}
                <strong className="text-foreground">{pagination.total}</strong> bài
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => void setPage(page - 1)}
                >
                  <IconChevronLeft data-icon="inline-start" aria-hidden />
                  Trang trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => void setPage(page + 1)}
                >
                  Trang sau
                  <IconChevronRight data-icon="inline-end" aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function StaffPointsHistorySection({
  points,
  allowStaffLinks,
}: {
  points: StudentProgressAnalytics["points"]
  allowStaffLinks: boolean
}) {
  const [examKindFilter, setExamKindFilter] = React.useState<string>("all")
  const [skillFilter, setSkillFilter] = React.useState<string>("all")
  const [search, setSearch] = React.useState<string>("")

  const filteredPoints = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return points
      .slice()
      .reverse()
      .filter((pt) => {
        if (examKindFilter !== "all" && pt.examKind !== examKindFilter) {
          return false
        }
        if (skillFilter !== "all") {
          const hasSkill =
            pt.skills?.includes(skillFilter) ||
            (skillFilter === "listening" && pt.listening != null) ||
            (skillFilter === "reading" && pt.reading != null) ||
            (skillFilter === "writing" && pt.writing != null)
          if (!hasSkill) return false
        }
        if (q && !pt.examTitle.toLowerCase().includes(q)) return false
        return true
      })
  }, [points, examKindFilter, skillFilter, search])

  return (
    <section id="history" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
            Lịch sử bài làm của học viên
          </h2>
          <p className="text-xs text-muted-foreground">
            Điểm chi tiết từng kỹ năng của các bài đã hoàn thành.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={examKindFilter} onValueChange={setExamKindFilter}>
            <SelectTrigger size="sm" className="w-[130px] text-xs">
              <SelectValue placeholder="Loại đề" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all" className="text-xs">
                  Tất cả loại đề
                </SelectItem>
                <SelectItem value="mock" className="text-xs">
                  Đề thi thử
                </SelectItem>
                <SelectItem value="practice" className="text-xs">
                  Tự luyện
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={skillFilter} onValueChange={setSkillFilter}>
            <SelectTrigger size="sm" className="w-[140px] text-xs">
              <SelectValue placeholder="Kỹ năng" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all" className="text-xs">
                  Tất cả kỹ năng
                </SelectItem>
                <SelectItem value="listening" className="text-xs">
                  Listening
                </SelectItem>
                <SelectItem value="reading" className="text-xs">
                  Reading
                </SelectItem>
                <SelectItem value="writing" className="text-xs">
                  Writing
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <InputGroup className="h-8 w-44 rounded-md">
            <InputGroupAddon align="inline-start">
              <IconSearch aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đề..."
              aria-label="Tìm bài làm học viên"
              className="text-xs"
            />
          </InputGroup>
        </div>
      </div>

      {filteredPoints.length === 0 ? (
        <EmptyState
          icon={IconBook}
          title="Chưa có dữ liệu bài làm phù hợp"
          description="Thay đổi bộ lọc để xem các bài nộp khác của học viên."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-28 sm:table-cell">Ngày nộp</TableHead>
                <TableHead>Tên đề thi</TableHead>
                <TableHead className="hidden w-20 text-right md:table-cell">L</TableHead>
                <TableHead className="hidden w-20 text-right md:table-cell">R</TableHead>
                <TableHead className="hidden w-20 text-right md:table-cell">W</TableHead>
                <TableHead className="px-2 text-right sm:w-28 sm:px-3">Tổng điểm</TableHead>
                {allowStaffLinks && <TableHead className="px-2 text-right sm:w-28 sm:px-3">Bài nộp</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPoints.map((attempt) => (
                <TableRow key={attempt.attemptId}>
                  <TableCell className="hidden text-xs text-muted-foreground tabular-nums sm:table-cell">
                    {formatDateShort(attempt.submittedAt)}
                  </TableCell>
                  <TableCell className="min-w-0 whitespace-normal font-medium text-foreground">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="line-clamp-2 sm:line-clamp-none">{attempt.examTitle}</span>
                      {(attempt.partLabels ?? []).map((label) => (
                        <Badge key={label} variant="neutral" className="text-[11px]">
                          {label}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-0.5 text-[11px] font-normal text-muted-foreground tabular-nums sm:hidden">
                      {formatDateShort(attempt.submittedAt)}
                    </p>
                  </TableCell>
                  <TableCell className="hidden text-right text-xs tabular-nums md:table-cell">
                    {formatBand(attempt.listening)}
                  </TableCell>
                  <TableCell className="hidden text-right text-xs tabular-nums md:table-cell">
                    {formatBand(attempt.reading)}
                  </TableCell>
                  <TableCell className="hidden text-right text-xs tabular-nums md:table-cell">
                    {formatBand(attempt.writing)}
                  </TableCell>
                  <TableCell className="px-2 text-right text-xs font-semibold tabular-nums sm:px-3">
                    {attempt.scoringMode === "raw" || attempt.examKind === "practice" ? (
                      attempt.skills?.includes("writing") &&
                      (attempt.totalPoints ?? 0) === 0 ? (
                        <span className="text-[var(--pending)]">
                          {attempt.writing != null
                            ? `Writing ${formatBand(attempt.writing)}`
                            : "Chờ chấm"}
                        </span>
                      ) : (
                        <span className="text-[var(--success)]">
                          {attempt.percentage !== undefined
                            ? `${attempt.percentage}%`
                            : `${attempt.rawScore ?? 0}/${
                                attempt.totalPoints ?? attempt.questionCount ?? 0
                              }`}
                        </span>
                      )
                    ) : (
                      <BandBadge value={attempt.overall} size="sm" />
                    )}
                  </TableCell>
                  {allowStaffLinks && <TableCell className="px-2 text-right sm:px-3">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/teacher/submissions/${attempt.attemptId}`}>
                        Xem bài nộp
                      </Link>
                    </Button>
                  </TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
