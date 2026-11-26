"use client"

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
    <AlertDialog open={!!user} onOpenChange={(v) => !v && !isPending && onClose()}>
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold">
            Khoá tài khoản?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""} sẽ bị vô hiệu hoá và không thể đăng nhập cho
            tới khi được kích hoạt lại.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending ? "Đang khoá..." : "Khoá tài khoản"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function RevokeSessionsDialog({
  user,
  isPending,
  onClose,
  onConfirm,
}: UserActionDialogProps) {
  return (
    <AlertDialog open={!!user} onOpenChange={(v) => !v && !isPending && onClose()}>
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold">
            Đăng xuất mọi thiết bị?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""} sẽ bị thu hồi toàn bộ phiên đăng nhập trên
            mọi thiết bị ngay lập tức và phải đăng nhập lại.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending ? "Đang đăng xuất..." : "Đăng xuất mọi thiết bị"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
