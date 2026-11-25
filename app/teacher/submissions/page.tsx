"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsStringLiteral, useQueryState } from "nuqs"
import { PageHeader } from "@/components/shared/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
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
  IconAlertTriangle,
  IconAward,
  IconCircleCheck,
  IconClock,
  IconCopy,
  IconInbox,
  IconMaximize,
  IconSearch,
  IconShield,
} from "@tabler/icons-react"
import { usePendingGradingQuery } from "@/hooks/use-grading"
import { useSuspiciousAttemptsQuery } from "@/hooks/use-admin"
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
        <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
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
      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
        {item.writingGraded ? "Đã chấm" : "Chờ chấm"}
      </span>
    )
  }

  return <span className="font-mono text-xs text-muted-foreground">—</span>
}

export default function TeacherSubmissionsPage() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringLiteral(TABS).withDefault("all")
  )
  const effectiveTab = tab === "recent" ? "all" : tab

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [classId, setClassId] = React.useState<string>("all")
  const [examKind, setExamKind] = React.useState<string>("all")
  const [skill, setSkill] = React.useState<string>("all")
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const classesQuery = useClassesQuery()
  const pendingQuery = usePendingGradingQuery()
  const suspiciousQuery = useSuspiciousAttemptsQuery(50)
  const submissionsQuery = useSubmissionsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    classId: classId !== "all" ? classId : undefined,
    examKind: examKind !== "all" ? (examKind as ExamKind) : undefined,
    skill: skill !== "all" ? (skill as SkillType) : undefined,
  })

  type SuspiciousRow = {
    attemptId: string
    studentName: string
    studentEmail?: string | null
    examTitle: string
    submittedAt: string
    totalEvents: number
    eventsByType: Record<string, number>
  }

  const classes = classesQuery.data ?? []
  const pending = pendingQuery.data?.items ?? []
  const pendingCount = pendingQuery.data?.totalPending ?? pending.length
  const suspicious: SuspiciousRow[] = suspiciousQuery.data ?? []
  const submissions = submissionsQuery.data?.items ?? []
  const totalSubmissions = submissionsQuery.data?.total ?? 0
  const totalPages = submissionsQuery.data?.totalPages ?? 1

  const firstPending = pending[0]
  const hasFilters = Boolean(
    debouncedSearch || classId !== "all" || examKind !== "all" || skill !== "all"
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài nộp & Chấm điểm" },
        ]}
        title="Quản lý Bài nộp & Chấm điểm"
        description="Theo dõi toàn bộ bài làm của học sinh (Mock test & Luyện tập), bài chờ chấm Writing và các phiên cần kiểm tra."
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

      <Tabs value={effectiveTab} onValueChange={(v) => setTab(v as TabValue)} className="w-full space-y-4">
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
              {suspicious.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <Card className="border-border shadow-xs">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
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

              <Select
                value={classId}
                onValueChange={(v) => {
                  setClassId(v)
                  setPage(1)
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
                  setExamKind(v)
                  setPage(1)
                }}
              >
                <SelectTrigger size="sm" className="w-full sm:w-40">
                  <SelectValue placeholder="Loại bài" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả loại bài</SelectItem>
                  <SelectItem value="practice">Luyện tập</SelectItem>
                  <SelectItem value="mock">Mock test</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={skill}
                onValueChange={(v) => {
                  setSkill(v)
                  setPage(1)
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

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    setSearchInput("")
                    setDebouncedSearch("")
                    setClassId("all")
                    setExamKind("all")
                    setSkill("all")
                    setPage(1)
                  }}
                >
                  Xoá bộ lọc
                </Button>
              )}
            </CardContent>
          </Card>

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
            <>
              <Card className="border-border shadow-xs">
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
                      {submissions.map((item) => {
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
                                    {item.examKind === "practice" ? "Luyện tập" : "Mock test"}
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
                                <Badge variant="destructive" className="gap-1 text-[11px] font-normal">
                                  <IconAlertTriangle size={12} />
                                  <span>Cần kiểm tra</span>
                                </Badge>
                              ) : needsWritingGrading ? (
                                <Badge variant="secondary" className="text-[11px] font-normal">
                                  Chờ chấm Writing
                                </Badge>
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
                                      Chấm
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
                    <span className="font-mono">{totalPages}</span> · {totalSubmissions} bài nộp
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Trang trước
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Trang sau
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {pendingQuery.isLoading ? (
            <TableSkeleton />
          ) : pendingQuery.isError ? (
            <QueryError error={pendingQuery.error} onRetry={() => pendingQuery.refetch()} />
          ) : pending.length === 0 ? (
            <EmptyState
              icon={IconCircleCheck}
              title="Không có bài nào chờ chấm"
              description="Tất cả bài Writing đã nộp đều đã được chấm xong."
            />
          ) : (
            <Card className="border-border shadow-xs">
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
                    {pending.map((item) => (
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
                            <Badge variant="destructive" className="gap-1 text-[11px] font-normal">
                              <IconAlertTriangle size={12} />
                              <span>Có sự kiện bất thường</span>
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Bình thường</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
                              <Link href={`/teacher/submissions/${item.attemptId}`}>Xem bài</Link>
                            </Button>
                            <Button size="sm" className="h-8 text-xs font-semibold gap-1.5" asChild>
                              <Link href={`/teacher/grading/${item.attemptId}`}>
                                <IconAward size={14} />
                                <span>Chấm bài</span>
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
              title="Không có bài nào cần kiểm tra"
              description="Chưa ghi nhận bài làm nào có hành vi bất thường."
            />
          ) : (
            <Card className="border-border shadow-xs">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Học sinh</TableHead>
                      <TableHead>Đề thi</TableHead>
                      <TableHead>Thời gian nộp</TableHead>
                      <TableHead>Sự kiện ghi nhận</TableHead>
                      <TableHead className="text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suspicious.map((item) => (
                      <TableRow key={item.attemptId}>
                        <TableCell>
                          <div className="font-semibold text-foreground">{item.studentName}</div>
                          {item.studentEmail ? (
                            <div className="font-mono text-[11px] text-muted-foreground">
                              {item.studentEmail}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-foreground">{item.examTitle}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(item.submittedAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="destructive" className="text-[10px] font-normal gap-1">
                              <IconAlertTriangle size={10} />
                              {item.totalEvents} sự kiện
                            </Badge>
                            {(item.eventsByType.TAB_SWITCH ?? 0) + (item.eventsByType.WINDOW_BLUR ?? 0) > 0 && (
                              <Badge variant="destructive" className="text-[10px] font-normal">
                                {(item.eventsByType.TAB_SWITCH ?? 0) + (item.eventsByType.WINDOW_BLUR ?? 0)} lần rời tab
                              </Badge>
                            )}
                            {(item.eventsByType.PASTE ?? 0) > 0 && (
                              <Badge variant="destructive" className="text-[10px] font-normal gap-1">
                                <IconCopy size={10} />
                                {item.eventsByType.PASTE} lần dán
                              </Badge>
                            )}
                            {(item.eventsByType.FULLSCREEN_EXIT ?? 0) > 0 && (
                              <Badge variant="outline" className="text-[10px] font-normal gap-1">
                                <IconMaximize size={10} />
                                {item.eventsByType.FULLSCREEN_EXIT} lần thoát fullscreen
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                            <Link href={`/teacher/submissions/${item.attemptId}`}>Xem bài</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
