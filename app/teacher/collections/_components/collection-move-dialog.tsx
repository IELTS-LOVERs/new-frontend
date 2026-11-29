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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { MoveTargetOption } from "../collection-helpers"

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
          <DialogTitle>Chuyển đề thi sang bộ đề khác</DialogTitle>
          <DialogDescription>
            Đang chọn <strong>{selectedCount}</strong> đề thi từ &quot;
            {activeCollectionName}&quot;. Chọn bộ đề hoặc quyển con đích:
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2 text-xs">
          {moveTargets.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-3 text-muted-foreground">
              Chưa có bộ đề / quyển con đích nào phù hợp. Hãy bấm &quot;Thêm bộ
              đề con&quot; trước rồi quay lại chuyển đề.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="move-target" className="text-xs">
                Bộ đề đích
              </Label>
              <Select
                value={moveTargetColId}
                onValueChange={onMoveTargetColIdChange}
                disabled={isPending}
              >
                <SelectTrigger id="move-target" className="w-full text-xs">
                  <SelectValue placeholder="-- Chọn bộ đề đích --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {moveTargets.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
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
