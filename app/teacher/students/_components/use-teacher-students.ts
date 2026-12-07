"use client"

import * as React from "react"
import { toast } from "sonner"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useAddStudentsToClassMutation,
  useApproveUserMutation,
  useRegisteredStudentsQuery,
  useUpdateStudentStatusMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-students"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { isGraderModeUser } from "@/lib/api/grading"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import type { RegisteredStudent } from "@/lib/api/users"
import { useAuthStore } from "@/stores/auth.store"
import { STUDENT_PAGE_SIZE, summarizeBulkAssignResult } from "../student-helpers"

export type StudentPageViewMode = "list" | "tracking"

export function useTeacherStudentsState() {
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)
  const [searchInput, setSearchInput] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | UserStatus>("all")
  const [tierFilter, setTierFilter] = React.useState<"all" | AccountTier>("all")
  const [unassignedOnly, setUnassignedOnly] = React.useState(false)
  const [examSoonOnly, setExamSoonOnly] = React.useState(() => {
    if (typeof window === "undefined") return false
    return new URLSearchParams(window.location.search).get("examSoon") === "1"
  })
  const [viewMode, setViewMode] = React.useState<StudentPageViewMode>("list")
  const [page, setPage] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [targetClassId, setTargetClassId] = React.useState("")

  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [trackingTarget, setTrackingTarget] = React.useState<RegisteredStudent | null>(null)

  React.useEffect(() => {
    const nextSearch = searchInput.trim()
    const timer = setTimeout(() => {
      if (nextSearch === search) return
      setSearch(nextSearch)
      setPage(1)
      setSelected(new Set())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, search])

  const studentsQuery = useRegisteredStudentsQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    accountTier:
      ENABLE_PREMIUM_TIERS && tierFilter !== "all" ? tierFilter : undefined,
    search: search || undefined,
    unassigned: unassignedOnly || undefined,
    examSoon: examSoonOnly || undefined,
    page,
    limit: STUDENT_PAGE_SIZE,
  })
  const totalsQuery = useRegisteredStudentsQuery({
    limit: 1,
    includeUpcomingCount: true,
  })
  const pendingQuery = useRegisteredStudentsQuery({ status: "pending", limit: 1 }, !isGrader)
  const unassignedQuery = useRegisteredStudentsQuery({ unassigned: true, limit: 1 }, !isGrader)
  const classesQuery = useClassesQuery()
  const addStudents = useAddStudentsToClassMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()
  const updateStatus = useUpdateStudentStatusMutation()

  const students = studentsQuery.data?.items ?? []
  const meta = studentsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalStudents = totalsQuery.data?.meta?.total ?? 0
  const upcomingExamCount = totalsQuery.data?.meta?.upcomingExamCount ?? 0
  const pendingCount = pendingQuery.data?.meta?.total ?? 0
  const unassignedCount = unassignedQuery.data?.meta?.total ?? 0
  const classes = classesQuery.data ?? []

  const selectedStudents = students.filter((student) => selected.has(student.id))
  const allSelected =
    students.length > 0 && students.every((student) => selected.has(student.id))
  const hasFilters =
    Boolean(search) ||
    unassignedOnly ||
    examSoonOnly ||
    statusFilter !== "all" ||
    (ENABLE_PREMIUM_TIERS && tierFilter !== "all")

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const student of students) next.delete(student.id)
      } else {
        for (const student of students) next.add(student.id)
      }
      return next
    })
  }

  const toggleUnassigned = () => {
    setUnassignedOnly((value) => !value)
    setPage(1)
    setSelected(new Set())
  }

  const toggleExamSoon = () => {
    setExamSoonOnly((value) => !value)
    setPage(1)
    setSelected(new Set())
  }

  const clearFilters = () => {
    setSearchInput("")
    setSearch("")
    setStatusFilter("all")
    setTierFilter("all")
    setUnassignedOnly(false)
    setExamSoonOnly(false)
    setPage(1)
    setSelected(new Set())
  }

  const handleQuickApprove = (id: string, fullName: string, tier: AccountTier) => {
    approveUser.mutate(
      { id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${fullName} (${tier === "premium" ? "Tài khoản Nâng cao" : "Tài khoản Cơ bản"})`
              : `Đã duyệt tài khoản ${fullName}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không duyệt được tài khoản.")),
      }
    )
  }

  const handleToggleTier = (
    id: string,
    fullName: string,
    currentTier?: AccountTier
  ) => {
    const nextTier: AccountTier = currentTier === "premium" ? "free" : "premium"
    updateTier.mutate(
      { id, accountTier: nextTier },
      {
        onSuccess: () =>
          toast.success(
            `Đã chuyển ${fullName} sang ${nextTier === "premium" ? "Tài khoản Nâng cao" : "Tài khoản Cơ bản"}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không đổi được loại tài khoản.")),
      }
    )
  }

  const handleToggleSuspend = (
    id: string,
    fullName: string,
    currentStatus: UserStatus
  ) => {
    const nextStatus: UserStatus = currentStatus === "active" ? "suspended" : "active"
    updateStatus.mutate(
      { id, status: nextStatus },
      {
        onSuccess: () =>
          toast.success(
            nextStatus === "suspended"
              ? `Đã khoá tài khoản ${fullName}`
              : `Đã mở khoá tài khoản ${fullName}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không cập nhật được trạng thái.")),
      }
    )
  }

  const handleAddSelected = async () => {
    if (!targetClassId) {
      toast.error("Chọn lớp cần thêm trước")
      return
    }
    if (selectedStudents.length === 0) return

    let added = 0
    let skipped = 0
    let failed = 0

    for (const student of selectedStudents) {
      try {
        await addStudents.mutateAsync({
          classId: targetClassId,
          email: student.email,
        })
        added += 1
      } catch (error) {
        if (error instanceof ApiError && error.code === "STUDENT_ALREADY_IN_CLASS") {
          skipped += 1
        } else {
          failed += 1
        }
      }
    }

    setSelected(new Set())
    await Promise.all([
      studentsQuery.refetch(),
      totalsQuery.refetch(),
      unassignedQuery.refetch(),
    ])

    const summary = summarizeBulkAssignResult({ added, skipped, failed })
    if (summary.ok) {
      toast.success(summary.title, { description: summary.description })
      return
    }
    toast.error(summary.title, { description: summary.description })
  }

  const refreshAll = () => {
    void studentsQuery.refetch()
    void totalsQuery.refetch()
    if (!isGrader) {
      void pendingQuery.refetch()
      void unassignedQuery.refetch()
    }
  }

  return {
    isGrader,
    searchInput,
    setSearchInput,
    statusFilter,
    setStatusFilter,
    tierFilter,
    setTierFilter,
    unassignedOnly,
    examSoonOnly,
    viewMode,
    setViewMode,
    page,
    setPage,
    selected,
    setSelected,
    targetClassId,
    setTargetClassId,
    rejectTarget,
    setRejectTarget,
    warningsTarget,
    setWarningsTarget,
    deleteTarget,
    setDeleteTarget,
    trackingTarget,
    setTrackingTarget,
    studentsQuery,
    students,
    meta,
    totalPages,
    totalStudents,
    upcomingExamCount,
    pendingCount,
    unassignedCount,
    classes,
    selectedStudents,
    allSelected,
    hasFilters,
    addStudents,
    approveUser,
    updateTier,
    updateStatus,
    toggleOne,
    toggleAll,
    toggleUnassigned,
    toggleExamSoon,
    clearFilters,
    handleQuickApprove,
    handleToggleTier,
    handleToggleSuspend,
    handleAddSelected,
    refreshAll,
  }
}
