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
import type { ClassRosterStudent } from "@/lib/api/types"

export interface RemoveStudentDialogProps {
  target: ClassRosterStudent | null
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

export function RemoveStudentDialog({
  target,
  isPending,
  onClose,
  onConfirm,
}: RemoveStudentDialogProps) {
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Xoá học sinh khỏi lớp?
          </DialogTitle>
          <DialogDescription className="text-xs">
            {target?.fullName} sẽ không còn thấy bài tập của lớp. Lịch sử làm bài vẫn được giữ.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? "Đang xoá..." : "Xoá khỏi lớp"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
