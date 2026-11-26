"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  IconCircleCheck,
  IconKey,
  IconLock,
  IconMoon,
  IconRefresh,
  IconSun,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { initials } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { useMeQuery, useUpdateMeMutation, useChangePasswordMutation } from "@/hooks/use-auth"

export default function TeacherSettingsPage() {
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

  // Đồng bộ form khi dữ liệu user sẵn sàng (điều chỉnh state trong render)
  if (current && syncedFor !== current.id) {
    setSyncedFor(current.id)
    setFullName(current.fullName)
    setPhone(current.phone ?? "")
  }

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [passwordError, setPasswordError] = React.useState<string | null>(null)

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
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl lg:col-span-3" />
        </div>
      </div>
    )
  }

  if (meQuery.isError && !current) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <PageHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/teacher" },
            { label: "Cài đặt tài khoản" },
          ]}
          title="Cài đặt tài khoản"
          description="Quản lý thông tin hồ sơ, mật khẩu bảo mật và tùy chỉnh giao diện"
        />
        <Card className="border-border">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm font-semibold text-foreground">
              Không tải được thông tin tài khoản
            </p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(meQuery.error, "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại.")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              onClick={() => void meQuery.refetch()}
            >
              <IconRefresh size={14} />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: isAdmin ? "/admin" : "/teacher" },
          { label: "Cài đặt tài khoản" },
        ]}
        title="Cài đặt tài khoản"
        description="Quản lý thông tin hồ sơ, mật khẩu bảo mật và tùy chỉnh giao diện"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="h-fit border-border lg:col-span-2">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-bold">
              {isAdmin ? "Hồ sơ quản trị viên" : "Hồ sơ giáo viên"}
            </CardTitle>
            <CardDescription className="text-xs">
              {isAdmin ? "Thông tin tài khoản quản trị hệ thống." : "Thông tin hiển thị với học sinh."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 p-5">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
                {initials(fullName || (isAdmin ? "AD" : "GV"))}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {fullName || (isAdmin ? "Quản trị viên" : "Giáo viên")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isAdmin ? "Quản trị viên · IELTS LOVERs" : "Giáo viên · IELTS LOVERs"}
                </p>
              </div>
            </div>
            <form onSubmit={saveProfile} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-full-name" className="text-xs">Họ và tên</Label>
                  <Input
                    id="settings-full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-phone" className="text-xs">Số điện thoại</Label>
                  <Input
                    id="settings-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="settings-email" className="text-xs">Email</Label>
                  <Input
                    id="settings-email"
                    value={current?.email ?? ""}
                    readOnly
                    disabled
                    className="h-9 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  className="gap-2 font-semibold"
                  disabled={updateMe.isPending || !fullName.trim()}
                  title={!fullName.trim() ? "Họ tên không được để trống" : undefined}
                >
                  <IconCircleCheck size={15} />
                  {updateMe.isPending ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-bold">Giao diện</CardTitle>
            <CardDescription className="text-xs">Chọn chế độ sáng hoặc tối.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 p-5">
            {[
              { value: "light", label: "Sáng", icon: IconSun },
              { value: "dark", label: "Tối", icon: IconMoon },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border p-4 transition-colors",
                  theme === opt.value ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:bg-muted"
                )}
              >
                <opt.icon size={22} />
                <span className="text-xs font-medium">{opt.label}</span>
                {theme === opt.value && <Badge variant="default" className="text-[10px]">Đang dùng</Badge>}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card id="password" className="h-fit border-border lg:col-span-3">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-bold">
              <IconLock size={16} className="text-primary" /> Đổi mật khẩu
            </CardTitle>
            <CardDescription className="text-xs">Nên đổi mật khẩu định kỳ để bảo mật tài khoản.</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={changePassword} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-current-password" className="text-xs">Mật khẩu hiện tại</Label>
                <Input
                  id="settings-current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value)
                    setPasswordError(null)
                  }}
                  className="h-9 text-sm"
                  aria-invalid={!!passwordError}
                />
                {passwordError && (
                  <p className="text-[11px] text-destructive">{passwordError}</p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-new-password" className="text-xs">Mật khẩu mới</Label>
                <Input
                  id="settings-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-confirm-password" className="text-xs">Xác nhận mật khẩu mới</Label>
                <Input
                  id="settings-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  className="gap-2 font-semibold"
                  disabled={changePasswordMutation.isPending || !currentPassword || !newPassword}
                  title={!currentPassword || !newPassword ? "Nhập đầy đủ mật khẩu hiện tại và mật khẩu mới" : undefined}
                >
                  <IconKey size={15} />
                  {changePasswordMutation.isPending ? "Đang đổi..." : "Đổi mật khẩu"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
