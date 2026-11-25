"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Textarea } from "@/components/ui/textarea"
import type { CollectionTreeNode } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

export interface EditingCollectionNode {
  id?: string
  name: string
  parentId?: string | null
  description?: string
  isPremium?: boolean
}

export interface CollectionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingNode: EditingCollectionNode | null
  tree: CollectionTreeNode[]
  name: string
  onNameChange: (value: string) => void
  parentId: string
  onParentIdChange: (value: string) => void
  description: string
  onDescriptionChange: (value: string) => void
  isPremium: boolean
  onIsPremiumChange: (value: boolean) => void
  isPending: boolean
  onSubmit: (e: React.FormEvent) => void
}

export function CollectionFormDialog({
  open,
  onOpenChange,
  editingNode,
  tree,
  name,
  onNameChange,
  parentId,
  onParentIdChange,
  description,
  onDescriptionChange,
  isPremium,
  onIsPremiumChange,
  isPending,
  onSubmit,
}: CollectionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {editingNode?.id ? "Sửa thông tin bộ đề" : "Tạo bộ đề mới"}
            </DialogTitle>
            <DialogDescription>
              {editingNode?.id
                ? "Cập nhật tên hoặc bộ đề cha."
                : "Thêm bộ đề mới vào cây thư viện giáo trình."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label htmlFor="col-name" className="text-xs">
                Tên bộ đề *
              </Label>
              <Input
                id="col-name"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="Ví dụ: Cambridge, Cam 8, Vol 6..."
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="col-parent" className="text-xs">
                Thuộc bộ đề cha
              </Label>
              <select
                id="col-parent"
                value={parentId}
                onChange={(e) => onParentIdChange(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs"
              >
                <option value="root">Không (Đây là bộ đề gốc)</option>
                {tree
                  .filter((r) => r._id !== editingNode?.id)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                Hệ thống hỗ trợ 2 cấp: Gốc (vd: Cambridge) → Quyển con (vd: Cam
                8).
              </p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="col-desc" className="text-xs">
                Mô tả (tuỳ chọn)
              </Label>
              <Textarea
                id="col-desc"
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Mô tả bộ đề..."
                rows={2}
              />
            </div>

            {ENABLE_PREMIUM_TIERS && (
              <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                <Checkbox
                  id="col-is-premium"
                  checked={isPremium}
                  onCheckedChange={(checked) =>
                    onIsPremiumChange(checked === true)
                  }
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="col-is-premium"
                    className="cursor-pointer text-xs font-semibold"
                  >
                    Bộ đề Premium (chỉ tài khoản Premium)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Nếu bật, toàn bộ đề thi trong bộ đề (hoặc quyển con của nó)
                    chỉ học viên Premium mới có thể tự luyện tập.
                  </p>
                </div>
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
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending
                ? "Đang lưu..."
                : editingNode?.id
                  ? "Cập nhật"
                  : "Tạo mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
