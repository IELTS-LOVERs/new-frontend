"use client"

import * as React from "react"
import Link from "next/link"
import { IconRefresh, IconUser, IconUsers } from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { TableSkeleton } from "@/components/shared/query-states"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ApiError } from "@/lib/api/client"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useAddStudentsToClassMutation,
  useApproveUserMutation,
  useRegisteredStudentsQuery,
  useUpdateStudentStatusMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-students"
import {
  STUDENT_PAGE_SIZE,
  copyTextToClipboard,
  summarizeBulkAssignResult,
} from "./student-helpers"
import { StudentBulkAssignBar } from "./_components/student-bulk-assign-bar"
import { StudentFilterToolbar } from "./_components/student-filter-toolbar"
import { StudentKpiCards } from "./_components/student-kpi-cards"
import { StudentTable } from "./_components/student-table"

/**
 * Danh sách học sinh đã tự đăng ký trên web.
 *
 * Giáo viên dùng trang này để duyệt tài khoản chờ, phân hạng Free/Premium,
 * gửi cảnh cáo, khoá/xoá hoặc thêm nhanh học viên vào lớp của mình.
 */
export default function TeacherStudentsPage() {
  const [searchInput, setSearchInput] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | UserStatus>("all")
  const [tierFilter, setTierFilter] = React.useState<"all" | AccountTier>("all")
  const [unassignedOnly, setUnassignedOnly] = React.useState(false)
  const [page, setPage] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [targetClassId, setTargetClassId] = React.useState("")

  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)

  // Gõ tìm kiếm → chờ 300ms rồi mới gọi API và quay về trang 1.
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
    page,
    limit: STUDENT_PAGE_SIZE,
  })
  // Truy vấn nhẹ chỉ để lấy số liệu tổng quan.
  const totalsQuery = useRegisteredStudentsQuery({ limit: 1 })
  const pendingQuery = useRegisteredStudentsQuery({ status: "pending", limit: 1 })
  const unassignedQuery = useRegisteredStudentsQuery({ unassigned: true, limit: 1 })
  const classesQuery = useClassesQuery()
  const addStudents = useAddStudentsToClassMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()
  const updateStatus = useUpdateStudentStatusMutation()

  const students = studentsQuery.data?.items ?? []
  const meta = studentsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalStudents = totalsQuery.data?.meta?.total ?? 0
  const pendingCount = pendingQuery.data?.meta?.total ?? 0
  const unassignedCount = unassignedQuery.data?.meta?.total ?? 0
  const classes = classesQuery.data ?? []

  const selectedStudents = students.filter((student) => selected.has(student.id))
  const allSelected =
    students.length > 0 && students.every((student) => selected.has(student.id))
  const hasFilters =
    Boolean(search) ||
    unassignedOnly ||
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

  const clearFilters = () => {
    setSearchInput("")
    setSearch("")
    setStatusFilter("all")
    setTierFilter("all")
    setUnassignedOnly(false)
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
              ? `Đã duyệt ${fullName} (${tier === "premium" ? "Premium" : "Free"})`
              : `Đã duyệt tài khoản ${fullName}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không duyệt được tài khoản."),
      }
    )
  }

  const handleToggleTier = (id: string, fullName: string, currentTier?: AccountTier) => {
    const nextTier: AccountTier = currentTier === "premium" ? "free" : "premium"
    updateTier.mutate(
      { id, accountTier: nextTier },
      {
        onSuccess: () =>
          toast.success(
            `Đã chuyển ${fullName} sang gói ${nextTier === "premium" ? "Premium" : "Free"}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không đổi được gói tài khoản."),
      }
    )
  }

  const handleToggleSuspend = (id: string, fullName: string, currentStatus: UserStatus) => {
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
          toast.error(
            err instanceof ApiError ? err.message : "Không cập nhật được trạng thái."
          ),
      }
    )
  }

  const goToPage = (next: number) => {
    setSelected(new Set())
    setPage(next)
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

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Học viên" }]}
        title="Học viên đã đăng ký"
        description={
          ENABLE_PREMIUM_TIERS
            ? "Duyệt tài khoản mới, phân gói Free/Premium, gửi cảnh cáo và thêm học viên vào lớp."
            : "Duyệt tài khoản mới, gửi cảnh cáo và thêm học viên vào lớp."
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              onClick={() => {
                void studentsQuery.refetch()
                void totalsQuery.refetch()
                void pendingQuery.refetch()
                void unassignedQuery.refetch()
              }}
              disabled={studentsQuery.isFetching}
            >
              <IconRefresh size={14} /> Làm mới
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs font-medium">
              <Link href="/teacher/classes">
                <IconUser size={14} /> Quản lý lớp học
              </Link>
            </Button>
          </>
        }
      />

      <StudentKpiCards
        totalStudents={totalStudents}
        pendingCount={pendingCount}
        unassignedCount={unassignedCount}
        classesCount={classes.length}
      />

      <StudentFilterToolbar
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        statusFilter={statusFilter}
        onStatusFilterChange={(nextStatus) => {
          setStatusFilter(nextStatus)
          setPage(1)
          setSelected(new Set())
        }}
        pendingCount={pendingCount}
        tierFilter={tierFilter}
        onTierFilterChange={(nextTier) => {
          setTierFilter(nextTier)
          setPage(1)
        }}
        unassignedOnly={unassignedOnly}
        onToggleUnassigned={toggleUnassigned}
        hasFilters={hasFilters}
        onClearFilters={clearFilters}
      />

      <StudentBulkAssignBar
        selectedCount={selectedStudents.length}
        classes={classes}
        targetClassId={targetClassId}
        onTargetClassChange={setTargetClassId}
        isPending={addStudents.isPending}
        onAddSelected={() => void handleAddSelected()}
        onClearSelection={() => setSelected(new Set())}
      />

      {studentsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : studentsQuery.isError ? (
        <Card className="border-destructive/30 bg-card p-8 text-center">
          <p className="text-sm font-semibold text-destructive">
            Không tải được danh sách học sinh
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {studentsQuery.error instanceof ApiError
              ? studentsQuery.error.message
              : "Vui lòng thử lại sau."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 gap-1.5 text-xs"
            onClick={() => void studentsQuery.refetch()}
          >
            <IconRefresh size={14} /> Thử lại
          </Button>
        </Card>
      ) : students.length === 0 ? (
        <EmptyState
          icon={IconUsers}
          title={
            totalStudents === 0
              ? "Chưa có học sinh nào đăng ký"
              : "Không tìm thấy học sinh phù hợp"
          }
          description={
            totalStudents === 0
              ? "Khi học sinh tạo tài khoản trên web, các bạn sẽ xuất hiện ở đây để bạn thêm vào lớp."
              : "Thử đổi từ khoá tìm kiếm hoặc bỏ bộ lọc 'chưa vào lớp'."
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" className="text-xs" onClick={clearFilters}>
                Xoá bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <StudentTable
          students={students}
          selectedIds={selected}
          selectedOnPageCount={selectedStudents.length}
          allSelected={allSelected}
          onToggleAll={toggleAll}
          onToggleOne={toggleOne}
          onCopyEmail={(email) => copyTextToClipboard(email, "Đã sao chép email")}
          onQuickApprove={handleQuickApprove}
          onToggleTier={handleToggleTier}
          onToggleSuspend={handleToggleSuspend}
          onOpenReject={setRejectTarget}
          onOpenWarnings={setWarningsTarget}
          onOpenDelete={setDeleteTarget}
          isApproving={approveUser.isPending}
          isUpdatingTier={updateTier.isPending}
          isUpdatingStatus={updateStatus.isPending}
          page={page}
          totalPages={totalPages}
          totalCount={meta?.total ?? 0}
          onPageChange={goToPage}
        />
      )}

      <RejectUserDialog
        user={rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      />
      <StudentWarningsDialog
        student={warningsTarget}
        onOpenChange={(open) => !open && setWarningsTarget(null)}
      />
      <DeleteUserAlertDialog
        user={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      />
    </div>
  )
}
