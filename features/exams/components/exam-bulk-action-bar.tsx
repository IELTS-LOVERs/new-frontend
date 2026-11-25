"use client"

import { IconCopy, IconLock, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"

export interface ExamBulkActionBarProps {
  selectedCount: number
  selectedPublishedCount: number
  selectedDeletableCount: number
  isBulkBusy: boolean
  onClearSelection: () => void
  onBulkClone: () => void
  onBulkUnpublish: () => void
  onBulkClose: () => void
  onOpenBulkDelete: () => void
}

export function ExamBulkActionBar({
  selectedCount,
  selectedPublishedCount,
  selectedDeletableCount,
  isBulkBusy,
  onClearSelection,
  onBulkClone,
  onBulkUnpublish,
  onBulkClose,
  onOpenBulkDelete,
}: ExamBulkActionBarProps) {
  if (selectedCount === 0) return null

  return (
    <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 duration-200">
      <div className="flex items-center gap-2 border-r border-border pr-3">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
          {selectedCount}
        </span>
        <span className="text-xs font-medium text-foreground whitespace-nowrap">
          Đã chọn {selectedCount} đề
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearSelection}
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          Bỏ chọn
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={isBulkBusy}
          onClick={onBulkClone}
          className="h-8 gap-1.5 text-xs font-medium"
        >
          <IconCopy size={14} />
          <span>Nhân bản</span>
        </Button>

        {selectedPublishedCount > 0 && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={isBulkBusy}
              onClick={onBulkUnpublish}
              className="h-8 gap-1.5 text-xs font-medium"
            >
              <IconLock size={14} />
              <span>Về nháp ({selectedPublishedCount})</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isBulkBusy}
              onClick={onBulkClose}
              className="h-8 gap-1.5 text-xs font-medium"
            >
              <IconLock size={14} />
              <span>Đóng đề ({selectedPublishedCount})</span>
            </Button>
          </>
        )}

        <Button
          variant="destructive"
          size="sm"
          disabled={isBulkBusy || selectedDeletableCount === 0}
          onClick={onOpenBulkDelete}
          className="h-8 gap-1.5 text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
        >
          <IconTrash size={14} />
          <span>Xoá ({selectedDeletableCount})</span>
        </Button>
      </div>
      {selectedDeletableCount === 0 && (
        <p className="max-w-56 text-[11px] leading-snug text-muted-foreground">
          Không có đề nháp/đã đóng nào có thể xoá. Đề đã xuất bản hoặc đã có
          bài làm cần xử lý riêng.
        </p>
      )}
    </div>
  )
}
