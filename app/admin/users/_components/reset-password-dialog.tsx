"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { User } from "@/lib/api/types"
import {
  IconAlertTriangle,
  IconCopy,
  IconKey,
  IconRefresh,
} from "@tabler/icons-react"
import { copyPasswordToClipboard, validateAdminPassword } from "../user-helpers"

export interface ResetPasswordDialogProps {
  user: User | null
  password: string
  isPending: boolean
  onPasswordChange: (value: string) => void
  onRegenerate: () => void
  onClose: () => void
  onConfirm: () => void
}

export function ResetPasswordDialog({
  user,
  password,
  isPending,
  onPasswordChange,
  onRegenerate,
  onClose,
  onConfirm,
}: ResetPasswordDialogProps) {
  const validationError = validateAdminPassword(
    password,
    "Mật khẩu mới tối thiểu 8 ký tự"
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isPending) return
    onConfirm()
  }

  return (
    <Dialog open={!!user} onOpenChange={(v) => !v && !isPending && onClose()}>
      <DialogContent
        className="max-w-md"
        showCloseButton={!isPending}
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconKey size={24} aria-hidden />
            </div>
            <DialogTitle className="text-center font-heading text-lg font-bold">
              Đặt lại mật khẩu
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              Cấp mật khẩu mới cho{" "}
              <span className="font-semibold text-foreground">{user?.fullName}</span>
              {user?.email ? ` (${user.email})` : ""}. Có thể giữ mật khẩu gợi ý, tạo lại hoặc
              nhập mật khẩu tuỳ chỉnh.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reset-new-password" className="text-xs">
              Mật khẩu mới
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="reset-new-password"
                type="text"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                minLength={8}
                aria-invalid={password.length > 0 && Boolean(validationError)}
                className="h-9 font-mono text-sm"
                disabled={isPending}
                required
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                disabled={isPending}
                onClick={onRegenerate}
              >
                <IconRefresh size={14} aria-hidden />
                <span>Tạo lại</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                disabled={isPending || !password}
                onClick={async () => {
                  if (!password) return
                  await copyPasswordToClipboard(password, "Đã sao chép mật khẩu mới")
                }}
              >
                <IconCopy size={14} aria-hidden />
                <span>Sao chép</span>
              </Button>
            </div>
            {password.length > 0 && validationError && (
              <p className="text-[11px] text-destructive">{validationError}</p>
            )}
          </div>

          <div
            role="note"
            className="flex items-start gap-2.5 rounded-lg border border-border bg-[var(--warning-bg)] p-3 text-xs text-foreground"
          >
            <IconAlertTriangle
              size={16}
              aria-hidden
              className="mt-0.5 shrink-0 text-[var(--warning)]"
            />
            <p className="leading-relaxed">
              Đặt lại mật khẩu sẽ{" "}
              <span className="font-semibold">
                đăng xuất người dùng khỏi tất cả thiết bị
              </span>{" "}
              đang hoạt động ngay lập tức. Hãy sao chép và gửi mật khẩu mới trực tiếp cho người
              dùng.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" className="font-semibold" disabled={isPending}>
              {isPending ? "Đang đặt lại..." : "Xác nhận đặt lại"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
