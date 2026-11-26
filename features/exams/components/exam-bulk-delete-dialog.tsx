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

export interface ExamBulkDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deletableCount: number
  assignedCount: number
  keptPublishedCount: number
  keptAttemptsCount: number
  isBulkBusy: boolean
  onConfirm: () => Promise<void>
}

export function ExamBulkDeleteDialog({
  open,
  onOpenChange,
  deletableCount,
  assignedCount,
  keptPublishedCount,
  keptAttemptsCount,
  isBulkBusy,
  onConfirm,
}: ExamBulkDeleteDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isBulkBusy) onOpenChange(next)
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isBulkBusy) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Xác nhận xoá đề thi hàng loạt</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-xs text-muted-foreground pt-1">
              <p>
                Bạn có chắc chắn muốn xoá{" "}
                <strong className="text-foreground">
                  {deletableCount} đề thi
                </strong>{" "}
                đã chọn không?
              </p>
              <p className="text-destructive font-medium">
                Hành động này không thể hoàn tác. Các phần thi, câu hỏi và bài
                tập đã giao kèm sẽ bị xoá vĩnh viễn.
              </p>
              {assignedCount > 0 && (
                <p className="rounded-lg bg-[var(--warning-bg)] p-2 text-[var(--warning)]">
                  ⚠️ <strong>{assignedCount} đề đã giao cho lớp</strong> — các
                  bài tập giao kèm cũng sẽ bị xoá theo.
                </p>
              )}
              {keptPublishedCount > 0 && (
                <p className="rounded-lg bg-muted p-2 text-muted-foreground">
                  ℹ️ <strong>{keptPublishedCount} đề đã xuất bản</strong> không
                  thể xoá trực tiếp và sẽ được giữ lại an toàn. Hãy dùng “Sửa” để
                  chuyển về nháp trước.
                </p>
              )}
              {keptAttemptsCount > 0 && (
                <p className="rounded-lg bg-muted p-2 text-muted-foreground">
                  ℹ️ <strong>{keptAttemptsCount} đề đã có học sinh làm bài</strong>{" "}
                  sẽ được giữ lại. Chỉ quản trị viên mới có thể xoá cứng từng
                  đề.
                </p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBulkBusy}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            disabled={isBulkBusy}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isBulkBusy ? "Đang xoá..." : "Xác nhận xoá"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
