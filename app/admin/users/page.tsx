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
  validateAdminPassword,
} from "./user-helpers"

export default function AdminUsersPage() {
  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""))
  const [role, setRole] = useQueryState("role", parseAsString.withDefault("all"))
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [action, setAction] = useQueryState("action", parseAsString.withDefault(""))

  const safePage = Math.max(1, page)

  const [searchInput, setSearchInput] = React.useState(search)
  const [selfCommits, setSelfCommits] = React.useState<string[]>([])
  const [prevSearch, setPrevSearch] = React.useState(search)
  if (prevSearch !== search) {
    setPrevSearch(search)
    const matchIdx = selfCommits.indexOf(search)
    if (matchIdx !== -1) {
      setSelfCommits(selfCommits.slice(matchIdx + 1))
    } else {
      setSearchInput(search)
      if (selfCommits.length > 0) {
        setSelfCommits([])
      }
    }
  }

  const [createOpen, setCreateOpen] = React.useState(() => action === "create")
  const [prevAction, setPrevAction] = React.useState(action)
  if (prevAction !== action) {
    setPrevAction(action)
    if (action === "create") {
      setCreateOpen(true)
    } else if (prevAction === "create") {
      setCreateOpen(false)
    }
  }

  const [resetUser, setResetUser] = React.useState<User | null>(null)
  const [newPassword, setNewPassword] = React.useState("")
  const [suspendUser, setSuspendUser] = React.useState<User | null>(null)
  const [revokeUser, setRevokeUser] = React.useState<User | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      if (trimmed !== search) {
        setSelfCommits((prev) => [...prev.slice(-15), trimmed])
        void setSearch(trimmed || null)
        void setPage(null)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, search, setSearch, setPage])

  const handleCreateOpenChange = (nextOpen: boolean) => {
    setCreateOpen(nextOpen)
    if (!nextOpen && action === "create") {
      void setAction(null)
    }
  }

  const handleQueryClear = () => {
    setSearchInput("")
    if (search || selfCommits.length > 0) {
      setSelfCommits((prev) => [...prev.slice(-15), ""])
      void setSearch(null)
      void setPage(null)
    }
  }

  const handleRoleChange = (nextRole: string) => {
    void setRole(nextRole === "all" ? null : nextRole)
    void setPage(null)
  }

  const handleStatusChange = (nextStatus: string) => {
    void setStatus(nextStatus === "all" ? null : nextStatus)
    void setPage(null)
  }

  const usersQuery = useUsersQuery({
    role: role !== "all" ? (role as UserRole) : undefined,
    status: status !== "all" ? (status as UserStatus) : undefined,
    search: search || undefined,
    page: safePage,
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
    if (!resetUser || resetPassword.isPending) return
    const passwordError = validateAdminPassword(
      newPassword,
      "Mật khẩu mới tối thiểu 8 ký tự"
    )
    if (passwordError) {
      toast.error(passwordError)
      return
    }
    const targetUser = resetUser
    resetPassword.mutate(
      { id: targetUser.id, newPassword },
      {
        onSuccess: () => {
          toast.success(`Đã đặt lại mật khẩu cho ${targetUser.fullName}`, {
            description:
              "Người dùng đã bị đăng xuất khỏi mọi thiết bị và cần đăng nhập lại.",
          })
          setResetUser(null)
          setNewPassword("")
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError ? error.message : "Không đặt lại được mật khẩu."
          ),
      }
    )
  }

  const confirmSuspend = () => {
    if (!suspendUser || updateStatus.isPending) return
    const targetUser = suspendUser
    updateStatus.mutate(
      { id: targetUser.id, status: "suspended" },
      {
        onSuccess: () => {
          toast.success(`Đã khoá tài khoản ${targetUser.fullName}`)
          setSuspendUser(null)
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError ? error.message : "Không khoá được tài khoản."
          ),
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
    if (!revokeUser || revokeSessions.isPending) return
    const targetUser = revokeUser
    revokeSessions.mutate(targetUser.id, {
      onSuccess: (message) => {
        toast.success(
          message || `Đã đăng xuất ${targetUser.fullName} khỏi mọi thiết bị`
        )
        setRevokeUser(null)
      },
      onError: (error) =>
        toast.error(
          error instanceof ApiError ? error.message : "Không đăng xuất được người dùng."
        ),
    })
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        breadcrumbs={[
          { label: "Quản trị", href: "/admin" },
          { label: "Người dùng" },
        ]}
        title="Quản lý người dùng"
        description="Tạo tài khoản giáo viên, phân quyền và quản lý trạng thái tài khoản."
        actions={
          <Button className="gap-2 font-semibold" onClick={() => handleCreateOpenChange(true)}>
            <IconUserPlus size={16} aria-hidden />
            Tạo tài khoản giáo viên
          </Button>
        }
      />

      <UsersStatsCards counts={counts} />

      <UsersFilterBar
        query={searchInput}
        onQueryChange={setSearchInput}
        onQueryClear={handleQueryClear}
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
          page={safePage}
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

      <CreateTeacherDialog open={createOpen} onOpenChange={handleCreateOpenChange} />

      <ResetPasswordDialog
        user={resetUser}
        password={newPassword}
        isPending={resetPassword.isPending}
        onPasswordChange={setNewPassword}
        onRegenerate={() => setNewPassword(randomPassword())}
        onClose={() => {
          setResetUser(null)
          setNewPassword("")
        }}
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
