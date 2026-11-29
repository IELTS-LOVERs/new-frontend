"use client"

import * as React from "react"
import {
  IconCamera,
  IconCircleCheck,
  IconCrown,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { UserAvatar } from "@/components/shared/user-avatar"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { useUpdateMeMutation } from "@/hooks/use-auth"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { uploadAvatarFile } from "@/lib/api/media"
import type { User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

const BANDS = [
  "4.0",
  "4.5",
  "5.0",
  "5.5",
  "6.0",
  "6.5",
  "7.0",
  "7.5",
  "8.0",
  "8.5",
  "9.0",
]

function toBandOption(val?: number | null): string {
  if (typeof val !== "number" || Number.isNaN(val)) return "6.5"
  const clamped = Math.min(9, Math.max(4, Math.round(val * 2) / 2))
  return clamped.toFixed(1)
}

export function ProfileIdentityForm({ user }: { user: User }) {
  const updateMeMutation = useUpdateMeMutation()
  const [fullName, setFullName] = React.useState(user.fullName)
  const [phone, setPhone] = React.useState(user.phone ?? "")
  const [targetBand, setTargetBand] = React.useState(toBandOption(user.targetBand))
  const [examDate, setExamDate] = React.useState(user.examDate?.slice(0, 10) ?? "")
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false)
  const [confirmRemoveOpen, setConfirmRemoveOpen] = React.useState(false)
  const avatarInputRef = React.useRef<HTMLInputElement>(null)

  const isAvatarBusy = uploadingAvatar || updateMeMutation.isPending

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
      toast.error("Cập nhật ảnh thất bại", {
        description: formatApiError(err, "Không thể tải ảnh đại diện lên."),
      })
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true)
    try {
      await updateMeMutation.mutateAsync({ avatarMediaId: null })
      toast.success("Đã xoá ảnh đại diện")
      setConfirmRemoveOpen(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xoá ảnh đại diện"))
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setFieldErrors({})

    try {
      await updateMeMutation.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        targetBand: Number(targetBand),
        ...(examDate !== (user.examDate?.slice(0, 10) ?? "") ? { examDate: examDate || null } : {}),
      })
      toast.success("Đã cập nhật hồ sơ", {
        description: "Thông tin cá nhân của bạn đã được lưu.",
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR" && err.details) {
        const details = err.details as Record<string, string | string[]>
        const mapped: Record<string, string> = {}
        for (const key of Object.keys(details)) {
          const v = details[key]
          mapped[key] = Array.isArray(v) ? v[0] : String(v)
        }
        setFieldErrors(mapped)
      }
      toast.error("Không thể cập nhật hồ sơ", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  return (
    <>
      <Card padding="default">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>
            Cập nhật họ tên, thông tin liên hệ và mục tiêu thi.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <UserAvatar
                fullName={user.fullName}
                avatarUrl={user.avatarUrl}
                size="xl"
                className="rounded-lg"
              />
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {user.fullName}
                  </p>
                  {ENABLE_PREMIUM_TIERS && (
                    <Badge
                      variant={user.accountTier === "premium" ? "default" : "neutral"}
                      className="rounded-md"
                    >
                      {user.accountTier === "premium" && <IconCrown aria-hidden />}
                      {user.accountTier === "premium"
                        ? "Tài khoản Nâng cao"
                        : "Tài khoản Cơ bản"}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Học viên · Mục tiêu Band {targetBand}
                </p>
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
                disabled={isAvatarBusy}
                onClick={() => avatarInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <IconCamera data-icon="inline-start" aria-hidden />
                )}
                <span>{uploadingAvatar ? "Đang tải…" : "Đổi ảnh đại diện"}</span>
              </Button>
              {user.avatarMediaId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={isAvatarBusy}
                  onClick={() => setConfirmRemoveOpen(true)}
                >
                  <IconTrash data-icon="inline-start" aria-hidden />
                  <span>Xoá ảnh</span>
                </Button>
              )}
            </div>
          </div>

          <Separator />

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
            <FieldGroup className="gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(fieldErrors.fullName) || undefined}>
                  <FieldLabel htmlFor="profile-full-name">Họ và tên</FieldLabel>
                  <Input
                    id="profile-full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={updateMeMutation.isPending}
                    aria-invalid={Boolean(fieldErrors.fullName) || undefined}
                  />
                  {fieldErrors.fullName && (
                    <FieldError>{fieldErrors.fullName}</FieldError>
                  )}
                </Field>

                <Field data-invalid={Boolean(fieldErrors.phone) || undefined}>
                  <FieldLabel htmlFor="profile-phone">Số điện thoại</FieldLabel>
                  <Input
                    id="profile-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={updateMeMutation.isPending}
                    aria-invalid={Boolean(fieldErrors.phone) || undefined}
                  />
                  {fieldErrors.phone && <FieldError>{fieldErrors.phone}</FieldError>}
                </Field>

                <Field data-disabled>
                  <FieldLabel htmlFor="profile-email">Email</FieldLabel>
                  <Input id="profile-email" value={user.email} readOnly disabled />
                  <FieldDescription className="text-xs">
                    Email không thể thay đổi.
                  </FieldDescription>
                </Field>

                <Field data-invalid={Boolean(fieldErrors.targetBand) || undefined}>
                  <FieldLabel htmlFor="profile-target-band">Band mục tiêu</FieldLabel>
                  <Select
                    value={targetBand}
                    onValueChange={setTargetBand}
                    disabled={updateMeMutation.isPending}
                  >
                    <SelectTrigger id="profile-target-band" className="w-full tabular-nums">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {BANDS.map((b) => (
                          <SelectItem key={b} value={b} className="tabular-nums">
                            {b}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {fieldErrors.targetBand && (
                    <FieldError>{fieldErrors.targetBand}</FieldError>
                  )}
                </Field>
                <Field data-invalid={Boolean(fieldErrors.examDate) || undefined}>
                  <FieldLabel htmlFor="profile-exam-date">Ngày thi dự kiến</FieldLabel>
                  <Input
                    id="profile-exam-date"
                    type="date"
                    value={examDate}
                    onChange={(event) => setExamDate(event.target.value)}
                    disabled={updateMeMutation.isPending}
                    aria-invalid={Boolean(fieldErrors.examDate) || undefined}
                  />
                  {fieldErrors.examDate && <FieldError>{fieldErrors.examDate}</FieldError>}
                </Field>
              </div>
            </FieldGroup>

            <div className="flex justify-end">
              <Button type="submit" disabled={updateMeMutation.isPending}>
                {updateMeMutation.isPending ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <IconCircleCheck data-icon="inline-start" aria-hidden />
                )}
                <span>
                  {updateMeMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <AlertDialog
        open={confirmRemoveOpen}
        onOpenChange={(open) => {
          if (!isAvatarBusy) setConfirmRemoveOpen(open)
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
            <AlertDialogCancel disabled={isAvatarBusy}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isAvatarBusy}
              onClick={(e) => {
                e.preventDefault()
                void handleRemoveAvatar()
              }}
            >
              {isAvatarBusy ? "Đang xoá…" : "Xoá ảnh"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
