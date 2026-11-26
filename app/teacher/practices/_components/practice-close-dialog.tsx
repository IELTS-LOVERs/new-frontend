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
import type { ExamListItem } from "@/lib/api/types"

export interface PracticeCloseDialogProps {
  target: ExamListItem | null
  onClose: () => void
  isPending: boolean
  onConfirm: () => Promise<void>
}

export function PracticeCloseDialog({
  target,
  onClose,
  isPending,
  onConfirm,
}: PracticeCloseDialogProps) {
  return (
    <AlertDialog
      open={!!target}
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
          <AlertDialogTitle className="font-heading text-base font-semibold">
            Xác nhận đóng bài luyện tập?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Bài luyện tập &quot;{target?.title}&quot; sẽ bị đóng và học sinh
            không thể bắt đầu bài làm mới.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="text-xs" disabled={isPending}>
            Hủy
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            disabled={isPending}
            className="text-xs font-semibold"
          >
            {isPending ? "Đang đóng..." : "Đóng bài luyện tập"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
