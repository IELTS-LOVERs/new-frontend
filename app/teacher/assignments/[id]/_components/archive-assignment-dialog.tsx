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

export interface ArchiveAssignmentDialogProps {
  open: boolean
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ArchiveAssignmentDialog({
  open,
  isPending,
  onClose,
  onConfirm,
}: ArchiveAssignmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Lưu trữ đợt giao bài?
          </DialogTitle>
          <DialogDescription className="text-xs">
            Đợt giao sẽ chuyển sang trạng thái Lưu trữ, học sinh không thể bắt đầu lượt làm mới.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button size="sm" className="font-semibold" onClick={onConfirm} disabled={isPending}>
            {isPending ? "Đang lưu..." : "Lưu trữ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
