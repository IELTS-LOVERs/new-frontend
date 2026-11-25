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

export interface DeleteAssignmentDialogProps {
  open: boolean
  examTitle?: string
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteAssignmentDialog({
  open,
  examTitle,
  isPending,
  onClose,
  onConfirm,
}: DeleteAssignmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold text-destructive">
            Xác nhận xoá đợt giao bài
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Bạn có chắc chắn muốn xoá đợt giao{" "}
            <strong className="text-foreground">{examTitle}</strong>? Hành động này không thể
            hoàn tác.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="font-bold"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? "Đang xoá..." : "Xoá đợt giao"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export interface DeleteAssignmentBlockedDialogProps {
  open: boolean
  examTitle?: string
  viewProgressHref?: string
  onClose: () => void
}

export function DeleteAssignmentBlockedDialog({
  open,
  examTitle,
  viewProgressHref,
  onClose,
}: DeleteAssignmentBlockedDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Không thể xoá đợt giao bài
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {examTitle ? (
              <>
                Đợt giao <strong className="text-foreground">{examTitle}</strong> đang có học sinh
                làm bài. Vui lòng lưu trữ đợt giao thay vì xoá.
              </>
            ) : (
              "Đợt giao đang có học sinh làm bài. Vui lòng lưu trữ thay vì xoá."
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          {viewProgressHref && (
            <Button size="sm" className="font-semibold" asChild>
              <Link href={viewProgressHref}>Xem tiến độ</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
