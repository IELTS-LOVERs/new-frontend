"use client"

import * as React from "react"
import Link from "next/link"
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs"
import { PageHeader } from "@/components/shared/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { SuspiciousBadge, WritingPendingBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconAward,
  IconCircleCheck,
  IconClock,
  IconInbox,
  IconSearch,
  IconShield,
  IconX,
} from "@tabler/icons-react"
import { usePendingGradingQuery } from "@/hooks/use-grading"
import { useSubmissionsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { formatBand, formatDate, formatDurationHuman } from "@/lib/format"
import type { ExamKind, SkillType, TeacherSubmissionItem } from "@/lib/api/types"

const TABS = ["all", "pending", "suspicious", "recent"] as const
type TabValue = (typeof TABS)[number]

const PAGE_SIZE = 20

function renderSubmissionScore(item: TeacherSubmissionItem) {
  if (item.scoringMode !== "raw" && item.overallBand != null) {
    return (
      <span className="font-mono text-xs font-semibold text-primary">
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
        <span className="font-mono text-xs font-semibold text-[var(--success)]">
          {score}/{total} đúng
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">{pct}%</span>
      </div>
    )
  }

  if (item.skills.includes("writing")) {
    if (item.writingBand != null) {
      return (
        <span className="font-mono text-xs font-semibold text-primary">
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

  return <span className="font-mono text-xs text-muted-foreground">—</span>
}

function SubmissionsTable({
  items,
  page,
  totalPages,
  totalCount,
  onPageChange,
}: {
  items: TeacherSubmissionItem[]
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (nextPage: number) => void
}) {
  return (
    <>
      <Card className="border-border">
        <CardContent className="p-0">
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
                      <div className="space-y-1">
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
                      <div className="flex items-center gap-1">
                        <IconClock size={12} />
                        <span>{formatDate(item.submittedAt)}</span>
                      </div>
                      {item.durationSeconds !== null && (
                        <div className="font-mono text-[10px]">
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
                      ) : needsWritingGrading ? (
                        <WritingPendingBadge />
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
                            className="h-8 gap-1 text-xs font-semibold"
                            asChild
                          >
                            <Link href={`/teacher/grading/${item.attemptId}`}>
                              <IconAward size={13} />
                              Chấm Writing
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
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Trang <span className="font-mono font-semibold text-foreground">{page}</span>/
            <span className="font-mono">{totalPages}</span> · {totalCount} bài nộp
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
    </>
  )
}

export default function TeacherSubmissionsPage() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringLiteral(TABS).withDefault("all")
  )
  const effectiveTab = tab === "recent" ? "all" : tab

  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""))
  const [classId, setClassId] = useQueryState("classId", parseAsString.withDefault("all"))
  const [examKind, setExamKind] = useQueryState("examKind", parseAsString.withDefault("all"))
  const [skill, setSkill] = useQueryState("skill", parseAsString.withDefault("all"))
  const [examId, setExamId] = useQueryState("examId", parseAsString.withDefault(""))
  const [studentId, setStudentId] = useQueryState("studentId", parseAsString.withDefault(""))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const safePage = Math.max(1, page)

  const [searchInput, setSearchInput] = React.useState(search)
  const [prevSearch, setPrevSearch] = React.useState(search)

  if (prevSearch !== search) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  React.useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim()
      const normalizedSearch = search.trim()
      if (trimmed !== search) {
        void setSearch(trimmed || null)
        if (trimmed !== normalizedSearch) {
          void setPage(null)
        }
      }
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput, search, setSearch, setPage])

  const classesQuery = useClassesQuery()
  const pendingQuery = usePendingGradingQuery()
  const sharedFilters = {
    search: search || undefined,
    classId: classId !== "all" ? classId : undefined,
    examKind: examKind !== "all" ? (examKind as ExamKind) : undefined,
    skill: skill !== "all" ? (skill as SkillType) : undefined,
    examId: examId || undefined,
    studentId: studentId || undefined,
  }
  const submissionsQuery = useSubmissionsQuery({
    ...sharedFilters,
    page: effectiveTab === "all" ? safePage : 1,
    limit: effectiveTab === "all" ? PAGE_SIZE : 1,
  })
  const suspiciousQuery = useSubmissionsQuery({
    ...sharedFilters,
    page: effectiveTab === "suspicious" ? safePage : 1,
    limit: effectiveTab === "suspicious" ? PAGE_SIZE : 1,
    suspicious: "true",
  })

  const classes = classesQuery.data ?? []
  const pending = React.useMemo(
    () => pendingQuery.data?.items ?? [],
    [pendingQuery.data?.items]
  )
  const pendingCount = pendingQuery.data?.totalPending ?? pending.length
  const suspicious = suspiciousQuery.data?.items ?? []
  const totalSuspicious = suspiciousQuery.data?.total ?? 0
  const suspiciousTotalPages = suspiciousQuery.data?.totalPages ?? 1
  const submissions = submissionsQuery.data?.items ?? []
  const totalSubmissions = submissionsQuery.data?.total ?? 0
  const totalPages = submissionsQuery.data?.totalPages ?? 1

  const pendingSearchTerm = searchInput.trim().toLowerCase()
  const filteredPending = React.useMemo(() => {
    if (!pendingSearchTerm) return pending
    return pending.filter(
      (item) =>
        item.studentName.toLowerCase().includes(pendingSearchTerm) ||
        item.studentEmail.toLowerCase().includes(pendingSearchTerm) ||
        item.examTitle.toLowerCase().includes(pendingSearchTerm)
    )
  }, [pending, pendingSearchTerm])

  const firstPending = pending[0]
  const hasScopeFilters = Boolean(
    classId !== "all" || examKind !== "all" || skill !== "all" || examId || studentId
  )
  const hasFilters = Boolean(search || searchInput.trim() || hasScopeFilters)

  const handleResetFilters = () => {
    setSearchInput("")
    void setSearch(null)
    void setClassId(null)
    void setExamKind(null)
    void setSkill(null)
    void setExamId(null)
    void setStudentId(null)
    void setPage(null)
  }

  const handlePageChange = (nextPage: number) => {
    void setPage(nextPage <= 1 ? null : nextPage)
  }

  const activeExamLabel = examId
    ? (submissions.find((s) => s.examId === examId)?.examTitle ??
      suspicious.find((s) => s.examId === examId)?.examTitle ??
      "Đang lọc theo đề thi")
    : null
  const activeStudentLabel = studentId
    ? (submissions.find((s) => s.studentId === studentId)?.studentName ??
      suspicious.find((s) => s.studentId === studentId)?.studentName ??
      "Đang lọc theo học sinh")
    : null

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài nộp & Chấm điểm" },
        ]}
        title="Quản lý Bài nộp & Chấm điểm"
        description="Theo dõi toàn bộ bài làm của học sinh (Đề thi thử & Luyện tập), bài chờ chấm Writing và các phiên cần kiểm tra."
        actions={
          pendingCount > 0 && firstPending ? (
            <Button variant="default" size="sm" asChild className="gap-2 font-semibold">
              <Link href={`/teacher/grading/${firstPending.attemptId}`}>
                <IconAward size={16} />
                <span>Bắt đầu chấm bài ({pendingCount})</span>
              </Link>
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="gap-2 font-semibold"
              disabled
              title="Không còn bài chờ chấm"
            >
              <IconAward size={16} />
              <span>Bắt đầu chấm bài (0)</span>
            </Button>
          )
        }
      />

      <Tabs
        value={effectiveTab}
        onValueChange={(v) => {
          void setTab(v === "all" ? null : (v as TabValue))
          void setPage(null)
        }}
        className="w-full space-y-4"
      >
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="all" className="gap-2 text-xs">
            <span>Tất cả bài nộp</span>
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] h-4">
              {totalSubmissions}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2 text-xs">
            <span>Chờ chấm Writing</span>
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] h-4">
              {pendingCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="suspicious" className="gap-2 text-xs">
            <span>Cần kiểm tra</span>
            <Badge variant="destructive" className="px-1.5 py-0 text-[10px] h-4">
              {totalSuspicious}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <Card className="border-border">
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:max-w-xs">
                <IconSearch
                  size={15}
                  className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm học sinh, email hoặc tên đề..."
                  className="h-9 pl-9 text-sm"
                />
              </div>

              {(effectiveTab === "all" || effectiveTab === "suspicious") && (
                <>
                  <Select
                    value={classId}
                    onValueChange={(v) => {
                      void setClassId(v === "all" ? null : v)
                      void setPage(null)
                    }}
                  >
                    <SelectTrigger size="sm" className="w-full sm:w-44">
                      <SelectValue placeholder="Lớp học" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Mọi lớp học</SelectItem>
                      {classes.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={examKind}
                    onValueChange={(v) => {
                      void setExamKind(v === "all" ? null : v)
                      void setPage(null)
                    }}
                  >
                    <SelectTrigger size="sm" className="w-full sm:w-40">
                      <SelectValue placeholder="Loại bài" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả loại bài</SelectItem>
                      <SelectItem value="practice">Luyện tập</SelectItem>
                      <SelectItem value="mock">Đề thi thử</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={skill}
                    onValueChange={(v) => {
                      void setSkill(v === "all" ? null : v)
                      void setPage(null)
                    }}
                  >
                    <SelectTrigger size="sm" className="w-full sm:w-36">
                      <SelectValue placeholder="Kỹ năng" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Mọi kỹ năng</SelectItem>
                      <SelectItem value="reading">Reading</SelectItem>
                      <SelectItem value="listening">Listening</SelectItem>
                      <SelectItem value="writing">Writing</SelectItem>
                    </SelectContent>
                  </Select>
                </>
              )}

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={handleResetFilters}
                >
                  Xoá bộ lọc
                </Button>
              )}
            </div>

            {(activeExamLabel || activeStudentLabel) && (
              <div className="flex flex-wrap items-center gap-2">
                {activeExamLabel && (
                  <Badge variant="outline" className="gap-1.5 text-xs font-normal">
                    <span>Đề thi: {activeExamLabel}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void setExamId(null)
                        void setPage(null)
                      }}
                      className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                      aria-label="Xóa lọc theo đề thi"
                    >
                      <IconX size={12} />
                    </button>
                  </Badge>
                )}
                {activeStudentLabel && (
                  <Badge variant="outline" className="gap-1.5 text-xs font-normal">
                    <span>Học sinh: {activeStudentLabel}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void setStudentId(null)
                        void setPage(null)
                      }}
                      className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                      aria-label="Xóa lọc theo học sinh"
                    >
                      <IconX size={12} />
                    </button>
                  </Badge>
                )}
              </div>
            )}

            {effectiveTab === "pending" && hasScopeFilters && (
              <p className="text-xs text-muted-foreground">
                Hàng đợi chờ chấm Writing đang hiển thị toàn bộ bài chưa chấm và hỗ trợ tìm theo tên học sinh, email hoặc tên đề.
              </p>
            )}
          </CardContent>
        </Card>

        <TabsContent value="all" className="space-y-4">
          {submissionsQuery.isLoading ? (
            <TableSkeleton />
          ) : submissionsQuery.isError ? (
            <QueryError
              error={submissionsQuery.error}
              onRetry={() => submissionsQuery.refetch()}
            />
          ) : submissions.length === 0 ? (
            <EmptyState
              icon={IconInbox}
              title={hasFilters ? "Không tìm thấy bài nộp phù hợp" : "Chưa có bài nộp nào"}
              description={
                hasFilters
                  ? "Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
                  : "Các bài học sinh đã nộp sẽ hiển thị đầy đủ tại đây."
              }
            />
          ) : (
            <SubmissionsTable
              items={submissions}
              page={safePage}
              totalPages={totalPages}
              totalCount={totalSubmissions}
              onPageChange={handlePageChange}
            />
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {pendingQuery.isLoading ? (
            <TableSkeleton />
          ) : pendingQuery.isError ? (
            <QueryError error={pendingQuery.error} onRetry={() => pendingQuery.refetch()} />
          ) : filteredPending.length === 0 ? (
            <EmptyState
              icon={IconCircleCheck}
              title={pendingSearchTerm ? "Không tìm thấy bài chờ chấm phù hợp" : "Không có bài nào chờ chấm"}
              description={
                pendingSearchTerm
                  ? "Thử thay đổi từ khoá tìm kiếm."
                  : "Tất cả bài Writing đã nộp đều đã được chấm xong."
              }
            />
          ) : (
            <Card className="border-border">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Học sinh</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Đề thi</TableHead>
                      <TableHead>Thời gian nộp</TableHead>
                      <TableHead>Ghi chú</TableHead>
                      <TableHead className="text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPending.map((item) => (
                      <TableRow key={item.attemptId}>
                        <TableCell className="font-semibold text-foreground">
                          {item.studentName}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {item.studentEmail}
                        </TableCell>
                        <TableCell className="text-xs text-foreground font-medium">
                          {item.examTitle}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(item.submittedAt)}
                        </TableCell>
                        <TableCell>
                          {item.hasSuspiciousActivity ? (
                            <SuspiciousBadge label="Có sự kiện bất thường" />
                          ) : (
                            <span className="text-xs text-muted-foreground">Bình thường</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                              <Link href={`/teacher/submissions/${item.attemptId}`}>Xem bài</Link>
                            </Button>
                            <Button size="sm" className="h-8 text-xs font-semibold gap-1.5" asChild>
                              <Link href={`/teacher/grading/${item.attemptId}`}>
                                <IconAward size={14} />
                                <span>Chấm Writing</span>
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="suspicious" className="space-y-4">
          {suspiciousQuery.isLoading ? (
            <TableSkeleton />
          ) : suspiciousQuery.isError ? (
            <QueryError error={suspiciousQuery.error} onRetry={() => suspiciousQuery.refetch()} />
          ) : suspicious.length === 0 ? (
            <EmptyState
              icon={IconShield}
              title={hasFilters ? "Không tìm thấy bài nộp phù hợp" : "Không có bài nào cần kiểm tra"}
              description={
                hasFilters
                  ? "Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
                  : "Chưa ghi nhận bài làm nào có hành vi bất thường."
              }
            />
          ) : (
            <SubmissionsTable
              items={suspicious}
              page={safePage}
              totalPages={suspiciousTotalPages}
              totalCount={totalSuspicious}
              onPageChange={handlePageChange}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
