"use client"

import { useState } from "react"
import * as React from "react"
import Link from "next/link"
import { QueryClientContext, useQuery } from "@tanstack/react-query"
import { IconArrowRight, IconCalendarEvent, IconMessageCircle, IconPlus } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { DashboardSkeleton, QueryError } from "@/components/shared/query-states"
import { StudentWarningsDialog } from "@/components/shared/student-warnings-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { formatShortExamDate } from "@/features/students/lib/milestone-helpers"
import { useTeacherDashboardQuery } from "@/hooks/use-dashboard"
import { listUnansweredDiscussionsApi } from "@/lib/api/discussions"
import { isGraderModeUser } from "@/lib/api/grading"
import { queryKeys } from "@/lib/api/query-keys"
import type { TeacherDashboardStats } from "@/lib/api/types"
import { deadlineLabel, formatBand, formatDate, formatRelative, SKILL_LABEL } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { TeacherRecentSubmissionsTable } from "./_components/teacher-recent-submissions-table"

type ClassSummaries = NonNullable<TeacherDashboardStats["classSummaries"]>
type Assignment = NonNullable<TeacherDashboardStats["assignmentTriage"]>[number]

function submitted(assignment: Assignment) {
  return assignment.submittedOnTimeCount + assignment.submittedLateCount
}

function CompletionRow({ assignment }: { assignment: Assignment }) {
  const parts = [
    ["Đúng hạn", assignment.submittedOnTimeCount, "bg-status-success"],
    ["Nộp muộn", assignment.submittedLateCount, "bg-cat-blue"],
    ["Đang làm", assignment.inProgressCount, "bg-status-warning"],
    ["Chưa mở", assignment.notStartedCount, "bg-muted"],
    ["Quá hạn", assignment.expiredNotSubmittedCount, "bg-status-error"],
  ] as const
  const summary = parts.map(([label, count]) => `${label} ${count}`).join(" · ")
  return (
    <li className="min-w-0 space-y-2 px-1 py-3">
      <div className="flex items-start justify-between gap-3">
        <Link className="min-w-0 text-sm font-medium hover:underline" href={`/teacher/assignments/${assignment.assignmentId}`}>
          {assignment.examTitle}
        </Link>
        <span className="shrink-0 text-sm font-semibold tracking-[-0.03em] tabular-nums">{submitted(assignment)}/{assignment.totalStudents}</span>
      </div>
      <p className="text-xs text-muted-foreground">{[assignment.className, assignment.deadline && deadlineLabel(assignment.deadline)].filter(Boolean).join(" · ")}</p>
      <div role="img" aria-label={summary} className="flex h-1.5 overflow-hidden rounded-full bg-muted">
        {parts.map(([label, count, color]) => count > 0 && <span key={label} title={`${label} ${count}`} className={color} style={{ flexGrow: count }} />)}
      </div>
      <p aria-hidden className="text-xs tabular-nums text-muted-foreground">{summary}</p>
    </li>
  )
}

