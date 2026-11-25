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

export interface UserActionDialogProps {
  user: User | null
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function SuspendUserDialog({
  user,
  isPending,
  onClose,
  onConfirm,
}: UserActionDialogProps) {
  return (
    <Dialog open={!!user} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">Khoá tài khoản?</DialogTitle>
          <DialogDescription className="text-xs">
            {user?.fullName} sẽ không thể đăng nhập cho tới khi được kích hoạt lại.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending ? "Đang khoá..." : "Khoá tài khoản"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RevokeSessionsDialog({
  user,
  isPending,
  onClose,
  onConfirm,
}: UserActionDialogProps) {
  return (
    <Dialog open={!!user} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Đăng xuất mọi thiết bị?
          </DialogTitle>
          <DialogDescription className="text-xs">
            <span className="font-semibold text-foreground">{user?.fullName}</span> sẽ bị đăng xuất
            khỏi tất cả thiết bị và phải đăng nhập lại.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending ? "Đang đăng xuất..." : "Đăng xuất mọi thiết bị"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
