"use client"

import Link from "next/link"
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
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ClassSummary } from "@/lib/api/types"

export interface DeleteClassDialogProps {
  deletingClass: ClassSummary | null
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteClassDialog({
  deletingClass,
  isPending,
  onClose,
  onConfirm,
}: DeleteClassDialogProps) {
  return (
    <AlertDialog
      open={!!deletingClass}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold text-destructive">
            Xác nhận xóa lớp học
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            Bạn có chắc chắn muốn xóa lớp học{" "}
            <strong className="text-foreground">{deletingClass?.name}</strong> (Mã:{" "}
            {deletingClass?.code})? Hành động này sẽ gỡ bỏ liên kết học sinh và không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0 pt-2">
          <AlertDialogCancel disabled={isPending}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending ? "Đang xóa..." : "Xóa lớp"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export interface DeleteClassBlockedDialogProps {
  deleteBlocked: ClassSummary | null
  onClose: () => void
}

export function DeleteClassBlockedDialog({
  deleteBlocked,
  onClose,
}: DeleteClassBlockedDialogProps) {
  return (
    <Dialog open={!!deleteBlocked} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Không thể xóa lớp học
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Lớp <strong className="text-foreground">{deleteBlocked?.name}</strong> đang có đợt giao
            bài còn hiệu lực. Vui lòng lưu trữ hoặc xóa các đợt giao bài của lớp trước khi xóa lớp.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          <Button size="sm" className="font-semibold" asChild>
            <Link href={`/teacher/assignments?classId=${deleteBlocked?.id ?? ""}`}>
              Xem đợt giao của lớp
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
