"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { User } from "@/lib/api/types"
import { IconCopy, IconKey } from "@tabler/icons-react"
import { copyPasswordToClipboard } from "../user-helpers"

export interface ResetPasswordDialogProps {
  user: User | null
  password: string
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ResetPasswordDialog({
  user,
  password,
  isPending,
  onClose,
  onConfirm,
}: ResetPasswordDialogProps) {
  return (
    <Dialog open={!!user} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <IconKey size={24} />
          </div>
          <DialogTitle className="text-center font-heading text-lg font-bold">
            Đặt lại mật khẩu
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            Mật khẩu ngẫu nhiên mới cho{" "}
            <span className="font-semibold text-foreground">{user?.fullName}</span>. Hãy sao chép
            và gửi cho người dùng.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 p-3">
          <code className="flex-1 font-mono text-base font-bold tracking-wider text-foreground">
            {password}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={async () => {
              await copyPasswordToClipboard(password, "Đã sao chép mật khẩu mới")
            }}
          >
            <IconCopy size={14} /> Copy
          </Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button className="font-semibold" disabled={isPending} onClick={onConfirm}>
            {isPending ? "Đang đặt lại..." : "Xác nhận đặt lại"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
