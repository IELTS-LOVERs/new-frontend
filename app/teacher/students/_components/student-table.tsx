"use client"

import { IconAlertTriangle, IconCopy, IconCrown } from "@tabler/icons-react"
import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { computeExamAlertDisplay } from "@/features/students/lib/milestone-helpers"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import type { RegisteredStudent } from "@/lib/api/users"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDateShort } from "@/lib/format"
import { STUDENT_STATUS_LABEL } from "../student-helpers"
import { StudentRowActions } from "./student-row-actions"

export interface StudentTableProps {
  students: RegisteredStudent[]
  selectedIds: Set<string>
  selectedOnPageCount: number
  allSelected: boolean
  onToggleAll: () => void
  onToggleOne: (id: string) => void
  onCopyEmail: (email: string) => void
  onQuickApprove: (id: string, fullName: string, tier: AccountTier) => void
  onToggleTier: (id: string, fullName: string, currentTier?: AccountTier) => void
  onToggleSuspend: (id: string, fullName: string, currentStatus: UserStatus) => void
  onOpenReject: (user: LifecycleTargetUser) => void
  onOpenWarnings: (user: LifecycleTargetUser) => void
  onOpenDelete: (user: LifecycleTargetUser) => void
  onOpenTracking?: (student: RegisteredStudent) => void
  isApproving: boolean
  isUpdatingTier: boolean
  isUpdatingStatus: boolean
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (next: number) => void
  readOnly?: boolean
}

export function StudentTable({
  students,
  selectedIds,
  selectedOnPageCount,
  allSelected,
  onToggleAll,
  onToggleOne,
  onCopyEmail,
  onQuickApprove,
  onToggleTier,
  onToggleSuspend,
  onOpenReject,
  onOpenWarnings,
  onOpenDelete,
  onOpenTracking,
  isApproving,
  isUpdatingTier,
  isUpdatingStatus,
  page,
  totalPages,
  totalCount,
  onPageChange,
  readOnly = false,
}: StudentTableProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
        <Table>
          <TableHeader>
            <TableRow>
              {!readOnly && (
                <TableHead className="w-10">
                  <Checkbox
                    checked={
                      allSelected
                        ? true
                        : selectedOnPageCount > 0
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={onToggleAll}
                    aria-label="Chọn tất cả học sinh trên trang"
                  />
                </TableHead>
              )}
              <TableHead>Học sinh</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>
                {ENABLE_PREMIUM_TIERS ? "Trạng thái & Tài khoản" : "Trạng thái"}
              </TableHead>
              <TableHead>Lớp hiện tại</TableHead>
              <TableHead>Ngày đăng ký</TableHead>
              <TableHead className="w-44 text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((student) => {
              const isSelected = selectedIds.has(student.id)
              const warningsCount = student.warningCount ?? 0
              const tier = student.accountTier ?? "free"
              return (
                <TableRow
                  key={student.id}
                  data-state={!readOnly && isSelected ? "selected" : undefined}
                >
                  {!readOnly && (
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleOne(student.id)}
                        aria-label={`Chọn ${student.fullName}`}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        fullName={student.fullName}
                        avatarUrl={student.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate font-medium text-foreground">
                            {student.fullName}
                          </p>
                          {student.classLevelLabel && (
                            <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                              {student.classLevelLabel}
                            </Badge>
                          )}
                          {(() => {
                            const examAlert = computeExamAlertDisplay(
                              student.examDate,
                              student.daysToExam
                            )
                            if (!examAlert.isUpcoming || !examAlert.badgeText) return null
                            return (
                              <Badge
                                variant={examAlert.isUrgent ? "overdue" : "warning"}
                                className="h-4 gap-0.5 px-1.5 text-[10px] font-semibold tabular-nums"
                              >
                                <IconAlertTriangle size={10} aria-hidden />
                                <span>{examAlert.badgeText}</span>
                              </Badge>
                            )
                          })()}
                          {student.pendingClassCode && (
                            <Badge
                              variant="outline"
                              className="h-4 px-1.5 font-mono text-[10px] tabular-nums"
                            >
                              Mã lớp: {student.pendingClassCode}
                            </Badge>
                          )}
                        </div>
                        {!readOnly && (
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {student.phone || "Chưa có số điện thoại"}
                            {student.parentPhone ? ` · PH: ${student.parentPhone}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => onCopyEmail(student.email)}
                      className="group flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
                      title="Bấm để sao chép email"
                    >
                      <span>{student.email}</span>
                      <IconCopy
                        size={12}
                        className="opacity-0 transition-opacity group-hover:opacity-100"
                        aria-hidden
                      />
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          student.status === "active"
                            ? "success"
                            : student.status === "pending"
                              ? "warning"
                              : student.status === "suspended" ||
                                  student.status === "rejected"
                                ? "destructive"
                                : "neutral"
                        }
                        withDot
                        className="text-[10px]"
                      >
                        {STUDENT_STATUS_LABEL[student.status] ?? student.status}
                      </Badge>
                      {ENABLE_PREMIUM_TIERS && student.status !== "pending" && (
                        <Badge
                          variant={tier === "premium" ? "default" : "outline"}
                          className="h-5 gap-0.5 px-1.5 text-[10px]"
                        >
                          {tier === "premium" && <IconCrown size={10} aria-hidden />}
                          {tier === "premium" ? "Nâng cao" : "Cơ bản"}
                        </Badge>
                      )}
                      {!readOnly && warningsCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenWarnings({
                              id: student.id,
                              fullName: student.fullName,
                              email: student.email,
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-0.5 rounded-md border border-[var(--warning-border)] bg-[var(--warning-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--warning)] tabular-nums transition-opacity hover:opacity-90"
                          title="Xem lịch sử cảnh cáo"
                        >
                          <IconAlertTriangle size={10} aria-hidden />
                          {warningsCount}
                        </button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {student.classes.length === 0 ? (
                      <Badge variant="warning" withDot>
                        Chưa vào lớp
                      </Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {student.classes.map((cls) => (
                          <Badge
                            key={cls.id}
                            variant="neutral"
                            title={`Mã lớp ${cls.code}`}
                          >
                            {cls.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDateShort(student.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <StudentRowActions
                      student={student}
                      warningsCount={warningsCount}
                      tier={tier}
                      isApproving={isApproving}
                      isUpdatingTier={isUpdatingTier}
                      isUpdatingStatus={isUpdatingStatus}
                      onQuickApprove={onQuickApprove}
                      onToggleTier={onToggleTier}
                      onToggleSuspend={onToggleSuspend}
                      onOpenReject={onOpenReject}
                      onOpenWarnings={onOpenWarnings}
                      onOpenDelete={onOpenDelete}
                      onOpenTracking={onOpenTracking}
                      readOnly={readOnly}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground tabular-nums">
            Trang{" "}
            <span className="font-mono font-semibold text-foreground">{page}</span>/
            <span className="font-mono">{totalPages}</span> ·{" "}
            <span className="font-mono">{totalCount}</span> học sinh
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
