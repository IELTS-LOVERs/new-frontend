"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/client"
import { exportAssignmentCsvApi } from "@/lib/api/assignments"
import {
  useAssignmentProgressQuery,
  useDeleteAssignmentMutation,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"
import {
  computeDeadlineCountdown,
  formatDefaultExtendDeadline,
  parseExtendDeadlineIso,
} from "../assignment-helpers"
import {
  DeleteAssignmentBlockedDialog,
  DeleteAssignmentDialog,
} from "../_components/delete-assignment-dialogs"
import { ExtendDeadlineDialog } from "../_components/extend-deadline-dialog"
import { ArchiveAssignmentDialog } from "./_components/archive-assignment-dialog"
import { AssignmentProgressHeader } from "./_components/assignment-progress-header"
import { AssignmentProgressSummary } from "./_components/assignment-progress-summary"
import { AssignmentProgressTable } from "./_components/assignment-progress-table"

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "submitted", label: "Đã nộp" },
  { value: "in_progress", label: "Đang làm" },
  { value: "not_started", label: "Chưa làm" },
]

export default function AssignmentProgressPage() {
  const params = useParams<{ id: string }>()
  const assignmentId = params.id

  const [filter, setFilter] = useQueryState("status", parseAsString.withDefault("all"))
  // 0 nghĩa là chưa hydrate đồng hồ; hydrate ngay sau mount qua timeout + interval mỗi giây
  const [now, setNow] = React.useState(0)

  React.useEffect(() => {
    const immediate = setTimeout(() => setNow(Date.now()), 0)
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearTimeout(immediate)
      clearInterval(t)
    }
  }, [])

  // ── Data ──────────────────────────────────────────────────────────────────
  const progressQuery = useAssignmentProgressQuery(assignmentId)
  const progress = progressQuery.data

  // ── Mutations & actions ───────────────────────────────────────────────────
  const updateMutation = useUpdateAssignmentMutation(assignmentId)
  const deleteMutation = useDeleteAssignmentMutation()
  const [extendDefault, setExtendDefault] = React.useState<string | null>(null)
  const [archiveConfirm, setArchiveConfirm] = React.useState(false)
  const [deleteConfirm, setDeleteConfirm] = React.useState(false)
  const [deleteBlocked, setDeleteBlocked] = React.useState(false)
  const [exporting, setExporting] = React.useState(false)

  const isLoading = progressQuery.isLoading
  const isError = progressQuery.isError

  const exportCsv = async () => {
    if (!progress) return
    setExporting(true)
    try {
      await exportAssignmentCsvApi(assignmentId, `${progress.examTitle}-progress.csv`)
      toast.success("Đã xuất file CSV tiến độ")
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể xuất CSV. Vui lòng thử lại.")
    } finally {
      setExporting(false)
    }
  }

  const openExtend = () => {
    setExtendDefault(formatDefaultExtendDeadline(progress?.deadline))
  }

  const handleExtend = async (deadlineInput: string) => {
    const iso = parseExtendDeadlineIso(deadlineInput)
    if (!iso) {
      toast.error("Vui lòng chọn thời hạn hợp lệ.")
      return
    }
    try {
      await updateMutation.mutateAsync({ deadline: iso })
      toast.success("Đã gia hạn deadline")
      setExtendDefault(null)
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể gia hạn. Vui lòng thử lại.")
    }
  }

  const handleArchive = async () => {
    try {
      await updateMutation.mutateAsync({ status: "archived" })
      toast.success("Đã lưu trữ đợt giao bài")
      setArchiveConfirm(false)
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể lưu trữ. Vui lòng thử lại.")
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(assignmentId)
      toast.success("Đã xoá đợt giao bài")
      setDeleteConfirm(false)
    } catch (err) {
      if (err instanceof ApiError && err.code === "ASSIGNMENT_HAS_ACTIVE_ATTEMPTS") {
        setDeleteConfirm(false)
        setDeleteBlocked(true)
      } else if (err instanceof ApiError) {
        toast.error(err.message)
      } else {
        toast.error("Không thể xoá. Vui lòng thử lại.")
      }
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-8 w-96" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (isError || !progress) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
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
          description={
            progressQuery.error instanceof ApiError
              ? progressQuery.error.message
              : "Đợt giao không tồn tại hoặc bạn không có quyền truy cập."
          }
          action={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => progressQuery.refetch()}
            >
              <IconRefresh size={15} />
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  const students = progress.students
  const submitted = students.filter((s) => s.status === "submitted").length
  const inProgress = students.filter((s) => s.status === "in_progress").length
  const notStarted = students.filter((s) => s.status === "not_started").length
  const total = students.length
  const pct = total ? Math.round((submitted / total) * 100) : 0

  const filtered = students.filter((s) => filter === "all" || s.status === filter)

  const examHasWriting = progress.examSkills.includes("writing")
  const { deadlineMs, remainingSeconds, overdue } = computeDeadlineCountdown(
    progress.deadline,
    now
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AssignmentProgressHeader
        progress={progress}
        exporting={exporting}
        onExportCsv={exportCsv}
        onOpenExtend={openExtend}
        onOpenArchive={() => setArchiveConfirm(true)}
        onOpenDelete={() => setDeleteConfirm(true)}
      />

      <AssignmentProgressSummary
        submitted={submitted}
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

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value === "all" ? null : f.value)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === f.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <AssignmentProgressTable
        students={filtered}
        examHasWriting={examHasWriting}
      />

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
