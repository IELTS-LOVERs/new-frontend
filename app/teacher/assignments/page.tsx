"use client"

import { IconChecklist, IconPlus, IconRefresh } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { TableSkeleton } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { formatApiError } from "@/lib/api/error-messages"
import { AssignmentFilterBar } from "./_components/assignment-filter-bar"
import { AssignmentListTable } from "./_components/assignment-list-table"
import {
  DeleteAssignmentBlockedDialog,
  DeleteAssignmentDialog,
} from "./_components/delete-assignment-dialogs"
import { ExtendDeadlineDialog } from "./_components/extend-deadline-dialog"
import { useTeacherAssignmentsState } from "./_components/use-teacher-assignments-state"

export default function TeacherAssignmentsPage() {
  const s = useTeacherAssignmentsState()

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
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
            className="font-semibold"
            onClick={() => s.setAssignOpen(true)}
          >
            <IconPlus data-icon="inline-start" aria-hidden />
            <span>Giao bài mới</span>
          </Button>
        }
      />

      <AssignmentFilterBar
        classes={s.classes}
        effectiveClassId={s.effectiveClassId}
        status={s.status}
        total={s.meta?.total}
        onClassChange={(next) => {
          s.setClassId(next)
          s.setPage(1)
        }}
        onStatusChange={(next) => {
          s.setStatus(next)
          s.setPage(1)
        }}
      />

      {s.assignmentsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : s.assignmentsQuery.isError ? (
        <EmptyState
          icon={IconChecklist}
          title="Không thể tải danh sách đợt giao bài"
          description={formatApiError(
            s.assignmentsQuery.error,
            "Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
          )}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => s.assignmentsQuery.refetch()}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          }
        />
      ) : s.items.length === 0 ? (
        <EmptyState
          icon={IconChecklist}
          title="Không có đợt giao bài nào"
          description="Giao đề thi cho lớp để bắt đầu theo dõi tiến độ học sinh."
          action={
            <Button
              variant="default"
              size="sm"
              onClick={() => s.setAssignOpen(true)}
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              Giao bài
            </Button>
          }
        />
      ) : (
        <AssignmentListTable
          items={s.items}
          now={s.now}
          exportingId={s.exportingId}
          onOpenExtend={s.openExtend}
          onExportCsv={s.exportCsv}
          onToggleArchive={s.toggleArchive}
          onOpenDelete={s.setDeleteTarget}
        />
      )}

      {s.meta && s.meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="font-mono text-xs text-muted-foreground tabular-nums">
            Trang {s.meta.page}/{s.meta.totalPages} · {s.meta.total} đợt giao
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={s.page <= 1}
              onClick={() => s.setPage(s.page - 1)}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={s.page >= s.meta.totalPages}
              onClick={() => s.setPage(s.page + 1)}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}

      <AssignDialog
        open={s.assignOpen}
        onOpenChange={s.setAssignOpen}
        initialClassId={s.isValidClassId ? s.classId : undefined}
      />

      <ExtendDeadlineDialog
        open={!!s.extendState}
        examTitle={s.extendState?.target.examTitle}
        defaultDeadline={s.extendState?.defaultDeadline ?? ""}
        dialogKey={s.extendState?.target.id ?? "closed"}
        isPending={s.updateMutation.isPending}
        onClose={s.closeExtend}
        onConfirm={s.handleExtend}
      />

      <DeleteAssignmentDialog
        open={!!s.deleteTarget}
        examTitle={s.deleteTarget?.examTitle}
        isPending={s.deleteMutation.isPending}
        onClose={() => s.setDeleteTarget(null)}
        onConfirm={s.handleDelete}
      />

      <DeleteAssignmentBlockedDialog
        open={!!s.deleteBlocked}
        examTitle={s.deleteBlocked?.examTitle}
        viewProgressHref={
          s.deleteBlocked ? `/teacher/assignments/${s.deleteBlocked.id}` : undefined
        }
        onClose={() => s.setDeleteBlocked(null)}
      />
    </div>
  )
}
