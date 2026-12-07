"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import { useUsersQuery } from "@/hooks/use-admin"
import type { UserRole, UserStatus } from "@/lib/api/types"
import { IconUser, IconUserPlus } from "@tabler/icons-react"
import { CreateTeacherDialog } from "./_components/create-teacher-dialog"
import { ResetPasswordDialog } from "./_components/reset-password-dialog"
import { TeacherPermissionDialog } from "./_components/teacher-permission-dialog"
import { useAdminUsersActions } from "./_components/use-admin-users-actions"
import { RevokeSessionsDialog, SuspendUserDialog } from "./_components/user-status-dialogs"
import { UsersFilterBar, type QuickUserTab } from "./_components/users-filter-bar"
import { UsersStatsCards } from "./_components/users-stats-cards"
import { UsersTable } from "./_components/users-table"
import { computeAdminUserCounts, PAGE_SIZE, randomPassword } from "./user-helpers"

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
      if (selfCommits.length > 0) setSelfCommits([])
    }
  }

  const [createOpen, setCreateOpen] = React.useState(() => action === "create")
  const [prevAction, setPrevAction] = React.useState(action)
  if (prevAction !== action) {
    setPrevAction(action)
    if (action === "create") setCreateOpen(true)
    else if (prevAction === "create") setCreateOpen(false)
  }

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
    if (!nextOpen && action === "create") void setAction(null)
  }

  const handleQueryClear = () => {
    setSearchInput("")
    if (search || selfCommits.length > 0) {
      setSelfCommits((prev) => [...prev.slice(-15), ""])
      void setSearch(null)
      void setPage(null)
    }
  }

  const handleQuickTabChange = (tab: QuickUserTab) => {
    if (tab === "all") {
      void setRole(null)
      void setStatus(null)
    } else if (tab === "pending" || tab === "suspended") {
      void setRole(null)
      void setStatus(tab)
    } else {
      void setRole(tab)
      void setStatus(null)
    }
    void setPage(null)
  }

  const handleClearFilters = () => {
    handleQueryClear()
    void setRole(null)
    void setStatus(null)
    void setPage(null)
  }

  const usersQuery = useUsersQuery({
    role: role !== "all" ? (role as UserRole) : undefined,
    status: status !== "all" ? (status as UserStatus) : undefined,
    search: search || undefined,
    page: safePage,
    limit: PAGE_SIZE,
  })
  const actions = useAdminUsersActions()

  const filtered = usersQuery.data?.items ?? []
  const meta = usersQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalUsers = meta?.total ?? filtered.length
  const counts = computeAdminUserCounts(meta?.summary, meta?.total, filtered)

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Quản trị", href: "/admin" }, { label: "Quản lý người dùng" }]}
        title="Quản lý người dùng"
        description="Tạo tài khoản giáo viên, phân quyền và quản lý trạng thái tài khoản."
        actions={
          <Button
            variant="default"
            size="sm"
            className="font-semibold"
            onClick={() => handleCreateOpenChange(true)}
          >
            <IconUserPlus data-icon="inline-start" aria-hidden />
            <span>Tạo tài khoản giáo viên</span>
          </Button>
        }
      />

      <UsersStatsCards counts={counts} activeCount={meta?.summary?.byStatus.active} />

      <UsersFilterBar
        query={searchInput}
        onQueryChange={setSearchInput}
        onQueryClear={handleQueryClear}
        role={role}
        onRoleChange={(next) => {
          void setRole(next === "all" ? null : next)
          void setPage(null)
        }}
        status={status}
        onStatusChange={(next) => {
          void setStatus(next === "all" ? null : next)
          void setPage(null)
        }}
        onQuickTabChange={handleQuickTabChange}
        onClearFilters={handleClearFilters}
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
          isApprovePending={actions.isApprovePending}
          isTierPending={actions.isTierPending}
          isStatusPending={actions.isStatusPending}
          onPageChange={setPage}
          onQuickApprove={actions.handleQuickApprove}
          onToggleTier={actions.handleToggleTier}
          onOpenWarnings={actions.setWarningsTarget}
          onOpenTeacherPermission={actions.setPermissionTeacher}
          onOpenResetPassword={actions.handleReset}
          onOpenRevokeSessions={actions.setRevokeUser}
          onOpenSuspend={actions.setSuspendUser}
          onActivate={actions.activateUser}
          onOpenReject={actions.setRejectTarget}
          onOpenDelete={actions.setDeleteTarget}
        />
      )}

      <CreateTeacherDialog open={createOpen} onOpenChange={handleCreateOpenChange} />
      <ResetPasswordDialog
        user={actions.resetUser}
        password={actions.newPassword}
        isPending={actions.isResetPending}
        onPasswordChange={actions.setNewPassword}
        onRegenerate={() => actions.setNewPassword(randomPassword())}
        onClose={() => {
          actions.setResetUser(null)
          actions.setNewPassword("")
        }}
        onConfirm={actions.confirmReset}
      />
      <SuspendUserDialog
        user={actions.suspendUser}
        isPending={actions.isStatusPending}
        onClose={() => actions.setSuspendUser(null)}
        onConfirm={actions.confirmSuspend}
      />
      <RevokeSessionsDialog
        user={actions.revokeUser}
        isPending={actions.isRevokePending}
        onClose={() => actions.setRevokeUser(null)}
        onConfirm={actions.confirmRevokeSessions}
      />
      <RejectUserDialog
        user={actions.rejectTarget}
        onOpenChange={(open) => !open && actions.setRejectTarget(null)}
      />
      <StudentWarningsDialog
        student={actions.warningsTarget}
        onOpenChange={(open) => !open && actions.setWarningsTarget(null)}
      />
      <DeleteUserAlertDialog
        user={actions.deleteTarget}
        onOpenChange={(open) => !open && actions.setDeleteTarget(null)}
      />
      <TeacherPermissionDialog
        teacher={actions.permissionTeacher}
        open={Boolean(actions.permissionTeacher)}
        onOpenChange={(open) => !open && actions.setPermissionTeacher(null)}
      />
    </div>
  )
}
