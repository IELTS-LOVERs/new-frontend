"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs"
import { IconChartBar, IconChartHistogram } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StudentProgressSheet } from "@/features/analytics/components/student-progress-sheet"
import {
  useClassAnalyticsQuery,
  useExamAnalyticsQuery,
} from "@/hooks/use-analytics"
import { useClassDetailQuery, useClassesQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import type {
  ClassAnalytics,
  ClassRosterStudent,
  ExamListItem,
} from "@/lib/api/types"
import { AnalyticsClassView } from "./_components/analytics-class-view"
import {
  pickDefaultClassId,
  pickDefaultExamId,
} from "./_components/analytics-defaults"
import { AnalyticsExamView } from "./_components/analytics-exam-view"
import {
  AnalyticsFilterBar,
  type AnalyticsViewMode,
} from "./_components/analytics-filter-bar"

const VIEWS = ["class", "exam"] as const

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-80 w-full rounded-lg lg:col-span-8" />
        <Skeleton className="h-80 w-full rounded-lg lg:col-span-4" />
      </div>
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  )
}

function mergeClassRoster(
  detailStudents: Array<{
    id: string
    email: string
    fullName: string
    targetBand?: number | null
  }>,
  analyticsStudents: ClassAnalytics["students"]
): ClassRosterStudent[] {
  const analyticsById = new Map(analyticsStudents.map((row) => [row.student.id, row]))
  if (detailStudents.length === 0) {
    return analyticsStudents.map((row) => ({
      id: row.student.id,
      fullName: row.student.fullName,
      email: row.student.email,
      targetBand: null,
      attemptsCount: row.attempts,
      listening: row.listening,
      reading: row.reading,
      writing: row.writing,
      overall: row.overall,
    }))
  }
  return detailStudents.map((s) => {
    const stats = analyticsById.get(s.id)
    return {
      id: s.id,
      fullName: s.fullName,
      email: s.email,
      targetBand: s.targetBand ?? null,
      attemptsCount: stats?.attempts ?? 0,
      listening: stats?.listening ?? null,
      reading: stats?.reading ?? null,
      writing: stats?.writing ?? null,
      overall: stats?.overall ?? null,
    }
  })
}

