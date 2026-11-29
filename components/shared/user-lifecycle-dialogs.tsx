"use client"

import * as React from "react"
import { IconX } from "@tabler/icons-react"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { formatApiError } from "@/lib/api/error-messages"
import { useDeleteUserMutation, useRejectUserMutation } from "@/hooks/use-students"

export { StudentWarningsDialog } from "./student-warnings-dialog"

export interface LifecycleTargetUser {
  id: string
  fullName: string
  email?: string
  role?: string
}

export function RejectUserDialog({
  user,
  onOpenChange,
}: {
  user: LifecycleTargetUser | null
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = React.useState("")
  const rejectMutation = useRejectUserMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open && rejectMutation.isPending) return
    if (!open) setReason("")
    onOpenChange(open)
  }

  const handleConfirm = () => {
    if (!user) return
    rejectMutation.mutate(
      { id: user.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Đã từ chối đăng ký của ${user.fullName}`)
          setReason("")
          onOpenChange(false)
        },
        onError: (err) => {
          toast.error(formatApiError(err, "Không thể từ chối tài khoản."))
        },
      }
    )
  }

  return (
    <AlertDialog open={!!user} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className="sm:max-w-md"
        onEscapeKeyDown={(e) => {
          if (rejectMutation.isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <div className="mx-auto flex size-11 items-center justify-center rounded-lg bg-[var(--danger-bg)] text-[var(--danger)] sm:mx-0">
            <IconX size={20} aria-hidden />
          </div>
          <AlertDialogTitle className="font-heading text-base font-bold">
            Từ chối tài khoản đăng ký
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Tài khoản <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""} sẽ không thể đăng nhập sau khi bị từ chối.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-1.5 py-1">
          <Label htmlFor="reject-reason" className="text-xs">
            Lý do từ chối (không bắt buộc)
          </Label>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Chưa đăng ký khoá học tại trung tâm..."
            maxLength={300}
            rows={3}
            disabled={rejectMutation.isPending}
            className="text-xs"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel size="sm" disabled={rejectMutation.isPending}>
            Huỷ
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="sm"
            disabled={rejectMutation.isPending}
            onClick={(e) => {
              e.preventDefault()
              handleConfirm()
            }}
          >
            {rejectMutation.isPending ? "Đang xử lý..." : "Xác nhận từ chối"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DeleteUserAlertDialog({
  user,
  onOpenChange,
}: {
  user: LifecycleTargetUser | null
  onOpenChange: (open: boolean) => void
}) {
  const deleteMutation = useDeleteUserMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open && deleteMutation.isPending) return
    onOpenChange(open)
  }

  const handleDelete = () => {
    if (!user) return
    deleteMutation.mutate(user.id, {
      onSuccess: () => {
        toast.success(`Đã xoá tài khoản ${user.fullName}`)
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(formatApiError(err, "Không thể xoá tài khoản."))
      },
    })
  }

  return (
    <AlertDialog open={!!user} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (deleteMutation.isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Xoá vĩnh viễn tài khoản?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc muốn xoá tài khoản{" "}
            <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""}? Học viên sẽ bị gỡ khỏi tất cả lớp học và
            không thể đăng nhập lại. Thao tác này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              handleDelete()
            }}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteMutation.isPending ? "Đang xoá..." : "Xoá tài khoản"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
