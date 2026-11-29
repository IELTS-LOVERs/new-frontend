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
import type { CollectionDetailExam } from "@/lib/api/types"

export interface EditExamPositionDialogProps {
  editingExam: CollectionDetailExam | null
  onClose: () => void
  testNumber: string
  onTestNumberChange: (value: string) => void
  part: string
  onPartChange: (value: string) => void
  orderIndex: string
  onOrderIndexChange: (value: string) => void
  isPending: boolean
  onSubmit: (e: React.FormEvent) => void
}

export function EditExamPositionDialog({
  editingExam,
  onClose,
  testNumber,
  onTestNumberChange,
  part,
  onPartChange,
  orderIndex,
  onOrderIndexChange,
  isPending,
  onSubmit,
}: EditExamPositionDialogProps) {
  return (
    <Dialog
      open={!!editingExam}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose()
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
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="text-base">
              Chỉnh sửa vị trí trong bộ đề
            </DialogTitle>
            <DialogDescription className="text-xs">
              Thay đổi Đề số, Phần (Part / Passage) và thứ tự hiển thị của bài
              thi.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-xs">
            <div className="truncate border-b pb-2 font-medium text-foreground">
              {editingExam?.title}
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-test" className="text-xs">
                Đề số
              </Label>
              <Input
                id="edit-test"
                type="number"
                min="1"
                value={testNumber}
                onChange={(e) => onTestNumberChange(e.target.value)}
                disabled={isPending}
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-part" className="text-xs">
                Phần (Part / Passage)
              </Label>
              <Input
                id="edit-part"
                type="number"
                min="1"
                max="4"
                value={part}
                onChange={(e) => onPartChange(e.target.value)}
                disabled={isPending}
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-order" className="text-xs">
                Thứ tự hiển thị
              </Label>
              <Input
                id="edit-order"
                type="number"
                min="0"
                value={orderIndex}
                onChange={(e) => onOrderIndexChange(e.target.value)}
                disabled={isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={onClose}
            >
              Huỷ
            </Button>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