function TeacherUnansweredDiscussionsSection() {
  const query = useQuery({
    queryKey: queryKeys.discussions.unanswered({ page: 1, limit: 5 }),
    queryFn: () => listUnansweredDiscussionsApi({ page: 1, limit: 5 }),
    staleTime: 30_000,
  })

  const items = query.data?.items ?? []

  return (
    <section aria-label="Câu hỏi chưa có phản hồi" className="min-w-0">
      <div className="flex items-center justify-between gap-2 border-b pb-2">
        <div className="flex items-center gap-2">
          <IconMessageCircle size={16} className="text-primary" aria-hidden />
          <h2 className="text-sm font-semibold">Câu hỏi chưa có phản hồi</h2>
          {items.length > 0 && (
            <Badge variant="pending" className="tabular-nums">
              {items.length}
            </Badge>
          )}
        </div>
      </div>

      {query.isLoading ? (
        <div className="space-y-2 py-3">
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      ) : query.isError ? (
        <QueryError
          fallbackMessage="Không tải được câu hỏi thảo luận chưa phản hồi."
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">
          Tất cả câu hỏi thảo luận đều đã được phản hồi.
        </p>
      ) : (
        <ul className="divide-y">
          {items.map(({ comment, examTitle }) => (
            <li
              key={comment.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate text-sm font-medium text-foreground">
                  {comment.author.fullName} · {examTitle}
                </p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{comment.body}</p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {comment.questionNumber ? `Câu ${comment.questionNumber} · ` : ""}
                  {formatRelative(comment.createdAt)}
                </p>
              </div>
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/teacher/exams/${comment.examId}?tab=discussions`}>
                  <span>Trả lời</span>
                  <IconArrowRight aria-hidden />
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function TeacherDashboardPage() {
  const user = useAuthStore((s) => s.user)
  const queryClient = React.useContext(QueryClientContext)
  const isGrader = isGraderModeUser(user)
  const [classId, setClassId] = useState("all")
  const [classOptions, setClassOptions] = useState<ClassSummaries>([])
  const [warning, setWarning] = useState<{ id: string; fullName: string; email: string } | null>(null)
  const [now] = useState(Date.now)
  const query = useTeacherDashboardQuery(!isGrader, classId === "all" ? undefined : classId)

  if (isGrader) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <WorkspaceHeader
          title="Tổng quan chấm bài"
          description="Chế độ giáo viên chuyên chấm bài — truy cập hàng đợi chấm Writing trong phạm vi được phân công."
        />
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-5 shadow-[var(--elevation-card)]">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Sẵn sàng chấm bài
            </h2>
            <p className="text-xs text-muted-foreground">
              Mở danh sách bài nộp để bắt đầu chấm điểm và viết nhận xét theo 4 tiêu chí.
            </p>
          </div>
          <Button size="sm" asChild className="font-semibold">
            <Link href="/teacher/submissions">
              <span>Bài nộp &amp; Chấm điểm</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    )
  }
  const stats = query.data
  const classes = stats?.classSummaries ?? []
  const options = classId === "all" ? classes : classOptions
  const assignments = (stats?.assignmentTriage ?? []).filter((assignment) => {
    const delta = assignment.deadline ? Date.parse(assignment.deadline) - now : Infinity
    return delta >= -7 * 86400000 && delta <= 7 * 86400000
  })
  const sla = stats?.writingSlaSummary
  const queue = sla?.urgentItems ?? []
  const risks = stats?.atRiskStudents ?? []
  const missed = stats?.topMissedQuestions ?? []
  const recent = stats?.recentSubmissions ?? []
  const upcomingExams = stats?.upcomingExamStudents ?? []
  const upcomingExamTotal = stats?.upcomingExamCount ?? upcomingExams.length
  const needsReview = stats?.suspiciousAttemptsCount ?? recent.filter((row) => row.suspicious).length
  const pending = stats?.pendingGradingCount ?? 0
  const firstAssignment = assignments[0]
  const completion = firstAssignment?.totalStudents
    ? `${Math.round(100 * submitted(firstAssignment) / firstAssignment.totalStudents)}% đã nộp bài đầu danh sách`
    : "Trong vòng 7 ngày quanh hạn nộp"
  const metrics = [
    { label: "Bài giao sắp hạn hoặc vừa đóng", value: assignments.length, hint: completion, href: "#bai-giao" },
    { label: "Writing chờ chấm", value: pending, hint: `${sla?.over48h ?? 0} bài >48 giờ · ${sla?.between24And48h ?? 0} bài 24–48 giờ`, href: "#doi-cham" },
    { label: "Học viên có nguy cơ", value: new Set(risks.map((row) => row.studentId)).size, hint: "Theo tiến độ và mức độ tham gia", href: "#can-chu-y" },
    { label: "Phiên cần rà soát", value: needsReview, hint: "Mở danh sách bài cần kiểm tra", href: "/teacher/submissions?tab=suspicious" },
  ]

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <WorkspaceHeader
        title="Tổng quan giảng dạy"
        description="Việc cần xử lý trước buổi học"
        actions={
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <Select value={classId} onValueChange={(value) => {
              if (classId === "all") setClassOptions(classes)
              setClassId(value)
            }}>
              <SelectTrigger size="sm" aria-label="Chọn lớp học" className="max-w-52 min-w-0"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả lớp</SelectItem>
                {options.map((row) => <SelectItem key={row.classId} value={row.classId}>{row.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/exams/new"><IconPlus data-icon="inline-start" aria-hidden /> Tạo đề thi mới</Link>
            </Button>
          </div>
        }
      />
      {query.isLoading ? <DashboardSkeleton /> : query.isError ? (
        <QueryError fallbackMessage="Không tải được dữ liệu tổng quan." error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          <section aria-label="Chỉ số tổng quan" data-slot="teacher-metric-strip" className="grid grid-cols-2 overflow-hidden rounded-lg border lg:grid-cols-4 [&>*:nth-child(even)]:border-l [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-t-0 lg:[&>*:not(:first-child)]:border-l">
            {metrics.map((metric) => (
              <Link key={metric.label} href={metric.href} className="flex min-w-0 flex-col gap-1 p-3 hover:bg-item-hover sm:p-4">
                <span className="text-xs font-medium text-muted-foreground">{metric.label}</span>
                <span data-slot="stat-value" className="font-sans text-3xl font-semibold tracking-[-0.03em] tabular-nums">{metric.value}</span>
                <span className="text-xs text-muted-foreground">{metric.hint}</span>
              </Link>
            ))}
          </section>

          {upcomingExams.length > 0 && (
            <section id="sap-thi" aria-label="Lịch thi sắp tới trong 2 tháng" className="flex flex-col gap-3 scroll-mt-16">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <div className="flex items-center gap-2">
                  <IconCalendarEvent size={16} className="text-[var(--warning)]" aria-hidden />
                  <h2 className="text-sm font-semibold">Lịch thi chính thức trong 2 tháng tới</h2>
                  <Badge variant="warning" className="tabular-nums">
                    {upcomingExamTotal} học viên
                  </Badge>
                </div>
                <Link
                  href="/teacher/students?examSoon=1"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Xem tất cả →
                </Link>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingExams.map((item) => {
                  const metaParts = [
                    item.classLevelLabel || item.classNames[0],
                    `Ngày thi ${formatShortExamDate(item.examDate)}`,
                    item.targetBand != null ? `Aim ${formatBand(item.targetBand)}` : null,
                    item.parentPhone ? `PH: ${item.parentPhone}` : null,
                  ].filter(Boolean)
                  return (
                    <li
                      key={item.studentId}
                      className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface p-3 shadow-[var(--elevation-card)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/teacher/students/${item.studentId}/progress`}
                          className="truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {item.fullName}
                        </Link>
                        <Badge
                          variant={item.daysToExam <= 14 ? "overdue" : "warning"}
                          className="shrink-0 text-[11px] font-semibold tabular-nums"
                        >
                          {item.daysToExam === 0 ? "Thi hôm nay" : `Còn ${item.daysToExam} ngày`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {metaParts.join(" · ")}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <div className="grid min-w-0 gap-x-7 gap-y-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section id="bai-giao" className="min-w-0 scroll-mt-16">
              <h2 className="border-b pb-2 text-sm font-semibold">Tiến độ bài giao</h2>
              {assignments.length ? <ul className="divide-y">{assignments.slice(0, 5).map((row) => <CompletionRow key={row.assignmentId} assignment={row} />)}</ul> : <p className="py-4 text-sm text-muted-foreground">Chưa có bài giao gần hạn.</p>}
            </section>
            <section id="doi-cham" className="min-w-0 scroll-mt-16">
              <h2 className="border-b pb-2 text-sm font-semibold">Hàng đợi chấm Writing</h2>
              {queue.length ? <ul className="divide-y">{queue.slice(0, 5).map((row) => (
                <li key={row.attemptId} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">{row.studentName}</p>
                    <p className="text-xs text-muted-foreground">{row.examTitle}{row.className ? ` · ${row.className}` : ""}{row.wordCount > 0 ? ` · ${row.wordCount} từ` : ""}</p>
                  </div>
                  <Badge variant={row.slaTier === "overdue_48h" ? "destructive" : row.slaTier === "warning_24h" ? "warning" : "categoryGray"} className="tabular-nums">{row.waitingHours} giờ</Badge>
                  <Button size="sm" variant="ghost" asChild><Link href={`/teacher/grading/${row.attemptId}`}>Chấm ngay <IconArrowRight aria-hidden /></Link></Button>
                </li>
              ))}</ul> : <p className="py-4 text-sm text-muted-foreground">Không có bài Writing trong hàng đợi.</p>}
            </section>

            <section id="can-chu-y" className="min-w-0 scroll-mt-16">
              <h2 className="border-b pb-2 text-sm font-semibold">Học viên cần chú ý</h2>
              {risks.length ? <ul className="divide-y">{risks.slice(0, 6).map((row) => (
                <li key={`${row.classId}-${row.studentId}`} className="flex flex-wrap items-start justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{row.fullName}</p>
                    <p className="text-xs text-muted-foreground">{row.className} · Phong độ {formatBand(row.rollingBand)} · Mục tiêu {formatBand(row.targetBand)}</p>
                    <div className="mt-1 flex flex-wrap gap-1">{row.signals.map((signal) => <Badge key={signal.code} variant={signal.severity === "critical" ? "destructive" : "warning"}>{signal.label}</Badge>)}</div>
                  </div>
                  <div className="flex flex-wrap items-center">
                    <Button variant="ghost" size="sm" onClick={() => setWarning({ id: row.studentId, fullName: row.fullName, email: "" })}>Nhắc nhở</Button>
                    <Button variant="ghost" size="sm" asChild><Link href={`/teacher/students/${row.studentId}/progress`}>Tiến độ</Link></Button>
                  </div>
                </li>
              ))}</ul> : <p className="py-4 text-sm text-muted-foreground">Chưa có tín hiệu cần can thiệp.</p>}
            </section>
            <section className="min-w-0">
              <h2 className="border-b pb-2 text-sm font-semibold">Câu hỏi sai nhiều</h2>
              {missed.length ? <ul className="divide-y">{missed.slice(0, 5).map((row) => (
                <li key={`${row.assignmentId}-${row.questionId}`} className="flex items-center justify-between gap-3 py-3">
                  <Link className="min-w-0 text-sm hover:underline" href={`/teacher/assignments/${row.assignmentId}?question=${row.questionId}`}>
                    <span className="block font-medium">Câu {row.questionNumber} · {SKILL_LABEL[row.skill]}</span>
                    <span className="text-xs text-muted-foreground">{row.assignmentTitle}</span>
                  </Link>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{row.wrongRatePct}% sai</span>
                </li>
              ))}</ul> : <p className="py-4 text-sm text-muted-foreground">Chưa có thống kê câu hỏi.</p>}
            </section>
          </div>

          <section>
            <h2 className="border-b pb-2 text-sm font-semibold">Sức khỏe lớp học</h2>
            {classes.length ? (
              <ul className="grid gap-x-5 md:grid-cols-2 xl:grid-cols-3">{classes.map((row) => (
                <li key={row.classId} className="min-w-0 border-b py-3">
                  <Link href={`/teacher/analytics?view=class&id=${row.classId}`} className="text-sm font-medium hover:underline">{row.name}</Link>
                  <p className="text-xs tabular-nums text-muted-foreground">{row.studentsCount} học viên · Band {formatBand(row.rollingClassBand)} / {formatBand(row.targetBand)}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {row.activeCompletionRatePct == null ? "Chưa có bài đang giao" : `${row.activeCompletionRatePct}% hoàn thành`} · {row.atRiskCount} cần chú ý
                  </p>
                  {row.nextSessionAt && <p className="text-xs text-muted-foreground">Buổi tới {formatDate(row.nextSessionAt)}</p>}
                </li>
              ))}</ul>
            ) : <Button className="mt-3" size="sm" variant="outline" asChild><Link href="/teacher/classes?action=create">Tạo lớp đầu tiên</Link></Button>}
          </section>
          {queryClient && <TeacherUnansweredDiscussionsSection />}
          <TeacherRecentSubmissionsTable submissions={recent} pendingItems={queue.map((row) => ({ ...row, studentEmail: "" }))} />
          {warning && <StudentWarningsDialog student={warning} onOpenChange={(open) => { if (!open) setWarning(null) }} />}
        </>
      )}
    </div>
  )
}
