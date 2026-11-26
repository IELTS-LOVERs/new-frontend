"use client"

import * as React from "react"
import Link from "next/link"
import { PageHeader } from "@/components/shared/page-header"
import { JoinClassDialog } from "@/components/shared/join-class-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  IconCamera,
  IconChevronRight,
  IconCircleCheck,
  IconCrown,
  IconKey,
  IconLock,
  IconPlus,
  IconSchool,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { UserAvatar } from "@/components/shared/user-avatar"
import { uploadAvatarFile } from "@/lib/api/media"
import { useAuthStore } from "@/stores/auth.store"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { useMeQuery, useUpdateMeMutation, useChangePasswordMutation } from "@/hooks/use-auth"
import { useClassesQuery } from "@/hooks/use-classes"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassSummary, User } from "@/lib/api/types"

const BANDS = ["4.0", "4.5", "5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"]

function toBandOption(val?: number | null): string {
  if (typeof val !== "number" || Number.isNaN(val)) return "6.5"
  const clamped = Math.min(9, Math.max(4, Math.round(val * 2) / 2))
  return clamped.toFixed(1)
}

export default function StudentProfilePage() {
  return <RealProfile />
}

// ─── REAL ────────────────────────────────────────────────────────────────────
function RealProfile() {
  const { user: storeUser, setUser } = useAuthStore()
  const meQuery = useMeQuery(true)
  const classesQuery = useClassesQuery()

  React.useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data)
    }
  }, [meQuery.data, setUser])

  const user = meQuery.data ?? storeUser ?? null
  const isLoadingUser = !user && meQuery.isLoading

  if (isLoadingUser) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/student" },
            { label: "Hồ sơ của tôi" },
          ]}
          title="Hồ sơ của tôi"
          description="Quản lý thông tin cá nhân, lớp học và bảo mật tài khoản."
        />
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (!user) {
    const message = formatApiError(meQuery.error, "Không tải được thông tin người dùng.")
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/student" },
            { label: "Hồ sơ của tôi" },
          ]}
          title="Hồ sơ của tôi"
          description="Quản lý thông tin cá nhân, lớp học và bảo mật tài khoản."
        />
        <Card className="border-border">
          <CardContent className="p-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button
              variant="default"
              size="sm"
              onClick={() => meQuery.refetch()}
              className="font-semibold"
            >
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <ProfileView
      key={`${user.id}:${user.updatedAt ?? ""}:${user.targetBand ?? ""}:${user.phone ?? ""}`}
      user={user}
      classes={classesQuery.data ?? []}
      isLoadingClasses={classesQuery.isLoading}
      isClassesError={classesQuery.isError}
      classesErrorMessage={formatApiError(classesQuery.error, "Không tải được danh sách lớp.")}
      refetchClasses={() => classesQuery.refetch()}
    />
  )
}

