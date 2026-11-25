"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import {
  useApproveUserMutation,
  useResetUserPasswordMutation,
  useRevokeUserSessionsMutation,
  useUpdateUserStatusMutation,
  useUpdateUserTierMutation,
  useUsersQuery,
} from "@/hooks/use-admin"
import { ApiError } from "@/lib/api/client"
import type { AccountTier, User, UserRole, UserStatus } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { IconUser, IconUserPlus } from "@tabler/icons-react"
import { CreateTeacherDialog } from "./_components/create-teacher-dialog"
import { ResetPasswordDialog } from "./_components/reset-password-dialog"
import {
  RevokeSessionsDialog,
  SuspendUserDialog,
} from "./_components/user-status-dialogs"
import { UsersFilterBar } from "./_components/users-filter-bar"
import { UsersStatsCards } from "./_components/users-stats-cards"
import { UsersTable } from "./_components/users-table"
import {
  computeAdminUserCounts,
  PAGE_SIZE,
  randomPassword,
} from "./user-helpers"

export default function AdminUsersPage() {
  const [query, setQuery] = React.useState("")
  const [role, setRole] = useQueryState("role", parseAsString.withDefault("all"))
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const [createOpen, setCreateOpen] = React.useState(false)
  const [resetUser, setResetUser] = React.useState<User | null>(null)
  const [newPassword, setNewPassword] = React.useState("")
  const [suspendUser, setSuspendUser] = React.useState<User | null>(null)
  const [revokeUser, setRevokeUser] = React.useState<User | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)

  // Debounce ô tìm kiếm; chỉ reset trang khi từ khoá thực sự thay đổi
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  React.useEffect(() => {
    if (query === debouncedQuery) return
    const t = setTimeout(() => {
      setDebouncedQuery(query)
      setPage(null)
    }, 300)
    return () => clearTimeout(t)
  }, [query, debouncedQuery, setPage])

  const handleRoleChange = (nextRole: string) => {
    setRole(nextRole === "all" ? null : nextRole)
    setPage(null)
  }

  const handleStatusChange = (nextStatus: string) => {
    setStatus(nextStatus === "all" ? null : nextStatus)
    setPage(null)
  }

  const usersQuery = useUsersQuery({
    role: role !== "all" ? (role as UserRole) : undefined,
    status: status !== "all" ? (status as UserStatus) : undefined,
    search: debouncedQuery || undefined,
    page,
    limit: PAGE_SIZE,
  })
  const updateStatus = useUpdateUserStatusMutation()
  const resetPassword = useResetUserPasswordMutation()
  const revokeSessions = useRevokeUserSessionsMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()

  const filtered = usersQuery.data?.items ?? []
  const meta = usersQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalUsers = meta?.total ?? filtered.length
  const counts = computeAdminUserCounts(meta?.summary, meta?.total, filtered)

  const handleQuickApprove = (u: User, tier: AccountTier) => {
    approveUser.mutate(
      { id: u.id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${u.fullName} (${tier === "premium" ? "Premium" : "Free"})`
              : `Đã duyệt tài khoản ${u.fullName}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không duyệt được tài khoản."),
      }
    )
  }

  const handleToggleTier = (u: User) => {
    const nextTier: AccountTier = u.accountTier === "premium" ? "free" : "premium"
    updateTier.mutate(
      { id: u.id, accountTier: nextTier },
      {
        onSuccess: () =>
          toast.success(
            `Đã chuyển ${u.fullName} sang gói ${nextTier === "premium" ? "Premium" : "Free"}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không đổi được gói."),
      }
    )
  }

  const handleReset = (user: User) => {
    setResetUser(user)
    setNewPassword(randomPassword())
  }

  const confirmReset = () => {
    if (!resetUser) return
    resetPassword.mutate(
      { id: resetUser.id, newPassword },
      {
        onSuccess: () => {
          toast.success(`Đã đặt lại mật khẩu cho ${resetUser.fullName}`)
          setResetUser(null)
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không đặt lại được mật khẩu."),
      }
    )
  }

  const confirmSuspend = () => {
    if (!suspendUser) return
    updateStatus.mutate(
      { id: suspendUser.id, status: "suspended" },
      {
        onSuccess: () => {
          toast.success(`Đã khoá tài khoản ${suspendUser.fullName}`)
          setSuspendUser(null)
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không khoá được tài khoản."),
      }
    )
  }

  const activateUser = (u: User) => {
    updateStatus.mutate(
      { id: u.id, status: "active" },
      {
        onSuccess: () => toast.success(`Đã kích hoạt lại ${u.fullName}`),
        onError: (error) =>
          toast.error(
            error instanceof ApiError ? error.message : "Không kích hoạt được tài khoản."
          ),
      }
    )
  }

  const confirmRevokeSessions = () => {
    if (!revokeUser) return
    revokeSessions.mutate(revokeUser.id, {
      onSuccess: (message) => {
        toast.success(message || `Đã đăng xuất ${revokeUser.fullName} khỏi mọi thiết bị`)
        setRevokeUser(null)
      },
      onError: (error) =>
        toast.error(
          error instanceof ApiError ? error.message : "Không đăng xuất được người dùng."
        ),
    })
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Quản trị" }, { label: "Người dùng" }]}
        title="Quản lý người dùng"
        description="Tạo tài khoản giáo viên, phân quyền và quản lý trạng thái tài khoản."
        actions={
          <Button className="gap-2 font-semibold" onClick={() => setCreateOpen(true)}>
            <IconUserPlus size={16} />
            Tạo tài khoản giáo viên
          </Button>
        }
      />

      <UsersStatsCards counts={counts} />

      <UsersFilterBar
        query={query}
        onQueryChange={setQuery}
        role={role}
        onRoleChange={handleRoleChange}
        status={status}
        onStatusChange={handleStatusChange}
        pendingCount={counts.pending}
      />

      {usersQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : usersQuery.isError ? (
        <QueryError error={usersQuery.error} onRetry={() => usersQuery.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={IconUser}
          title="Không tìm thấy người dùng"
          description="Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
        />
      ) : (
        <UsersTable
          users={filtered}
          page={page}
          totalPages={totalPages}
          totalUsers={totalUsers}
          isApprovePending={approveUser.isPending}
          isTierPending={updateTier.isPending}
          isStatusPending={updateStatus.isPending}
          onPageChange={setPage}
          onQuickApprove={handleQuickApprove}
          onToggleTier={handleToggleTier}
          onOpenWarnings={setWarningsTarget}
          onOpenResetPassword={handleReset}
          onOpenRevokeSessions={setRevokeUser}
          onOpenSuspend={setSuspendUser}
          onActivate={activateUser}
          onOpenReject={setRejectTarget}
          onOpenDelete={setDeleteTarget}
        />
      )}

      <CreateTeacherDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ResetPasswordDialog
        user={resetUser}
        password={newPassword}
        isPending={resetPassword.isPending}
        onClose={() => setResetUser(null)}
        onConfirm={confirmReset}
      />

      <SuspendUserDialog
        user={suspendUser}
        isPending={updateStatus.isPending}
        onClose={() => setSuspendUser(null)}
        onConfirm={confirmSuspend}
      />

      <RevokeSessionsDialog
        user={revokeUser}
        isPending={revokeSessions.isPending}
        onClose={() => setRevokeUser(null)}
        onConfirm={confirmRevokeSessions}
      />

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
