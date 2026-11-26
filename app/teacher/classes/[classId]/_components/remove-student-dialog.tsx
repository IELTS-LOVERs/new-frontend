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
    <AlertDialog
      open={!!target}
      onOpenChange={(v) => {
        if (!v && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold">
            Xoá học sinh khỏi lớp?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {target?.fullName} sẽ không còn thấy bài tập của lớp. Lịch sử làm bài vẫn được giữ.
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
            {isPending ? "Đang xoá..." : "Xoá khỏi lớp"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
