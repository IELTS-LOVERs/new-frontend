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
import type { MoveTargetOption } from "../collection-helpers"
import type { DeletingCollectionTarget } from "./collection-tree-panel"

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
    <Dialog open={!!editingExam} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base">
              Chỉnh sửa vị trí trong bộ đề
            </DialogTitle>
            <DialogDescription className="text-xs">
              Thay đổi số Test, Part / Passage và thứ tự hiển thị của bài thi.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="font-medium border-b pb-2 text-foreground truncate">
              {editingExam?.title}
            </div>

            <div className="space-y-1">
              <Label htmlFor="edit-test" className="text-xs">
                Test số
              </Label>
              <Input
                id="edit-test"
                type="number"
                min="1"
                value={testNumber}
                onChange={(e) => onTestNumberChange(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="edit-part" className="text-xs">
                Part / Passage số
              </Label>
              <Input
                id="edit-part"
                type="number"
                min="1"
                max="4"
                value={part}
                onChange={(e) => onPartChange(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="edit-order" className="text-xs">
                Thứ tự sắp xếp (orderIndex)
              </Label>
              <Input
                id="edit-order"
                type="number"
                min="0"
                value={orderIndex}
                onChange={(e) => onOrderIndexChange(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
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
      <AlertDialogContent>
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
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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
      <AlertDialogContent>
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
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={isPending}
          >
            {isPending ? "Đang xoá..." : "Xác nhận xoá"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export interface MoveExamsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeCollectionName: string | undefined
  selectedCount: number
  moveTargets: MoveTargetOption[]
  moveTargetColId: string
  onMoveTargetColIdChange: (value: string) => void
  isPending: boolean
  onConfirm: () => void
}

export function MoveExamsDialog({
  open,
  onOpenChange,
  activeCollectionName,
  selectedCount,
  moveTargets,
  moveTargetColId,
  onMoveTargetColIdChange,
  isPending,
  onConfirm,
}: MoveExamsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Chuyển đề thi sang bộ đề khác</DialogTitle>
          <DialogDescription>
            Đang chọn <strong>{selectedCount}</strong> đề thi từ &quot;
            {activeCollectionName}&quot;. Chọn bộ đề hoặc quyển con đích:
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2 text-xs">
          {moveTargets.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-3 text-muted-foreground">
              Chưa có bộ đề / quyển con đích nào phù hợp. Hãy bấm &quot;Thêm bộ
              đề con&quot; trước rồi quay lại chuyển đề.
            </p>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="move-target" className="text-xs">
                Bộ đề đích
              </Label>
              <select
                id="move-target"
                value={moveTargetColId}
                onChange={(e) => onMoveTargetColIdChange(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs shadow-xs"
              >
                {moveTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Huỷ
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!moveTargetColId || moveTargets.length === 0 || isPending}
            onClick={onConfirm}
          >
            {isPending ? "Đang chuyển..." : "Xác nhận chuyển"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
