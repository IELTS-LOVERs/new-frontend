"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import {
  useDeleteAssignmentMutation,
  useTeacherAssignmentsQuery,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"
import { useClassesQuery } from "@/hooks/use-classes"
import { exportAssignmentCsvApi } from "@/lib/api/assignments"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { AssignmentStatus, AssignmentSummary } from "@/lib/api/types"
import {
  formatDefaultExtendDeadline,
  parseExtendDeadlineIso,
} from "../assignment-helpers"

const PAGE_SIZE = 20

export function useTeacherAssignmentsState() {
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

  const [now, setNow] = React.useState(0)
  React.useEffect(() => {
    const immediate = setTimeout(() => setNow(Date.now()), 0)
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => {
      clearTimeout(immediate)
      clearInterval(t)
    }
  }, [])

  const classesQuery = useClassesQuery()
  const classes = classesQuery.data ?? []
  const isValidClassId = classId !== "all" && classes.some((c) => c.id === classId)
  const effectiveClassId =
    classId === "all"
      ? undefined
      : classesQuery.data
        ? isValidClassId
          ? classId
          : undefined
        : classesQuery.isLoading
          ? undefined
          : classId

  const assignmentsQuery = useTeacherAssignmentsQuery({
    classId: effectiveClassId,
    status: status === "all" ? undefined : (status as AssignmentStatus),
    page,
    limit: PAGE_SIZE,
  })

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
      toast.error(formatApiError(err, "Không thể xuất file CSV. Vui lòng thử lại."))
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
      toast.error(formatApiError(err, "Không thể cập nhật trạng thái. Vui lòng thử lại."))
    }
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
      toast.success("Đã gia hạn hạn nộp")
      setExtendState(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gia hạn. Vui lòng thử lại."))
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
      } else {
        toast.error(formatApiError(err, "Không thể xóa đợt giao bài. Vui lòng thử lại."))
      }
    }
  }

  return {
    classId,
    setClassId,
    status,
    setStatus,
    page,
    setPage,
    assignOpen,
    setAssignOpen,
    now,
    classes,
    isValidClassId,
    effectiveClassId,
    assignmentsQuery,
    items: assignmentsQuery.data?.items ?? [],
    meta: assignmentsQuery.data?.meta,
    updateMutation,
    deleteMutation,
    extendState,
    openExtend: (a: AssignmentSummary) =>
      setExtendState({
        target: a,
        defaultDeadline: formatDefaultExtendDeadline(a.deadline),
      }),
    closeExtend: () => setExtendState(null),
    deleteTarget,
    setDeleteTarget,
    deleteBlocked,
    setDeleteBlocked,
    exportingId,
    exportCsv,
    toggleArchive,
    handleExtend,
    handleDelete,
  }
}
