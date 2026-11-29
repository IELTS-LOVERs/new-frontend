"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { BarChart } from "@/components/shared/charts"
import { ItemDebrief } from "../../_components/item-debrief"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  useAssignmentProgressQuery,
  useDeleteAssignmentMutation,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"
import { exportAssignmentCsvApi } from "@/lib/api/assignments"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import {
  DeleteAssignmentBlockedDialog,
  DeleteAssignmentDialog,
} from "../_components/delete-assignment-dialogs"
import { ExtendDeadlineDialog } from "../_components/extend-deadline-dialog"
import {
  computeDeadlineCountdown,
  formatDefaultExtendDeadline,
  parseExtendDeadlineIso,
} from "../assignment-helpers"
import { ArchiveAssignmentDialog } from "./_components/archive-assignment-dialog"
import { AssignmentProgressHeader } from "./_components/assignment-progress-header"
import { AssignmentProgressSummary } from "./_components/assignment-progress-summary"
import { AssignmentProgressTable } from "./_components/assignment-progress-table"

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "submitted", label: "Đã nộp" },
  { value: "late", label: "Nộp muộn" },
  { value: "in_progress", label: "Đang làm" },
  { value: "not_started", label: "Chưa làm" },
  { value: "expired", label: "Quá hạn chưa nộp" },
]

