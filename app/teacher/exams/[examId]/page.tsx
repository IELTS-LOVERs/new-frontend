"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ExamStatusBadge } from "@/components/shared/status-badge"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { DeleteExamDialog } from "@/components/shared/delete-exam-dialog"
import { EditExamButton } from "@/components/shared/edit-exam-button"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import {
  IconChecklist,
  IconClock,
  IconEye,
  IconFolders,
  IconPencil,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { formatApiError } from "@/lib/api/error-messages"
import { DiscussionPanel } from "@/features/discussions/components/discussion-panel"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import {
  useReopenExamMutation,
  useTeacherExamDetailQuery,
} from "@/hooks/use-exams"
import { useTeacherAssignmentsQuery } from "@/hooks/use-assignments"
import { useExamAnalyticsQuery } from "@/hooks/use-analytics"
import { SKILL_LABEL, formatDate } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { ExamDetailOverviewTab } from "./exam-detail-overview-tab"
import { ExamDetailAssignmentsTab } from "./exam-detail-assignments-tab"
import { ExamDetailAnalyticsTab } from "./exam-detail-analytics-tab"

export default function TeacherExamDetailPage() {
  const params = useParams<{ examId: string }>()
  const examId = params.examId
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("overview"))
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [curriculumOpen, setCurriculumOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const router = useRouter()

  const examQuery = useTeacherExamDetailQuery(examId)
  const reopenMutation = useReopenExamMutation(examId)
  const user = useAuthStore((state) => state.user)
  const isAdmin = user?.role === "admin"
  const isPractice = examQuery.data?.kind === "practice"
  const canShowDiscussions =
    isPractice &&
    examQuery.data?.purpose !== "placement" &&
    examQuery.data?.discussionEnabled !== false
  const effectiveTab =
    isPractice && tab === "assignments"
      ? "overview"
      : !canShowDiscussions && tab === "discussions"
        ? "overview"
        : tab
  const assignmentsQuery = useTeacherAssignmentsQuery(
    { examId, limit: 100 },
    Boolean(examQuery.data && examQuery.data.kind !== "practice")
  )
  const analyticsQuery = useExamAnalyticsQuery(examId, effectiveTab === "analytics")

  const exam = React.useMemo(
    () =>
      examQuery.data
        ? {
            ...examQuery.data,
            skills: Array.from(new Set(examQuery.data.sections.map((s) => s.skill))),
          }
        : null,
    [examQuery.data]
  )

  const assignments = assignmentsQuery.data?.items ?? []
  const analytics = analyticsQuery.data

  const totalQuestions = exam
    ? exam.sections.reduce(
        (sum, s) =>
          sum + (s.questionGroups ?? []).reduce((a, g) => a + g.questions.length, 0),
        0
      )
    : 0

  const handleReopen = React.useCallback(async () => {
    try {
      const result = await reopenMutation.mutateAsync()
      toast.success("Đã mở lại đề thi")
      if (result.clearedCloseAt) {
        toast.info("Thời gian đóng đã qua nên đã được xoá. Đề hiện đang mở.")
      }
    } catch (err) {
      toast.error(formatApiError(err, "Không thể mở lại đề."))
    }
  }, [reopenMutation])

  const handleDelete = () => {
    setDeleteOpen(false)
    router.push(
      `/teacher/materials/exams?tab=${exam?.kind === "practice" ? "practice" : "mock"}`
    )
  }

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      isPractice
        ? { label: "Bài luyện tập", href: "/teacher/materials/exams?tab=practice" }
        : { label: "Đề thi", href: "/teacher/materials/exams?tab=mock" },
      { label: exam?.title ?? "Chi tiết đề" },
    ],
    [exam?.title, isPractice]
  )

  const headerActions = React.useMemo(() => {
    if (!exam) return null
    return (
      <>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/teacher/exams/${examId}/preview`}>
            <IconEye data-icon="inline-start" aria-hidden /> Xem trước
          </Link>
        </Button>
        {isPractice && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCurriculumOpen(true)}
            >
              <IconPencil data-icon="inline-start" aria-hidden /> Chỉnh sửa lộ trình
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/materials/exams?tab=collections">
                <IconFolders data-icon="inline-start" aria-hidden /> Xếp vào Bộ đề
              </Link>
            </Button>
          </>
        )}
        {exam.status === "draft" ? (
          <Button variant="default" size="sm" className="font-semibold" asChild>
            <Link href={`/teacher/exams/${examId}/edit`}>
              <IconPencil data-icon="inline-start" aria-hidden /> Soạn tiếp
            </Link>
          </Button>
        ) : (
          <EditExamButton
            examId={examId}
            status={exam.status}
            hasAttempts={exam.hasAttempts}
            hasAssignments={exam.hasAssignments}
            variant="default"
            size="sm"
            className="gap-1.5 font-semibold"
          />
        )}
        {exam.status === "closed" && (
          <Button
            variant="outline"
            size="sm"
            className="font-semibold"
            onClick={handleReopen}
            isLoading={reopenMutation.isPending}
          >
            <IconRefresh data-icon="inline-start" aria-hidden /> Mở lại
          </Button>
        )}
        {exam.status === "published" && !isPractice && exam.purpose !== "placement" && (
          <Button
            variant="default"
            size="sm"
            className="font-semibold"
            onClick={() => setAssignOpen(true)}
          >
            <IconChecklist data-icon="inline-start" aria-hidden /> Giao bài
          </Button>
        )}
        {(exam.status !== "published" || isAdmin) && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <IconTrash data-icon="inline-start" aria-hidden /> Xoá
          </Button>
        )}
      </>
    )
  }, [exam, examId, handleReopen, isAdmin, isPractice, reopenMutation.isPending])

  if (examQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-8 w-96" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-96" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (examQuery.isError || !exam) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <Card className="border-border">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-sm font-medium text-foreground">Không tải được chi tiết đề thi</p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(
                examQuery.error,
                "Đã xảy ra lỗi hoặc đề không tồn tại."
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="text-xs font-medium"
              onClick={() => examQuery.refetch()}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title={exam.title}
        actions={headerActions}
      />

      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
        <Badge variant={isPractice ? "secondary" : "outline"}>
          {isPractice ? "Luyện tập" : "Đề thi"}
        </Badge>
        <ExamStatusBadge status={exam.status} />
        <span className="flex items-center gap-1 font-mono tabular-nums">
          <IconClock size={13} /> {exam.durationMinutes} phút
        </span>
        <span className="font-mono tabular-nums">· {totalQuestions} câu hỏi</span>
        <span>· {exam.skills.map((s) => SKILL_LABEL[s]).join(", ")}</span>
        {isPractice && exam.curriculum?.collectionName && (
          <span>
            · Bộ đề: {exam.curriculum.collectionName}
            {exam.curriculum.testNumber ? ` · Test ${exam.curriculum.testNumber}` : ""}
            {exam.curriculum.part ? ` · Part ${exam.curriculum.part}` : ""}
          </span>
        )}
        <span className="font-mono tabular-nums">
          · {exam.attemptsCount ?? 0} lượt làm
          {(exam.activeAttemptsCount ?? 0) > 0 && ` (${exam.activeAttemptsCount} đang làm)`}
        </span>
        {exam.openAt && <span>· Mở {formatDate(exam.openAt)}</span>}
        {exam.closeAt && <span>· Đóng {formatDate(exam.closeAt)}</span>}
      </div>

      <Tabs value={effectiveTab} onValueChange={setTab} className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="overview" className="text-xs">
            Tổng quan
          </TabsTrigger>
          {!isPractice && (
            <TabsTrigger value="assignments" className="text-xs">
              Đợt giao (<span className="font-mono tabular-nums">{assignments.length}</span>)
            </TabsTrigger>
          )}
          <TabsTrigger value="analytics" className="text-xs">
            Thống kê
          </TabsTrigger>
          {canShowDiscussions && (
            <TabsTrigger value="discussions" className="text-xs">
              Thảo luận
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="overview">
          <ExamDetailOverviewTab examId={examId} sections={exam.sections} />
        </TabsContent>

        {!isPractice && (
          <TabsContent value="assignments">
            <ExamDetailAssignmentsTab
              isLoading={assignmentsQuery.isLoading}
              assignments={assignments}
              onOpenAssign={() => setAssignOpen(true)}
            />
          </TabsContent>
        )}

        <TabsContent value="analytics">
          <ExamDetailAnalyticsTab
            isLoading={analyticsQuery.isLoading}
            analytics={analytics}
          />
        </TabsContent>

        {canShowDiscussions && (
          <TabsContent value="discussions">
            <DiscussionPanel examId={examId} questionCount={totalQuestions} />
          </TabsContent>
        )}
      </Tabs>

      {!isPractice && (
        <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} initialExamId={examId} />
      )}

      {isPractice && (
        <ExamCurriculumDialog
          open={curriculumOpen}
          onOpenChange={setCurriculumOpen}
          examId={examId}
          examTitle={exam.title}
          curriculum={exam.curriculum}
          onSuccess={() => {
            void examQuery.refetch()
          }}
        />
      )}

      <DeleteExamDialog
        exam={{
          id: examId,
          title: exam.title,
          status: exam.status,
          kind: exam.kind,
          hasAttempts: exam.hasAttempts,
          hasAssignments: exam.hasAssignments,
        }}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={handleDelete}
        entityLabel={exam.kind === "practice" ? "bài luyện tập" : "đề thi"}
      />
    </div>
  )
}
