"use client"

import Link from "next/link"
import { IconRefresh, IconUser, IconUsers } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { StudentBulkAssignBar } from "./_components/student-bulk-assign-bar"
import { StudentFilterToolbar } from "./_components/student-filter-toolbar"
import { StudentKpiCards } from "./_components/student-kpi-cards"
import { StudentTable } from "./_components/student-table"
import { useTeacherStudentsState } from "./_components/use-teacher-students"
import { copyTextToClipboard } from "./student-helpers"

export default function TeacherStudentsPage() {
  const s = useTeacherStudentsState()

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Học viên" }]}
        title="Học viên đã đăng ký"
        description={
          ENABLE_PREMIUM_TIERS
            ? "Duyệt tài khoản mới, phân loại Cơ bản/Nâng cao, gửi cảnh cáo và thêm học viên vào lớp."
            : "Duyệt tài khoản mới, gửi cảnh cáo và thêm học viên vào lớp."
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={s.refreshAll}
              disabled={s.studentsQuery.isFetching}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Làm mới</span>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/teacher/classes">
                <IconUser data-icon="inline-start" aria-hidden />
                <span>Quản lý lớp học</span>
              </Link>
            </Button>
          </div>
        }
      />

      <StudentKpiCards
        totalStudents={s.totalStudents}
        pendingCount={s.pendingCount}
        unassignedCount={s.unassignedCount}
        classesCount={s.classes.length}
      />

      <StudentFilterToolbar
        searchInput={s.searchInput}
        onSearchInputChange={s.setSearchInput}
        statusFilter={s.statusFilter}
        onStatusFilterChange={(nextStatus) => {
          s.setStatusFilter(nextStatus)
          s.setPage(1)
          s.setSelected(new Set())
        }}
        pendingCount={s.pendingCount}
        tierFilter={s.tierFilter}
        onTierFilterChange={(nextTier) => {
          s.setTierFilter(nextTier)
          s.setPage(1)
        }}
        unassignedOnly={s.unassignedOnly}
        onToggleUnassigned={s.toggleUnassigned}
        hasFilters={s.hasFilters}
        onClearFilters={s.clearFilters}
      />

      <StudentBulkAssignBar
        selectedCount={s.selectedStudents.length}
        classes={s.classes}
        targetClassId={s.targetClassId}
        onTargetClassChange={s.setTargetClassId}
        isPending={s.addStudents.isPending}
        onAddSelected={() => void s.handleAddSelected()}
        onClearSelection={() => s.setSelected(new Set())}
      />

      {s.studentsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : s.studentsQuery.isError ? (
        <QueryError
          error={s.studentsQuery.error}
          fallbackMessage="Không tải được danh sách học sinh. Vui lòng thử lại sau."
          onRetry={() => void s.studentsQuery.refetch()}
        />
      ) : s.students.length === 0 ? (
        <EmptyState
          icon={IconUsers}
          title={
            s.totalStudents === 0
              ? "Chưa có học sinh nào đăng ký"
              : "Không tìm thấy học sinh phù hợp"
          }
          description={
            s.totalStudents === 0
              ? "Khi học sinh tạo tài khoản trên web, các bạn sẽ xuất hiện ở đây để bạn thêm vào lớp."
              : "Thử đổi từ khoá tìm kiếm hoặc bỏ bộ lọc 'chưa vào lớp'."
          }
          action={
            s.hasFilters ? (
              <Button variant="outline" size="sm" onClick={s.clearFilters}>
                Xoá bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <StudentTable
          students={s.students}
          selectedIds={s.selected}
          selectedOnPageCount={s.selectedStudents.length}
          allSelected={s.allSelected}
          onToggleAll={s.toggleAll}
          onToggleOne={s.toggleOne}
          onCopyEmail={(email) => copyTextToClipboard(email, "Đã sao chép email")}
          onQuickApprove={s.handleQuickApprove}
          onToggleTier={s.handleToggleTier}
          onToggleSuspend={s.handleToggleSuspend}
          onOpenReject={s.setRejectTarget}
          onOpenWarnings={s.setWarningsTarget}
          onOpenDelete={s.setDeleteTarget}
          isApproving={s.approveUser.isPending}
          isUpdatingTier={s.updateTier.isPending}
          isUpdatingStatus={s.updateStatus.isPending}
          page={s.page}
          totalPages={s.totalPages}
          totalCount={s.meta?.total ?? 0}
          onPageChange={(next) => {
            s.setSelected(new Set())
            s.setPage(next)
          }}
        />
      )}

      <RejectUserDialog
        user={s.rejectTarget}
        onOpenChange={(open) => !open && s.setRejectTarget(null)}
      />
      <StudentWarningsDialog
        student={s.warningsTarget}
        onOpenChange={(open) => !open && s.setWarningsTarget(null)}
      />
      <DeleteUserAlertDialog
        user={s.deleteTarget}
        onOpenChange={(open) => !open && s.setDeleteTarget(null)}
      />
    </div>
  )
}
