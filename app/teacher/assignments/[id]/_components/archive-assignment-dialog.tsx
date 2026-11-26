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
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold">
            Lưu trữ đợt giao bài?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Đợt giao sẽ chuyển sang trạng thái Lưu trữ, học sinh không thể bắt đầu lượt làm mới.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0 pt-2">
          <AlertDialogCancel disabled={isPending}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending ? "Đang lưu..." : "Lưu trữ"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