export default function TeacherAnalyticsPage() {
  const [view, setView] = useQueryState(
    "view",
    parseAsStringLiteral(VIEWS).withDefault("class")
  )
  const [id, setId] = useQueryState("id", parseAsString)
  const [examClassId, setExamClassId] = useQueryState("classId", parseAsString)
  const [progressStudent, setProgressStudent] =
    React.useState<ClassRosterStudent | null>(null)

  const classesQuery = useClassesQuery()
  const examsQuery = useExamsQuery({ limit: 50 })

  const classes = React.useMemo(
    () => classesQuery.data ?? [],
    [classesQuery.data]
  )
  const examItems = React.useMemo(
    () => (examsQuery.data?.items ?? []) as ExamListItem[],
    [examsQuery.data?.items]
  )
  const exams = React.useMemo(
    () => examItems.map((e) => ({ id: e.id, title: e.title })),
    [examItems]
  )

  const defaultClassId = React.useMemo(
    () => pickDefaultClassId(classes),
    [classes]
  )
  const defaultExamId = React.useMemo(
    () => pickDefaultExamId(examItems),
    [examItems]
  )

  React.useEffect(() => {
    if (view === "class" && defaultClassId && !classes.some((c) => c.id === id)) {
      setId(defaultClassId)
    }
    if (view === "exam" && defaultExamId && !examItems.some((e) => e.id === id)) {
      setId(defaultExamId)
    }
  }, [view, id, classes, examItems, defaultClassId, defaultExamId, setId])

  const selectedClassId =
    view === "class"
      ? classes.some((c) => c.id === id)
        ? id!
        : defaultClassId
      : ""
  const selectedExamId =
    view === "exam"
      ? examItems.some((e) => e.id === id)
        ? id!
        : defaultExamId
      : ""

  const classAnalyticsQuery = useClassAnalyticsQuery(
    selectedClassId,
    view === "class"
  )
  const classDetailQuery = useClassDetailQuery(selectedClassId, view === "class")
  const examAnalyticsQuery = useExamAnalyticsQuery(selectedExamId, view === "exam", examClassId ?? undefined)

  const selectValue = view === "class" ? selectedClassId : selectedExamId

  const handleViewChange = (nextView: AnalyticsViewMode) => {
    setView(nextView)
    setId(
      nextView === "class" ? (defaultClassId || null) : (defaultExamId || null)
    )
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Phân tích kết quả" },
        ]}
        title="Phân tích kết quả"
        description="Theo dõi phổ điểm theo lớp và tỷ lệ chính xác theo từng đề thi."
      />

      <AnalyticsFilterBar
        view={view}
        onViewChange={handleViewChange}
        selectValue={selectValue}
        onSelectChange={setId}
        classes={classes.map((c) => ({ id: c.id, name: c.name }))}
        exams={exams}
        selectedClassId={selectedClassId}
        selectedExamId={selectedExamId}
        examClassId={examClassId}
        onExamClassChange={setExamClassId}
      />

      {view === "class" ? (
        classesQuery.isLoading ||
        (Boolean(selectedClassId) &&
          (classAnalyticsQuery.isLoading || classDetailQuery.isLoading)) ? (
          <AnalyticsSkeleton />
        ) : classesQuery.isError ? (
          <QueryError
            error={classesQuery.error}
            onRetry={() => classesQuery.refetch()}
          />
        ) : classes.length === 0 ? (
          <EmptyState
            icon={IconChartBar}
            title="Chưa có lớp học nào"
            description="Tạo lớp học đầu tiên để bắt đầu theo dõi thống kê tiến độ."
            action={
              <Button size="sm" asChild>
                <Link href="/teacher/classes?action=create">Tạo lớp học mới</Link>
              </Button>
            }
          />
        ) : classAnalyticsQuery.isError ? (
          <QueryError
            error={classAnalyticsQuery.error}
            onRetry={() => classAnalyticsQuery.refetch()}
          />
        ) : !classAnalyticsQuery.data ? (
          <EmptyState
            icon={IconChartBar}
            title="Chưa có dữ liệu thống kê"
            description="Lớp chưa có bài nộp nào để thống kê."
          />
        ) : (
          <AnalyticsClassView
            key={selectedClassId}
            analytics={classAnalyticsQuery.data}
            ranking={mergeClassRoster(
              (classDetailQuery.data?.students ?? []).map((student) => ({
                ...student,
                email: student.email ?? "",
              })),
              classAnalyticsQuery.data.students ?? []
            ).sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1))}
            onOpenStudent={setProgressStudent}
          />
        )
      ) : examsQuery.isLoading ||
        (Boolean(selectedExamId) && examAnalyticsQuery.isLoading) ? (
        <AnalyticsSkeleton />
      ) : examsQuery.isError ? (
        <QueryError error={examsQuery.error} onRetry={() => examsQuery.refetch()} />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={IconChartHistogram}
          title="Chưa có đề thi nào"
          description="Tạo đề thi đầu tiên để xem thống kê kết quả làm bài."
          action={
            <Button size="sm" asChild>
              <Link href="/teacher/exams/new">Tạo đề thi mới</Link>
            </Button>
          }
        />
      ) : examAnalyticsQuery.isError ? (
        <QueryError
          error={examAnalyticsQuery.error}
          onRetry={() => examAnalyticsQuery.refetch()}
        />
      ) : !examAnalyticsQuery.data ? (
        <EmptyState
          icon={IconChartHistogram}
          title="Chưa có dữ liệu thống kê"
          description="Đề thi chưa có lượt làm nào để thống kê."
        />
      ) : (
        <AnalyticsExamView data={examAnalyticsQuery.data} />
      )}

      <StudentProgressSheet
        student={progressStudent}
        onClose={() => setProgressStudent(null)}
      />
    </div>
  )
}
