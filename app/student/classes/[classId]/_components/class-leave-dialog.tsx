"use client"

import * as React from "react"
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

interface ClassLeaveDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  classNameLabel: string
  classCode: string
  isPending: boolean
  onConfirm: () => void
}

export function ClassLeaveDialog({
  open,
  onOpenChange,
  classNameLabel,
  classCode,
  isPending,
  onConfirm,
}: ClassLeaveDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isPending) onOpenChange(nextOpen)
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Rời lớp học?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn sẽ không còn thấy bài tập của lớp “{classNameLabel}”. Muốn tham gia
            lại, hãy dùng mã lớp {classCode}.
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
            {isPending ? "Đang rời lớp…" : "Rời lớp"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
