"use client"

import * as React from "react"
import { toast } from "sonner"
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
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassSummary } from "@/lib/api/types"
import { useUpdateClassMutation } from "@/hooks/use-classes"

export interface EditClassDialogProps {
  editingClass: ClassSummary | null
  onClose: () => void
}

function EditClassForm({
  editingClass,
  editMutation,
  onClose,
}: {
  editingClass: ClassSummary
  editMutation: ReturnType<typeof useUpdateClassMutation>
  onClose: () => void
}) {
  const [editName, setEditName] = React.useState(editingClass.name)
  const [editDesc, setEditDesc] = React.useState(editingClass.description || "")

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editName.trim() || editMutation.isPending) return

    try {
      await editMutation.mutateAsync({
        name: editName.trim(),
        description: editDesc.trim() || undefined,
      })
      toast.success(`Đã cập nhật thông tin lớp "${editName}"`)
      onClose()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật lớp học. Vui lòng thử lại."))
    }
  }

  return (
    <form onSubmit={handleSaveEdit}>
      <DialogHeader>
        <DialogTitle className="font-heading text-lg font-bold">
          Chỉnh sửa thông tin lớp học
        </DialogTitle>
        <DialogDescription className="text-xs">
          Cập nhật tên và mô tả chi tiết của lớp học.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-name" className="text-xs font-medium">
            Tên lớp học <span className="text-destructive">*</span>
          </Label>
          <Input
            id="edit-name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            disabled={editMutation.isPending}
            required
            className="h-10 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-desc" className="text-xs font-medium">
            Mô tả lớp học
          </Label>
          <Input
            id="edit-desc"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            placeholder="Mục tiêu band điểm, lịch học..."
            disabled={editMutation.isPending}
            className="h-10 text-sm"
          />
        </div>
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={editMutation.isPending}
          onClick={onClose}
        >
          Hủy
        </Button>
        <Button type="submit" size="sm" className="font-bold" disabled={editMutation.isPending}>
          {editMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function EditClassDialog({ editingClass, onClose }: EditClassDialogProps) {
  const editMutation = useUpdateClassMutation(editingClass?.id ?? "")

  return (
    <Dialog
      open={!!editingClass}
      onOpenChange={(open) => {
        if (!open && !editMutation.isPending) onClose()
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!editMutation.isPending}
        onEscapeKeyDown={(e) => {
          if (editMutation.isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (editMutation.isPending) e.preventDefault()
        }}
      >
        {editingClass && (
          <EditClassForm
            key={editingClass.id}
            editingClass={editingClass}
            editMutation={editMutation}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
