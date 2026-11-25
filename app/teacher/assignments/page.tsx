"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { IconChecklist, IconPlus, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/client"
import { exportAssignmentCsvApi } from "@/lib/api/assignments"
import type { AssignmentStatus, AssignmentSummary } from "@/lib/api/types"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useDeleteAssignmentMutation,
  useTeacherAssignmentsQuery,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"
import {
  formatDefaultExtendDeadline,
  parseExtendDeadlineIso,
} from "./assignment-helpers"
import { AssignmentListTable } from "./_components/assignment-list-table"
import {
  DeleteAssignmentBlockedDialog,
  DeleteAssignmentDialog,
} from "./_components/delete-assignment-dialogs"
import { ExtendDeadlineDialog } from "./_components/extend-deadline-dialog"

const PAGE_SIZE = 20

export default function TeacherAssignmentsPage() {
  const [classId, setClassId] = useQueryState("classId", parseAsString.withDefault("all"))
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [action, setAction] = useQueryState("action", parseAsString.withDefault(""))
  const [assignOpen, setAssignOpen] = React.useState(false)
  const lastHandledActionRef = React.useRef("")

  React.useEffect(() => {
    if (action !== "assign") {
      lastHandledActionRef.current = ""
      return
    }
    if (lastHandledActionRef.current === "assign") return
    lastHandledActionRef.current = "assign"
    setAssignOpen(true)
    void setAction(null, { history: "replace" })
  }, [action, setAction])
  // "Bây giờ" để tính quá hạn — hydrate ngay sau mount + cập nhật mỗi phút
  const [now, setNow] = React.useState(0)
  React.useEffect(() => {
    const immediate = setTimeout(() => setNow(Date.now()), 0)
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => {
      clearTimeout(immediate)
      clearInterval(t)
    }
  }, [])

  // ── Data sources ──────────────────────────────────────────────────────────
  const classesQuery = useClassesQuery()
  const classes = classesQuery.data ?? []
  const isValidClassId = classId !== "all" && classes.some((c) => c.id === classId)
  const effectiveClassId =
    classId === "all"
      ? undefined
      : classesQuery.data
        ? (isValidClassId ? classId : undefined)
        : classesQuery.isLoading
          ? undefined
          : classId

  const assignmentsQuery = useTeacherAssignmentsQuery({
    classId: effectiveClassId,
    status: status === "all" ? undefined : (status as AssignmentStatus),
    page,
    limit: PAGE_SIZE,
  })
  const items: AssignmentSummary[] = assignmentsQuery.data?.items ?? []
  const meta = assignmentsQuery.data?.meta

  const isLoading = assignmentsQuery.isLoading
  const isError = assignmentsQuery.isError

  // ── Mutations & dialogs ───────────────────────────────────────────────────
  const updateMutation = useUpdateAssignmentMutation()
  const deleteMutation = useDeleteAssignmentMutation()
  const [extendState, setExtendState] = React.useState<{
    target: AssignmentSummary
    defaultDeadline: string
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<AssignmentSummary | null>(null)
  const [deleteBlocked, setDeleteBlocked] = React.useState<AssignmentSummary | null>(null)
  const [exportingId, setExportingId] = React.useState<string | null>(null)

  const exportCsv = async (a: AssignmentSummary) => {
    setExportingId(a.id)
    try {
      await exportAssignmentCsvApi(a.id, `${a.examTitle}-progress.csv`)
      toast.success("Đã xuất file CSV tiến độ")
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể xuất file CSV. Vui lòng thử lại.")
    } finally {
      setExportingId(null)
    }
  }

  const toggleArchive = async (a: AssignmentSummary) => {
    const next = a.status === "active" ? "archived" : "active"
    try {
      await updateMutation.mutateAsync({ id: a.id, payload: { status: next } })
      toast.success(next === "archived" ? "Đã lưu trữ đợt giao bài" : "Đã mở lại đợt giao bài")
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể cập nhật trạng thái. Vui lòng thử lại.")
    }
  }

  const openExtend = (a: AssignmentSummary) => {
    setExtendState({
      target: a,
      defaultDeadline: formatDefaultExtendDeadline(a.deadline),
    })
  }

  const handleExtend = async (deadlineInput: string) => {
    if (!extendState) return
    const iso = parseExtendDeadlineIso(deadlineInput)
    if (!iso) {
      toast.error("Vui lòng chọn thời hạn hợp lệ.")
      return
    }
    try {
      await updateMutation.mutateAsync({
        id: extendState.target.id,
        payload: { deadline: iso },
      })
      toast.success("Đã gia hạn deadline")
      setExtendState(null)
    } catch (err) {
      if (err instanceof ApiError) toast.error(err.message)
      else toast.error("Không thể gia hạn. Vui lòng thử lại.")
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success(`Đã xóa đợt giao "${deleteTarget.examTitle}"`)
      setDeleteTarget(null)
    } catch (err) {
      if (err instanceof ApiError && err.code === "ASSIGNMENT_HAS_ACTIVE_ATTEMPTS") {
        setDeleteBlocked(deleteTarget)
        setDeleteTarget(null)
      } else if (err instanceof ApiError) {
        toast.error(err.message)
      } else {
        toast.error("Không thể xóa đợt giao bài. Vui lòng thử lại.")
      }
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Đợt giao bài" },
        ]}
        title="Quản lý Đợt giao bài"
        description="Theo dõi tiến độ nộp bài của học sinh và quản lý thời hạn nộp bài"
        actions={
          <Button
            variant="default"
            size="sm"
            className="gap-2 font-semibold"
            onClick={() => setAssignOpen(true)}
          >
            <IconPlus size={16} />
            <span>Giao bài mới</span>
          </Button>
        }
      />

      <Card className="border-border">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <Select
            value={effectiveClassId ?? "all"}
            onValueChange={(v) => {
              setClassId(v === "all" ? null : v)
              setPage(1)
            }}
          >
            <SelectTrigger size="sm" className="w-52">
              <SelectValue placeholder="Lớp" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả lớp</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex rounded-full border border-border p-0.5">
            {[
              { value: "all", label: "Tất cả" },
              { value: "active", label: "Đang mở" },
              { value: "archived", label: "Lưu trữ" },
            ].map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  setStatus(s.value === "all" ? null : s.value)
                  setPage(1)
                }}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
                  status === s.value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card className="border-border p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <EmptyState
          icon={IconChecklist}
          title="Không thể tải danh sách đợt giao bài"
          description={
            assignmentsQuery.error instanceof ApiError
              ? assignmentsQuery.error.message
              : "Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
          }
          action={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => assignmentsQuery.refetch()}
            >
              <IconRefresh size={15} />
              Thử lại
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={IconChecklist}
          title="Không có đợt giao bài nào"
          description="Giao đề thi cho lớp để bắt đầu theo dõi tiến độ học sinh."
          action={
            <Button className="gap-2" onClick={() => setAssignOpen(true)}>
              <IconPlus size={16} /> Giao bài
            </Button>
          }
        />
      ) : (
        <AssignmentListTable
          items={items}
          now={now}
          exportingId={exportingId}
          onOpenExtend={openExtend}
          onExportCsv={exportCsv}
          onToggleArchive={toggleArchive}
          onOpenDelete={setDeleteTarget}
        />
      )}

      {/* Server-side pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground font-mono">
            Trang {meta.page}/{meta.totalPages} · {meta.total} đợt giao
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      )}

      <AssignDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        initialClassId={isValidClassId ? classId : undefined}
      />

      <ExtendDeadlineDialog
        open={!!extendState}
        examTitle={extendState?.target.examTitle}
        defaultDeadline={extendState?.defaultDeadline ?? ""}
        dialogKey={extendState?.target.id ?? "closed"}
        isPending={updateMutation.isPending}
        onClose={() => setExtendState(null)}
        onConfirm={handleExtend}
      />

      <DeleteAssignmentDialog
        open={!!deleteTarget}
        examTitle={deleteTarget?.examTitle}
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <DeleteAssignmentBlockedDialog
        open={!!deleteBlocked}
        examTitle={deleteBlocked?.examTitle}
        viewProgressHref={
          deleteBlocked ? `/teacher/assignments/${deleteBlocked.id}` : undefined
        }
        onClose={() => setDeleteBlocked(null)}
      />
    </div>
  )
}
