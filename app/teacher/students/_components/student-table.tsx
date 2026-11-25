"use client"

import {
  IconAlertTriangle,
  IconCopy,
  IconCrown,
} from "@tabler/icons-react"
import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDateShort } from "@/lib/format"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import type { RegisteredStudent } from "@/lib/api/users"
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
  isApproving: boolean
  isUpdatingTier: boolean
  isUpdatingStatus: boolean
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (next: number) => void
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
  isApproving,
  isUpdatingTier,
  isUpdatingStatus,
  page,
  totalPages,
  totalCount,
  onPageChange,
}: StudentTableProps) {
  return (
    <>
      <Card className="border-border shadow-xs">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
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
                <TableHead>Học sinh</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>
                  {ENABLE_PREMIUM_TIERS ? "Trạng thái & Gói" : "Trạng thái"}
                </TableHead>
                <TableHead>Lớp hiện tại</TableHead>
                <TableHead>Ngày đăng ký</TableHead>
                <TableHead className="w-40 text-right">Thao tác</TableHead>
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
                    data-state={isSelected ? "selected" : undefined}
                  >
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleOne(student.id)}
                        aria-label={`Chọn ${student.fullName}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          fullName={student.fullName}
                          avatarUrl={student.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="truncate font-medium text-foreground">
                              {student.fullName}
                            </p>
                            {student.pendingClassCode && (
                              <Badge
                                variant="outline"
                                className="h-4 px-1.5 font-mono text-[10px]"
                              >
                                Mã lớp: {student.pendingClassCode}
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {student.phone || "Chưa có số điện thoại"}
                          </p>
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
                        {student.email}
                        <IconCopy
                          size={12}
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                        />
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 flex-wrap">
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
                            className="h-5 px-1.5 text-[10px] gap-0.5"
                          >
                            {tier === "premium" && <IconCrown size={10} />}
                            {tier === "premium" ? "PRO" : "FREE"}
                          </Badge>
                        )}
                        {warningsCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenWarnings({
                                id: student.id,
                                fullName: student.fullName,
                                email: student.email,
                              })
                            }
                            className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                            title="Xem lịch sử cảnh cáo"
                          >
                            <IconAlertTriangle size={10} />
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
                    <TableCell className="text-xs text-muted-foreground">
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
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Trang{" "}
            <span className="font-mono font-semibold text-foreground">{page}</span>/
            <span className="font-mono">{totalPages}</span> · {totalCount} học sinh
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
