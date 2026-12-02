"use client"

import * as React from "react"
import { IconCamera, IconCircleCheck, IconLoader2, IconTrash } from "@tabler/icons-react"
import { toast } from "sonner"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { formatApiError } from "@/lib/api/error-messages"
import { uploadAvatarFile } from "@/lib/api/media"

export interface SettingsProfileCardProps {
  isAdmin: boolean
  fullName: string
  phone: string
  email: string
  avatarUrl?: string | null
  isPending: boolean
  onFullNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onAvatarUpdate?: (avatarMediaId: string | null) => void
  onSubmit: (e: React.FormEvent) => void
}

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export function SettingsProfileCard({
  isAdmin,
  fullName,
  phone,
  email,
  avatarUrl,
  isPending,
  onFullNameChange,
  onPhoneChange,
  onAvatarUpdate,
  onSubmit,
}: SettingsProfileCardProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false)
  const isAvatarBusy = uploadingAvatar || isPending

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !onAvatarUpdate) return

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn tệp ảnh (JPEG, PNG hoặc WebP).")
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Ảnh đại diện không được vượt quá 5MB.")
      return
    }

    setUploadingAvatar(true)
    try {
      const uploaded = await uploadAvatarFile(file)
      onAvatarUpdate(uploaded.mediaId)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tải ảnh đại diện lên."))
    } finally {
      setUploadingAvatar(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isAdmin ? "Hồ sơ quản trị viên" : "Hồ sơ giáo viên"}</CardTitle>
        <CardDescription className="text-xs">
          {isAdmin
            ? "Thông tin tài khoản quản trị hệ thống."
            : "Thông tin hiển thị với học sinh."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatar
              fullName={fullName || (isAdmin ? "Quản trị viên" : "Giáo viên")}
              avatarUrl={avatarUrl}
              size="xl"
              className="rounded-lg"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {fullName || (isAdmin ? "Quản trị viên" : "Giáo viên")}
              </p>
              <p className="text-xs text-muted-foreground">
                {isAdmin ? "Quản trị viên · IELTS LOVERs" : "Giáo viên · IELTS LOVERs"}
              </p>
            </div>
          </div>

          {onAvatarUpdate && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label="Chọn ảnh đại diện"
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                disabled={isAvatarBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <IconLoader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <IconCamera className="size-3.5" aria-hidden />
                )}
                <span>{avatarUrl ? "Đổi ảnh" : "Tải ảnh đại diện"}</span>
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={isAvatarBusy}
                  onClick={() => onAvatarUpdate(null)}
                >
                  <IconTrash className="size-3.5" aria-hidden />
                  <span>Xoá ảnh</span>
                </Button>
              )}
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="settings-full-name" className="text-xs">
                  Họ và tên
                </FieldLabel>
                <Input
                  id="settings-full-name"
                  value={fullName}
                  onChange={(e) => onFullNameChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="settings-phone" className="text-xs">
                  Số điện thoại
                </FieldLabel>
                <Input
                  id="settings-phone"
                  value={phone}
                  onChange={(e) => onPhoneChange(e.target.value)}
                  className="h-9 font-mono text-sm tabular-nums"
                />
              </Field>
            </div>
            <Field data-disabled>
              <FieldLabel htmlFor="settings-email" className="text-xs">
                Email
              </FieldLabel>
              <Input
                id="settings-email"
                value={email}
                readOnly
                disabled
                className="h-9 font-mono text-sm"
              />
            </Field>
          </FieldGroup>

          <div className="flex justify-end border-t border-border pt-3">
            <Button
              type="submit"
              variant="default"
              size="sm"
              className="font-semibold"
              disabled={isPending || !fullName.trim()}
              title={!fullName.trim() ? "Họ tên không được để trống" : undefined}
            >
              <IconCircleCheck data-icon="inline-start" aria-hidden />
              <span>{isPending ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
