"use client"

import Link from "next/link"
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
    <Dialog open={!!deletingClass} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold text-destructive">
            Xác nhận xóa lớp học
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Bạn có chắc chắn muốn xóa lớp học{" "}
            <strong className="text-foreground">{deletingClass?.name}</strong> (Mã:{" "}
            {deletingClass?.code})? Hành động này sẽ gỡ bỏ liên kết học sinh và không thể hoàn tác.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={onConfirm}
            className="font-bold"
            disabled={isPending}
          >
            {isPending ? "Đang xóa..." : "Xóa lớp"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
