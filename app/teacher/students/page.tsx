"use client"

import Link from "next/link"
import {
  IconAlertTriangle,
  IconList,
  IconRefresh,
  IconTable,
  IconUser,
  IconUsers,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { StudentFoundationSpreadsheet } from "@/features/students/components/student-foundation-spreadsheet"
import { StudentTrackingEditDialog } from "@/features/students/components/student-tracking-edit-dialog"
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
        title={s.isGrader ? "Học viên trong phạm vi" : "Học viên đã đăng ký"}
        description={
          s.isGrader
            ? "Danh sách học viên được phân công chấm bài (chỉ xem)."
            : ENABLE_PREMIUM_TIERS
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
                <span>{s.isGrader ? "Lớp được phân công" : "Quản lý lớp học"}</span>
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
        readOnly={s.isGrader}
      />

      {s.upcomingExamCount > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)]/45 px-4 py-2.5 text-xs"
        >
          <div className="flex items-center gap-2 text-foreground">
            <IconAlertTriangle
              size={15}
              className="shrink-0 text-[var(--warning)]"
              aria-hidden
            />
            <span>
              Có <strong className="font-mono tabular-nums">{s.upcomingExamCount}</strong> học viên có lịch thi chính thức trong 2 tháng tới.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={s.toggleExamSoon}
            className="h-7 bg-surface text-xs font-medium"
          >
            {s.examSoonOnly ? "Hiện tất cả học viên" : "Lọc danh sách sắp thi"}
          </Button>
        </div>
      )}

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
        examSoonOnly={s.examSoonOnly}
        upcomingExamCount={s.upcomingExamCount}
        onToggleExamSoon={s.toggleExamSoon}
        hasFilters={s.hasFilters}
        onClearFilters={s.clearFilters}
        readOnly={s.isGrader}
      />

      {!s.isGrader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={s.viewMode}
            onValueChange={(val) => {
              if (val === "list" || val === "tracking") s.setViewMode(val)
            }}
            aria-label="Chế độ hiển thị danh sách học viên"
          >
            <ToggleGroupItem value="list" className="gap-1.5 rounded-l-md px-3 text-xs font-medium">
              <IconList size={14} aria-hidden />
              <span>Danh sách tài khoản</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="tracking" className="gap-1.5 rounded-r-md px-3 text-xs font-medium">
              <IconTable size={14} aria-hidden />
              <span>Bảng điểm cột mốc</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}

      {!s.isGrader && (
        <StudentBulkAssignBar
          selectedCount={s.selectedStudents.length}
          classes={s.classes}
          targetClassId={s.targetClassId}
          onTargetClassChange={s.setTargetClassId}
          isPending={s.addStudents.isPending}
          onAddSelected={() => void s.handleAddSelected()}
          onClearSelection={() => s.setSelected(new Set())}
        />
      )}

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
      ) : !s.isGrader && s.viewMode === "tracking" ? (
        <div className="flex flex-col gap-4">
          <StudentFoundationSpreadsheet students={s.students} />
          {s.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground tabular-nums">
                Trang{" "}
                <span className="font-mono font-semibold text-foreground">{s.page}</span>/
                <span className="font-mono">{s.totalPages}</span> ·{" "}
                <span className="font-mono">{s.meta?.total ?? 0}</span> học sinh
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={s.page <= 1}
                  onClick={() => {
                    s.setSelected(new Set())
                    s.setPage(Math.max(1, s.page - 1))
                  }}
                >
                  Trang trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={s.page >= s.totalPages}
                  onClick={() => {
                    s.setSelected(new Set())
                    s.setPage(Math.min(s.totalPages, s.page + 1))
                  }}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </div>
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
          onOpenTracking={s.setTrackingTarget}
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
          readOnly={s.isGrader}
        />
      )}

      {!s.isGrader && (
        <>
          {s.trackingTarget && (
            <StudentTrackingEditDialog
              open={Boolean(s.trackingTarget)}
              onOpenChange={(open) => !open && s.setTrackingTarget(null)}
              student={s.trackingTarget}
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
        </>
      )}
    </div>
  )
}
