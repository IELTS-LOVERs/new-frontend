"use client"

import * as React from "react"
import Link from "next/link"
import { IconAward, IconCircleCheck, IconInbox, IconShield } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSubmissionsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { usePendingGradingQuery, usePendingSpeakingQuery } from "@/hooks/use-grading"
import type { ExamKind, ListSubmissionsParams, SkillType } from "@/lib/api/types"
import { PendingQueueTable } from "./_components/pending-queue-table"
import { SubmissionsFilterBar } from "./_components/submissions-filter-bar"
import { SubmissionsTable } from "./_components/submissions-table"
import {
  type RawSubmissionsTabValue,
  useSubmissionsFilters,
} from "./_components/use-submissions-filters"

const PAGE_SIZE = 20

export default function TeacherSubmissionsPage() {
  const {
    effectiveTab,
    setTab,
    search,
    searchInput,
    setSearchInput,
    classId,
    setClassId,
    examKind,
    setExamKind,
    skill,
    setSkill,
    examId,
    clearExamId,
    studentId,
    clearStudentId,
    suspiciousOnly,
    setSuspiciousOnly,
    safePage,
    setPage,
    hasFilters,
    handleResetFilters,
  } = useSubmissionsFilters()

  const classesQuery = useClassesQuery()

  const pendingParams = {
    classId: classId !== "all" ? classId : undefined,
    examId: examId || undefined,
    search: search || undefined,
    suspicious: suspiciousOnly === "true" ? ("true" as const) : undefined,
  }
  const pendingQuery = usePendingGradingQuery(pendingParams)
  const pendingSpeakingQuery = usePendingSpeakingQuery(pendingParams)

  const submissionsParams: ListSubmissionsParams = {
    search: search || undefined,
    classId: classId !== "all" ? classId : undefined,
    examKind: examKind !== "all" ? (examKind as ExamKind) : undefined,
    skill: skill !== "all" ? (skill as SkillType) : undefined,
    examId: examId || undefined,
    studentId: studentId || undefined,
    ...(effectiveTab === "graded" ? { gradingStatus: "graded" as const } : {}),
    ...(effectiveTab === "suspicious" ? { suspicious: "true" as const } : {}),
    page: safePage,
    limit: PAGE_SIZE,
  }
  const isPendingTab =
    effectiveTab === "pending_writing" || effectiveTab === "pending_speaking"
  const submissionsQuery = useSubmissionsQuery(submissionsParams, !isPendingTab)

  const classes = classesQuery.data ?? []
  const pending = React.useMemo(
    () => pendingQuery.data?.items ?? [],
    [pendingQuery.data?.items]
  )
  const pendingCount = pendingQuery.data?.totalPending ?? pending.length
  const pendingSpeaking = React.useMemo(
    () => pendingSpeakingQuery.data?.items ?? [],
    [pendingSpeakingQuery.data?.items]
  )
  const pendingSpeakingCount =
    pendingSpeakingQuery.data?.totalPending ?? pendingSpeaking.length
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
  const filteredPendingSpeaking = React.useMemo(() => {
    if (!pendingSearchTerm) return pendingSpeaking
    return pendingSpeaking.filter(
      (item) =>
        item.studentName.toLowerCase().includes(pendingSearchTerm) ||
        item.studentEmail.toLowerCase().includes(pendingSearchTerm) ||
        item.examTitle.toLowerCase().includes(pendingSearchTerm)
    )
  }, [pendingSpeaking, pendingSearchTerm])

  const firstPending = pending[0]
  const firstPendingSpeaking = pendingSpeaking[0]
  const headerPendingCount =
    effectiveTab === "pending_speaking" ? pendingSpeakingCount : pendingCount
  const headerFirstPendingHref =
    effectiveTab === "pending_speaking" && firstPendingSpeaking
      ? `/teacher/grading/speaking/${firstPendingSpeaking.attemptId}`
      : firstPending
        ? `/teacher/grading/${firstPending.attemptId}`
        : null
  const handlePageChange = (nextPage: number) => {
    void setPage(nextPage <= 1 ? null : nextPage)
  }

  const activeExamLabel = examId
    ? (submissions.find((s) => s.examId === examId)?.examTitle ?? "Đang lọc theo đề thi")
    : null
  const activeStudentLabel = studentId
    ? (submissions.find((s) => s.studentId === studentId)?.studentName ?? "Đang lọc theo học sinh")
    : null

  const renderSubmissionsContent = (emptyTitle: string, emptyDesc: string, icon = IconInbox) => {
    if (submissionsQuery.isLoading) return <TableSkeleton />
    if (submissionsQuery.isError) {
      return <QueryError error={submissionsQuery.error} onRetry={() => submissionsQuery.refetch()} />
    }
    if (submissions.length === 0) {
      return (
        <EmptyState
          icon={icon}
          title={hasFilters ? "Không tìm thấy bài nộp phù hợp" : emptyTitle}
          description={hasFilters ? "Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm." : emptyDesc}
        />
      )
    }
    return (
      <SubmissionsTable
        items={submissions}
        page={safePage}
        totalPages={totalPages}
        totalCount={totalSubmissions}
        onPageChange={handlePageChange}
      />
    )
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài nộp & Chấm điểm" },
        ]}
        title="Bài nộp & Chấm điểm"
        description="Theo dõi bài làm của học sinh, hàng đợi chờ chấm Writing, Speaking và các phiên cần kiểm tra."
        actions={
          headerPendingCount > 0 && headerFirstPendingHref ? (
            <Button variant="default" size="sm" asChild className="font-semibold">
              <Link href={headerFirstPendingHref}>
                <IconAward data-icon="inline-start" aria-hidden />
                <span className="tabular-nums">Bắt đầu chấm bài ({headerPendingCount})</span>
              </Link>
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="font-semibold"
              disabled
              title="Không còn bài chờ chấm"
            >
              <IconAward data-icon="inline-start" aria-hidden />
              <span className="tabular-nums">Bắt đầu chấm bài (0)</span>
            </Button>
          )
        }
      />

      <Tabs
        value={effectiveTab}
        onValueChange={(v) => {
          void setTab(v === "all" ? null : (v as RawSubmissionsTabValue))
          void setPage(null)
        }}
        className="flex w-full flex-col gap-4"
      >
        <TabsList className="w-fit bg-muted/50 p-1">
          <TabsTrigger value="all" className="gap-2 text-xs">
            <span>Tất cả</span>
            {effectiveTab === "all" && (
              <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
                {totalSubmissions}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="pending_writing" className="gap-2 text-xs">
            <span>Chờ chấm Writing</span>
            <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
              {pendingCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="pending_speaking" className="gap-2 text-xs">
            <span>Chờ chấm Speaking</span>
            <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
              {pendingSpeakingCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="graded" className="gap-2 text-xs">
            <span>Đã chấm</span>
            {effectiveTab === "graded" && (
              <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
                {totalSubmissions}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="suspicious" className="gap-2 text-xs">
            <span>Cần kiểm tra</span>
            {effectiveTab === "suspicious" && (
              <Badge variant="destructive" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
                {totalSubmissions}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <SubmissionsFilterBar
          activeTab={effectiveTab}
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          classId={classId}
          onClassIdChange={setClassId}
          examKind={examKind}
          onExamKindChange={setExamKind}
          skill={skill}
          onSkillChange={setSkill}
          pendingSuspiciousOnly={suspiciousOnly === "true"}
          onPendingSuspiciousOnlyChange={setSuspiciousOnly}
          classes={classes}
          activeExamLabel={activeExamLabel}
          activeStudentLabel={activeStudentLabel}
          onClearExamId={clearExamId}
          onClearStudentId={clearStudentId}
          hasFilters={hasFilters}
          onResetFilters={handleResetFilters}
        />

        <TabsContent value="all" className="mt-0">
          {renderSubmissionsContent(
            "Chưa có bài nộp nào",
            "Các bài học sinh đã nộp sẽ hiển thị đầy đủ tại đây."
          )}
        </TabsContent>

        <TabsContent value="pending_writing" className="mt-0">
          {pendingQuery.isLoading ? (
            <TableSkeleton />
          ) : pendingQuery.isError ? (
            <QueryError error={pendingQuery.error} onRetry={() => pendingQuery.refetch()} />
          ) : filteredPending.length === 0 ? (
            <EmptyState
              icon={IconCircleCheck}
              title={
                hasFilters ? "Không tìm thấy bài chờ chấm phù hợp" : "Không có bài nào chờ chấm"
              }
              description={
                hasFilters
                  ? "Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
                  : "Tất cả bài Writing đã nộp đều đã được chấm xong."
              }
            />
          ) : (
            <PendingQueueTable items={filteredPending} />
          )}
        </TabsContent>

        <TabsContent value="pending_speaking" className="mt-0">
          {pendingSpeakingQuery.isLoading ? (
            <TableSkeleton />
          ) : pendingSpeakingQuery.isError ? (
            <QueryError
              error={pendingSpeakingQuery.error}
              onRetry={() => pendingSpeakingQuery.refetch()}
            />
          ) : filteredPendingSpeaking.length === 0 ? (
            <EmptyState
              icon={IconCircleCheck}
              title={
                hasFilters ? "Không tìm thấy bài chờ chấm phù hợp" : "Không có bài nào chờ chấm"
              }
              description={
                hasFilters
                  ? "Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
                  : "Tất cả bài Speaking đã nộp đều đã được chấm xong."
              }
            />
          ) : (
            <PendingQueueTable
              items={filteredPendingSpeaking}
              gradingHrefPrefix="/teacher/grading/speaking"
            />
          )}
        </TabsContent>

        <TabsContent value="graded" className="mt-0">
          {renderSubmissionsContent(
            "Chưa có bài nào đã chấm",
            "Các bài thi đã có kết quả chấm sẽ hiển thị tại đây.",
            IconCircleCheck
          )}
        </TabsContent>

        <TabsContent value="suspicious" className="mt-0">
          {renderSubmissionsContent(
            "Không có bài nào cần kiểm tra",
            "Chưa ghi nhận bài làm nào có hành vi bất thường.",
            IconShield
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
