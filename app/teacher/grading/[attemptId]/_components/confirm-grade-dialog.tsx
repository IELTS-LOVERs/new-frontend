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

export interface ConfirmGradeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  hasTask1: boolean
  hasTask2: boolean
  effectiveTask1Score: string | null
  effectiveTask2Score: string | null
  previewOverall: string | null
  isPending: boolean
  onConfirm: () => void
}

export function ConfirmGradeDialog({
  open,
  onOpenChange,
  hasTask1,
  hasTask2,
  effectiveTask1Score,
  effectiveTask2Score,
  previewOverall,
  isPending,
  onConfirm,
}: ConfirmGradeDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!isPending}
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">Xác nhận lưu điểm?</DialogTitle>
          <DialogDescription className="text-xs">
            Điểm Writing và điểm Overall sẽ được cập nhật ngay sau khi xác nhận. Vui lòng kiểm
            tra kỹ band điểm và nhận xét.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          {hasTask1 && (
            <p className="text-muted-foreground">
              Task 1:{" "}
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {effectiveTask1Score ?? "Chưa chấm"}
              </span>
            </p>
          )}
          {hasTask2 && (
            <p className="text-muted-foreground">
              Task 2:{" "}
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {effectiveTask2Score ?? "Chưa chấm"}
              </span>
            </p>
          )}
          <p className="text-muted-foreground">
            Writing (dự kiến):{" "}
            <span className="font-mono font-semibold text-primary tabular-nums">
              {previewOverall ?? "—"}
            </span>
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Kiểm tra lại
          </Button>
          <Button className="font-semibold" disabled={isPending} onClick={onConfirm}>
            {isPending ? "Đang lưu..." : "Xác nhận lưu điểm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