// ─── Shared View ─────────────────────────────────────────────────────────────
function ProfileView({
  user,
  classes,
  isLoadingClasses,
  isClassesError,
  classesErrorMessage,
  refetchClasses,
}: {
  user: User
  classes: ClassSummary[]
  isLoadingClasses: boolean
  isClassesError: boolean
  classesErrorMessage?: string
  refetchClasses: () => void
}) {
  const updateMeMutation = useUpdateMeMutation()
  const changePasswordMutation = useChangePasswordMutation()

  const [fullName, setFullName] = React.useState(user.fullName)
  const [phone, setPhone] = React.useState(user.phone ?? "")
  const [targetBand, setTargetBand] = React.useState(toBandOption(user.targetBand))
  const [profileFieldError, setProfileFieldError] = React.useState<Record<string, string>>({})
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false)
  const [confirmRemoveAvatarOpen, setConfirmRemoveAvatarOpen] = React.useState(false)
  const avatarInputRef = React.useRef<HTMLInputElement>(null)
  const isRemovingAvatar = uploadingAvatar || updateMeMutation.isPending

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setUploadingAvatar(true)
    try {
      const uploaded = await uploadAvatarFile(file)
      await updateMeMutation.mutateAsync({ avatarMediaId: uploaded.mediaId })
      toast.success("Đã cập nhật ảnh đại diện")
    } catch (err) {
      const msg = formatApiError(err, "Không thể tải ảnh đại diện lên.")
      toast.error("Cập nhật ảnh thất bại", { description: msg })
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true)
    try {
      await updateMeMutation.mutateAsync({ avatarMediaId: null })
      toast.success("Đã xoá ảnh đại diện")
      setConfirmRemoveAvatarOpen(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xoá ảnh đại diện"))
    } finally {
      setUploadingAvatar(false)
    }
  }

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [oldPasswordError, setOldPasswordError] = React.useState<string | null>(null)

  // Form fields khởi tạo từ user hiện tại.
  // Sau khi PATCH thành công, mutation tự cập nhật authStore + react-query cache → user thay đổi.
  // Không cần useEffect sync — form state là nguồn cục bộ cho đến khi save.

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileFieldError({})

    try {
      await updateMeMutation.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        targetBand: Number(targetBand),
      })
      toast.success("Đã cập nhật hồ sơ", {
        description: "Thông tin cá nhân của bạn đã được lưu.",
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR" && err.details) {
        // Map field-level errors nếu backend trả details
        const details = err.details as Record<string, string | string[]>
        const mapped: Record<string, string> = {}
        for (const key of Object.keys(details)) {
          const v = details[key]
          mapped[key] = Array.isArray(v) ? v[0] : String(v)
        }
        setProfileFieldError(mapped)
      }
      toast.error("Không thể cập nhật hồ sơ", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setOldPasswordError(null)

    if (newPassword.length < 8) {
      toast.error("Mật khẩu mới cần tối thiểu 8 ký tự")
      return
    }

    try {
      await changePasswordMutation.mutateAsync({
        oldPassword: currentPassword,
        newPassword,
      })
      toast.success("Đã đổi mật khẩu", {
        description: "Bạn sẽ cần đăng nhập lại trên các thiết bị khác.",
      })
      setCurrentPassword("")
      setNewPassword("")
    } catch (err) {
      const msg = formatApiError(err, "Vui lòng thử lại.")
      if (err instanceof ApiError && err.code === "OLD_PASSWORD_INCORRECT") {
        setOldPasswordError(msg || "Mật khẩu hiện tại không đúng.")
      } else if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        toast.error("Mật khẩu không hợp lệ", { description: msg })
      } else {
        toast.error("Không thể đổi mật khẩu", { description: msg })
      }
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Hồ sơ của tôi" },
        ]}
        title="Hồ sơ của tôi"
        description="Quản lý thông tin cá nhân, lớp học và bảo mật tài khoản."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="h-fit border-border lg:col-span-2">
          <CardHeader className="flex-col items-stretch gap-1 border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-bold">Thông tin cá nhân</CardTitle>
            <CardDescription className="text-xs">Cập nhật họ tên, số điện thoại và band mục tiêu.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <UserAvatar
                  fullName={user.fullName}
                  avatarUrl={user.avatarUrl}
                  size="xl"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-foreground">{user.fullName}</p>
                    {ENABLE_PREMIUM_TIERS && (
                      <Badge
                        variant={user.accountTier === "premium" ? "default" : "neutral"}
                        className="text-[10px] gap-1"
                      >
                        {user.accountTier === "premium" && <IconCrown size={11} />}
                        {user.accountTier === "premium" ? "Tài khoản Pro" : "Tài khoản miễn phí"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">Học viên · Mục tiêu {targetBand}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={uploadingAvatar || updateMeMutation.isPending}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <IconCamera size={14} />
                  {uploadingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
                </Button>
                {user.avatarMediaId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1 text-xs text-muted-foreground hover:text-destructive"
                    disabled={isRemovingAvatar}
                    onClick={() => setConfirmRemoveAvatarOpen(true)}
                  >
                    <IconTrash size={14} />
                    Xoá ảnh
                  </Button>
                )}
              </div>
            </div>

            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-full-name" className="text-xs">Họ và tên</Label>
                  <Input
                    id="profile-full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-9 text-sm"
                    disabled={updateMeMutation.isPending}
                  />
                  {profileFieldError.fullName && (
                    <p className="text-[11px] text-destructive">{profileFieldError.fullName}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-phone" className="text-xs">Số điện thoại</Label>
                  <Input
                    id="profile-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-9 text-sm"
                    disabled={updateMeMutation.isPending}
                  />
                  {profileFieldError.phone && (
                    <p className="text-[11px] text-destructive">{profileFieldError.phone}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-email" className="text-xs">Email</Label>
                  <Input id="profile-email" value={user.email} readOnly disabled className="h-9 text-sm" />
                  <p className="text-[11px] text-muted-foreground">Email không thể thay đổi.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-target-band" className="text-xs">Band mục tiêu</Label>
                  <Select
                    value={targetBand}
                    onValueChange={setTargetBand}
                    disabled={updateMeMutation.isPending}
                  >
                    <SelectTrigger id="profile-target-band" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BANDS.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {profileFieldError.targetBand && (
                    <p className="text-[11px] text-destructive">{profileFieldError.targetBand}</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  className="gap-2 font-semibold"
                  disabled={updateMeMutation.isPending}
                >
                  <IconCircleCheck size={15} />
                  {updateMeMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit border-border">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
            <div>
              <CardTitle className="font-heading text-base font-bold">Lớp của tôi</CardTitle>
              <CardDescription className="text-xs">
                {classes.length} lớp đang tham gia
              </CardDescription>
            </div>
            <JoinClassDialog
              trigger={
                <Button variant="outline" size="sm" className="gap-1.5">
                  <IconPlus size={14} /> Tham gia
                </Button>
              }
              title="Tham gia lớp học"
              description="Nhập mã lớp 6 ký tự do giáo viên cung cấp."
            />
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {isLoadingClasses ? (
              <>
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </>
            ) : isClassesError ? (
              <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3">
                <p className="text-xs text-destructive">
                  {classesErrorMessage ?? "Không tải được danh sách lớp."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refetchClasses}
                  className="h-7 text-xs font-semibold"
                >
                  Thử lại
                </Button>
              </div>
            ) : classes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-3">
                Bạn chưa tham gia lớp học nào.
              </p>
            ) : (
              classes.map((c) => (
                <Link
                  key={c.id}
                  href={`/student/classes/${c.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <IconSchool size={17} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {c.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{c.studentsCount} học sinh</p>
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {c.code}
                  </Badge>
                  <IconChevronRight
                    size={15}
                    className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card id="password" className="h-fit scroll-mt-20 border-border lg:col-span-3">
          <CardHeader className="flex-col items-stretch gap-1 border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-bold">
              <IconLock size={16} className="text-primary" aria-hidden /> Đổi mật khẩu
            </CardTitle>
            <CardDescription className="text-xs">Sử dụng mật khẩu mạnh tối thiểu 8 ký tự.</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={changePassword} className="max-w-xl space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="current-password" className="text-xs">Mật khẩu hiện tại</Label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value)
                      if (oldPasswordError) setOldPasswordError(null)
                    }}
                    className="h-9 text-sm"
                    disabled={changePasswordMutation.isPending}
                    required
                  />
                  {oldPasswordError && (
                    <p className="text-[11px] text-destructive font-medium">{oldPasswordError}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-password" className="text-xs">Mật khẩu mới</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-9 text-sm"
                    disabled={changePasswordMutation.isPending}
                    required
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="gap-2 font-semibold"
                disabled={changePasswordMutation.isPending}
              >
                <IconKey size={15} />
                {changePasswordMutation.isPending ? "Đang đổi…" : "Đổi mật khẩu"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={confirmRemoveAvatarOpen}
        onOpenChange={(open) => {
          if (!isRemovingAvatar) setConfirmRemoveAvatarOpen(open)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá ảnh đại diện?</AlertDialogTitle>
            <AlertDialogDescription>
              Ảnh đại diện hiện tại sẽ được gỡ bỏ và quay về chữ cái viết tắt tên của bạn.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemovingAvatar}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isRemovingAvatar}
              onClick={(e) => {
                e.preventDefault()
                void handleRemoveAvatar()
              }}
            >
              {isRemovingAvatar ? "Đang xoá…" : "Xoá ảnh"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
