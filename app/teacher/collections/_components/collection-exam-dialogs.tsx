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
import type { CollectionDetailExam } from "@/lib/api/types"
import type { DeletingCollectionTarget } from "./collection-tree-panel"

export {
  EditExamPositionDialog,
  type EditExamPositionDialogProps,
} from "./collection-position-dialog"
export {
  MoveExamsDialog,
  type MoveExamsDialogProps,
} from "./collection-move-dialog"

export interface RemoveExamAlertDialogProps {
  removingExam: CollectionDetailExam | null
  onClose: () => void
  isPending: boolean
  onConfirm: () => Promise<void>
}

export function RemoveExamAlertDialog({
  removingExam,
  onClose,
  isPending,
  onConfirm,
}: RemoveExamAlertDialogProps) {
  return (
    <AlertDialog
      open={!!removingExam}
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
          <AlertDialogTitle>Gỡ bài thi khỏi bộ đề?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc muốn gỡ bài thi{" "}
            <strong>&quot;{removingExam?.title}&quot;</strong> khỏi bộ đề này?
            Bài thi sẽ vẫn tồn tại an toàn trong ngân hàng đề.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Huỷ bỏ</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            disabled={isPending}
          >
            {isPending ? "Đang gỡ..." : "Xác nhận gỡ"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export interface DeleteCollectionAlertDialogProps {
  deletingCol: DeletingCollectionTarget | null
  onClose: () => void
  isPending: boolean
  onConfirm: () => Promise<void>
}

export function DeleteCollectionAlertDialog({
  deletingCol,
  onClose,
  isPending,
  onConfirm,
}: DeleteCollectionAlertDialogProps) {
  return (
    <AlertDialog
      open={!!deletingCol}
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
          <AlertDialogTitle>Xác nhận xoá bộ đề?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn đang thực hiện xoá bộ đề{" "}
            <strong>&quot;{deletingCol?.name}&quot;</strong>.
            <br />
            <br />
            {deletingCol?.childCount && deletingCol.childCount > 0 ? (
              <span>
                Các bộ đề con ({deletingCol.childCount} bộ) sẽ tự động được đưa
                lên thành <strong>bộ đề gốc</strong>.{" "}
              </span>
            ) : null}
            Các bài thi trong bộ đề sẽ được gỡ liên kết an toàn và giữ nguyên
            trong ngân hàng đề.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Huỷ bỏ</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            disabled={isPending}
          >
            {isPending ? "Đang xoá..." : "Xác nhận xoá"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
