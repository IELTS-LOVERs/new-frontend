"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface ExtendDeadlineDialogProps {
  open: boolean
  examTitle?: string
  defaultDeadline: string
  dialogKey: string
  isPending: boolean
  onClose: () => void
  onConfirm: (deadlineInput: string) => void | Promise<void>
}

function ExtendDeadlineForm({
  examTitle,
  defaultDeadline,
  isPending,
  onClose,
  onConfirm,
}: Omit<ExtendDeadlineDialogProps, "open" | "dialogKey">) {
  const [deadlineInput, setDeadlineInput] = React.useState(defaultDeadline)

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-heading text-base font-bold">
          Gia hạn hạn nộp
        </DialogTitle>
        <DialogDescription className="text-xs">
          Chọn thời hạn mới cho đợt giao <strong>{examTitle}</strong>.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5 py-2">
        <Label className="text-xs">Hạn nộp mới</Label>
        <Input
          type="datetime-local"
          value={deadlineInput}
          disabled={isPending}
          onChange={(e) => setDeadlineInput(e.target.value)}
          className="h-10 text-sm"
        />
      </div>
      <DialogFooter className="gap-2 sm:gap-0">
        <Button variant="outline" size="sm" disabled={isPending} onClick={onClose}>
          Hủy
        </Button>
        <Button
          size="sm"
          className="font-semibold"
          onClick={() => void onConfirm(deadlineInput)}
          disabled={isPending}
        >
          {isPending ? "Đang lưu..." : "Gia hạn"}
        </Button>
      </DialogFooter>
    </>
  )
}

export function ExtendDeadlineDialog({
  open,
  examTitle,
  defaultDeadline,
  dialogKey,
  isPending,
  onClose,
  onConfirm,
}: ExtendDeadlineDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onClose()
      }}
    >
      <DialogContent
        className="max-w-sm"
        showCloseButton={!isPending}
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        {open && (
          <ExtendDeadlineForm
            key={dialogKey}
            examTitle={examTitle}
            defaultDeadline={defaultDeadline}
            isPending={isPending}
            onClose={onClose}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