export default function AssignmentProgressPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const assignmentId = params.id

  const [filter, setFilter] = useQueryState("status", parseAsString.withDefault("all"))
  const [question] = useQueryState("question", parseAsString)
  const [now, setNow] = React.useState(0)

  React.useEffect(() => {
    const immediate = setTimeout(() => setNow(Date.now()), 0)
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearTimeout(immediate)
      clearInterval(t)
    }
  }, [])

  const progressQuery = useAssignmentProgressQuery(assignmentId)
  const progress = progressQuery.data

  const updateMutation = useUpdateAssignmentMutation(assignmentId)
  const deleteMutation = useDeleteAssignmentMutation()
  const [extendDefault, setExtendDefault] = React.useState<string | null>(null)
  const [archiveConfirm, setArchiveConfirm] = React.useState(false)
  const [deleteConfirm, setDeleteConfirm] = React.useState(false)
  const [deleteBlocked, setDeleteBlocked] = React.useState(false)
  const [exporting, setExporting] = React.useState(false)

  const exportCsv = async () => {
    if (!progress) return
    setExporting(true)
    try {
      await exportAssignmentCsvApi(assignmentId, `${progress.examTitle}-progress.csv`)
      toast.success("Đã xuất file CSV tiến độ")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xuất CSV. Vui lòng thử lại."))
    } finally {
      setExporting(false)
    }
  }

  const handleExtend = async (deadlineInput: string) => {
    const iso = parseExtendDeadlineIso(deadlineInput)
    if (!iso) {
      toast.error("Vui lòng chọn thời hạn hợp lệ.")
      return
    }
    try {
      await updateMutation.mutateAsync({ deadline: iso })
      toast.success("Đã gia hạn hạn nộp")
      setExtendDefault(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gia hạn. Vui lòng thử lại."))
    }
  }

  const handleArchive = async () => {
    try {
      await updateMutation.mutateAsync({ status: "archived" })
      toast.success("Đã lưu trữ đợt giao bài")
      setArchiveConfirm(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu trữ. Vui lòng thử lại."))
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(assignmentId)
      toast.success("Đã xoá đợt giao bài")
      setDeleteConfirm(false)
      router.replace("/teacher/assignments")
    } catch (err) {
      if (err instanceof ApiError && err.code === "ASSIGNMENT_HAS_ACTIVE_ATTEMPTS") {
        setDeleteConfirm(false)
        setDeleteBlocked(true)
      } else {
        toast.error(formatApiError(err, "Không thể xoá. Vui lòng thử lại."))
      }
    }
  }

  if (progressQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-64 rounded-md" />
          <Skeleton className="h-8 w-96 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    )
  }

  if (progressQuery.isError || !progress) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/teacher" },
            { label: "Đợt giao bài", href: "/teacher/assignments" },
            { label: "Tiến độ" },
          ]}
          title="Tiến độ đợt giao bài"
        />
        <EmptyState
          icon={IconAlertTriangle}
          title="Không thể tải tiến độ đợt giao"
          description={formatApiError(
            progressQuery.error,
            "Đợt giao không tồn tại hoặc bạn không có quyền truy cập."
          )}
          action={
            <Button variant="outline" size="sm" onClick={() => progressQuery.refetch()}>
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  const students = progress.students
  const overview = progress.overview
  const studentHasSubmitted = (row: (typeof students)[number]) =>
    row.status === "submitted" || (row.status === "expired" && !!row.attemptId)
  const submitted = overview?.submittedCount ?? students.filter(studentHasSubmitted).length
  const late = overview?.submittedLateCount ?? students.filter((row) => studentHasSubmitted(row) && row.isLateSubmission).length
  const onTime = overview?.submittedOnTimeCount ?? submitted - late
  const inProgress = overview?.inProgressCount ?? students.filter((row) => row.status === "in_progress").length
  const notStarted = overview?.notStartedCount ?? students.filter((row) => row.status === "not_started").length
  const expired = overview?.expiredNotSubmittedCount ?? students.filter((row) => row.status === "expired" && !row.attemptId).length
  const total = overview?.totalStudents ?? students.length
  const pct = total ? Math.round((submitted / total) * 100) : 0
  const practice = overview?.examKind === "practice" || overview?.scoringMode === "raw"
  const distribution = practice ? (progress.practiceDistribution ?? []).map((row) => ({ label: row.bucket, value: row.count }))
    : (progress.bandDistribution ?? []).map((row) => ({ label: String(row.bucket ?? row.band ?? "—"), value: row.count }))

  const filtered = students.filter((row) => {
    if (filter === "all") return true
    if (filter === "submitted") return studentHasSubmitted(row)
    if (filter === "late") return studentHasSubmitted(row) && row.isLateSubmission
    if (filter === "expired") return row.status === "expired" && !row.attemptId
    return row.status === filter
  })
  const examHasWriting = progress.examSkills.includes("writing")
  const { deadlineMs, remainingSeconds, overdue } = computeDeadlineCountdown(
    progress.deadline,
    now
  )

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <AssignmentProgressHeader
        progress={progress}
        exporting={exporting}
        onExportCsv={exportCsv}
        onOpenExtend={() => setExtendDefault(formatDefaultExtendDeadline(progress.deadline))}
        onOpenArchive={() => setArchiveConfirm(true)}
        onOpenDelete={() => setDeleteConfirm(true)}
      />

      <AssignmentProgressSummary
        submitted={submitted}
        onTime={onTime}
        late={late}
        expired={expired}
        practice={practice}
        meanAccuracy={overview?.meanAccuracyPct}
        inProgress={inProgress}
        notStarted={notStarted}
        total={total}
        pct={pct}
        averageBand={progress.averageBand}
        deadlineIso={progress.deadline}
        deadlineMs={deadlineMs}
        remainingSeconds={remainingSeconds}
        overdue={overdue}
        now={now}
      />

      <ToggleGroup
        className="h-auto max-w-full flex-wrap"
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        value={filter}
        onValueChange={(val) => {
          if (!val) return
          setFilter(val === "all" ? null : val)
        }}
        aria-label="Lọc trạng thái học sinh"
      >
        {FILTERS.map((f, idx) => (
          <ToggleGroupItem
            key={f.value}
            value={f.value}
            className={
              idx === 0
                ? "rounded-l-md px-3 text-xs font-medium"
                : idx === FILTERS.length - 1
                  ? "rounded-r-md px-3 text-xs font-medium"
                  : "px-3 text-xs font-medium"
            }
          >
            {f.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <AssignmentProgressTable
        students={filtered}
        examHasWriting={examHasWriting}
        practice={practice}
      />

      {distribution.length > 0 && (
        <section className="rounded-lg border p-4">
          <h2 className="mb-3 text-sm font-semibold">{practice ? "Phân bố độ chính xác" : "Phổ điểm bài giao"}</h2>
          <BarChart data={distribution} height={145} formatter={String} />
        </section>
      )}
      {progress.topMissedQuestions && <ItemDebrief key={question} items={progress.topMissedQuestions.slice(0, 5)} initialQuestion={question} title="5 câu sai nhiều nhất trong bài giao" />}

      <ExtendDeadlineDialog
        open={extendDefault !== null}
        examTitle={progress.examTitle}
        defaultDeadline={extendDefault ?? ""}
        dialogKey={`${assignmentId}:${extendDefault ?? ""}`}
        isPending={updateMutation.isPending}
        onClose={() => setExtendDefault(null)}
        onConfirm={handleExtend}
      />

      <ArchiveAssignmentDialog
        open={archiveConfirm}
        isPending={updateMutation.isPending}
        onClose={() => setArchiveConfirm(false)}
        onConfirm={handleArchive}
      />

      <DeleteAssignmentDialog
        open={deleteConfirm}
        examTitle={progress.examTitle}
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={handleDelete}
      />

      <DeleteAssignmentBlockedDialog
        open={deleteBlocked}
        onClose={() => setDeleteBlocked(false)}
      />
    </div>
  )
}
