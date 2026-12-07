"use client"

import * as React from "react"
import { toast } from "sonner"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import {
  useApproveUserMutation,
  useResetUserPasswordMutation,
  useRevokeUserSessionsMutation,
  useUpdateUserStatusMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-admin"
import { formatApiError } from "@/lib/api/error-messages"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { randomPassword, validateAdminPassword } from "../user-helpers"

export function useAdminUsersActions() {
  const [resetUser, setResetUser] = React.useState<User | null>(null)
  const [newPassword, setNewPassword] = React.useState("")
  const [suspendUser, setSuspendUser] = React.useState<User | null>(null)
  const [revokeUser, setRevokeUser] = React.useState<User | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [permissionTeacher, setPermissionTeacher] = React.useState<User | null>(null)

  const updateStatus = useUpdateUserStatusMutation()
  const resetPassword = useResetUserPasswordMutation()
  const revokeSessions = useRevokeUserSessionsMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()

  const handleQuickApprove = (u: User, tier: AccountTier) => {
    approveUser.mutate(
      { id: u.id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${u.fullName} (${tier === "premium" ? "Tài khoản Nâng cao" : "Tài khoản Cơ bản"})`
              : `Đã duyệt tài khoản ${u.fullName}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không duyệt được tài khoản.")),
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
            `Đã chuyển ${u.fullName} sang ${nextTier === "premium" ? "Tài khoản Nâng cao" : "Tài khoản Cơ bản"}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không đổi được hạng tài khoản.")),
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
          toast.error(formatApiError(error, "Không đặt lại được mật khẩu.")),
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
          toast.error(formatApiError(error, "Không khoá được tài khoản.")),
      }
    )
  }

  const activateUser = (u: User) => {
    updateStatus.mutate(
      { id: u.id, status: "active" },
      {
        onSuccess: () => toast.success(`Đã kích hoạt lại ${u.fullName}`),
        onError: (error) =>
          toast.error(formatApiError(error, "Không kích hoạt được tài khoản.")),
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
        toast.error(formatApiError(error, "Không đăng xuất được người dùng.")),
    })
  }

  return {
    resetUser,
    setResetUser,
    newPassword,
    setNewPassword,
    suspendUser,
    setSuspendUser,
    revokeUser,
    setRevokeUser,
    rejectTarget,
    setRejectTarget,
    warningsTarget,
    setWarningsTarget,
    deleteTarget,
    setDeleteTarget,
    permissionTeacher,
    setPermissionTeacher,
    isApprovePending: approveUser.isPending,
    isTierPending: updateTier.isPending,
    isStatusPending: updateStatus.isPending,
    isResetPending: resetPassword.isPending,
    isRevokePending: revokeSessions.isPending,
    handleQuickApprove,
    handleToggleTier,
    handleReset,
    confirmReset,
    confirmSuspend,
    activateUser,
    confirmRevokeSessions,
  }
}
