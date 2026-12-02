"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useChangePasswordMutation,
  useMeQuery,
  useUpdateMeMutation,
} from "@/hooks/use-auth"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { useAuthStore } from "@/stores/auth.store"
import { SettingsAppearanceCard } from "../../teacher/settings/_components/settings-appearance-card"
import { SettingsPasswordCard } from "../../teacher/settings/_components/settings-password-card"
import { SettingsProfileCard } from "../../teacher/settings/_components/settings-profile-card"

export default function AdminSettingsPage() {
  const { user: authUser } = useAuthStore()
  const meQuery = useMeQuery()
  const current = meQuery.data ?? authUser
  const isAdmin = current?.role === "admin"

  const { theme, setTheme } = useTheme()
  const updateMe = useUpdateMeMutation()
  const changePasswordMutation = useChangePasswordMutation()

  const [fullName, setFullName] = React.useState(current?.fullName ?? "")
  const [phone, setPhone] = React.useState(current?.phone ?? "")
  const [syncedFor, setSyncedFor] = React.useState<string | null>(current?.id ?? null)

  if (current && syncedFor !== current.id) {
    setSyncedFor(current.id)
    setFullName(current.fullName)
    setPhone(current.phone ?? "")
  }

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [passwordError, setPasswordError] = React.useState<string | null>(null)

  const saveAvatar = (avatarMediaId: string | null) => {
    updateMe.mutate(
      { avatarMediaId },
      {
        onSuccess: () =>
          toast.success(
            avatarMediaId ? "Đã cập nhật ảnh đại diện" : "Đã xoá ảnh đại diện"
          ),
        onError: (error) =>
          toast.error(formatApiError(error, "Không cập nhật được ảnh đại diện.")),
      }
    )
  }

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateMe.mutate(
      { fullName: fullName.trim(), phone: phone.trim() || null },
      {
        onSuccess: () =>
          toast.success(
            isAdmin ? "Đã cập nhật hồ sơ quản trị viên" : "Đã cập nhật hồ sơ giáo viên"
          ),
        onError: (error) =>
          toast.error(formatApiError(error, "Không cập nhật được hồ sơ.")),
      }
    )
  }

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    if (newPassword.length < 8) {
      toast.error("Mật khẩu mới cần tối thiểu 8 ký tự")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp")
      return
    }
    changePasswordMutation.mutate(
      { oldPassword: currentPassword, newPassword },
      {
        onSuccess: () => {
          toast.success("Đã đổi mật khẩu", {
            description: "Bạn sẽ cần đăng nhập lại trên các thiết bị khác.",
          })
          setCurrentPassword("")
          setNewPassword("")
          setConfirmPassword("")
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === "OLD_PASSWORD_INCORRECT") {
            setPasswordError(formatApiError(error, "Mật khẩu hiện tại không đúng."))
            return
          }
          toast.error(formatApiError(error, "Không đổi được mật khẩu."))
        },
      }
    )
  }

  if (meQuery.isLoading && !current) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (meQuery.isError && !current) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/admin" },
            { label: "Cài đặt tài khoản" },
          ]}
          title="Cài đặt tài khoản"
          description="Quản lý thông tin hồ sơ, mật khẩu bảo mật và tùy chỉnh giao diện"
        />
        <Card padding="none">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-sm font-semibold text-foreground">
              Không tải được thông tin tài khoản
            </p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(
                meQuery.error,
                "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void meQuery.refetch()}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 pb-10">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/admin" },
          { label: "Cài đặt tài khoản" },
        ]}
        title="Cài đặt tài khoản"
        description="Quản lý thông tin hồ sơ, mật khẩu bảo mật và tùy chỉnh giao diện"
      />

      <SettingsProfileCard
        isAdmin={isAdmin}
        fullName={fullName}
        phone={phone}
        email={current?.email ?? ""}
        avatarUrl={current?.avatarUrl}
        isPending={updateMe.isPending}
        onFullNameChange={setFullName}
        onPhoneChange={setPhone}
        onAvatarUpdate={saveAvatar}
        onSubmit={saveProfile}
      />

      <SettingsAppearanceCard theme={theme} onSelectTheme={setTheme} />

      <SettingsPasswordCard
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        passwordError={passwordError}
        isPending={changePasswordMutation.isPending}
        onCurrentPasswordChange={(value) => {
          setCurrentPassword(value)
          setPasswordError(null)
        }}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onSubmit={changePassword}
      />
    </div>
  )
}

