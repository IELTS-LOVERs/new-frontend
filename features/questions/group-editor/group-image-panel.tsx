"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { IconPhoto, IconTrash } from "@tabler/icons-react"
import type { MediaItem } from "@/lib/api/types"
import { LabellingLabelsConfig, type LabelItem } from "./pool-config-editor"

export interface GroupImagePanelProps {
  groupImage: MediaItem | undefined
  imageMediaId?: string
  examReadonly: boolean
  onOpenMediaPicker: () => void
  onRemoveImage: () => void
}

export function GroupImagePanel({
  groupImage,
  imageMediaId,
  examReadonly,
  onOpenMediaPicker,
  onRemoveImage,
}: GroupImagePanelProps) {
  return (
    <div className="space-y-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label className="text-xs font-semibold text-foreground">
            Ảnh của nhóm
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Biểu đồ / hình minh hoạ hiển thị kèm nhóm này (PNG, JPG).
          </p>
        </div>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenMediaPicker}
            className="h-7 shrink-0 gap-1.5 text-xs"
          >
            <IconPhoto size={12} /> Chọn ảnh
          </Button>
        )}
      </div>

      {groupImage ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={groupImage.url}
            alt={groupImage.originalName || "Ảnh của nhóm"}
            className="h-14 w-20 shrink-0 rounded-md border border-border object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">
              {groupImage.originalName || "Ảnh của nhóm"}
            </p>
            {imageMediaId && (
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                ID: {imageMediaId}
              </p>
            )}
          </div>
          {!examReadonly && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Gỡ ảnh của nhóm"
              onClick={onRemoveImage}
              className="text-muted-foreground hover:text-destructive"
            >
              <IconTrash size={13} aria-hidden />
            </Button>
          )}
        </div>
      ) : imageMediaId ? (
        <p className="text-xs text-muted-foreground">
          Đã gắn ảnh (ID: <span className="font-mono">{imageMediaId}</span>)
        </p>
      ) : (
        <p className="text-[11px] text-muted-foreground">Chưa gắn ảnh.</p>
      )}
    </div>
  )
}

export interface LabellingImagePanelProps {
  imageMediaId?: string
  labels: LabelItem[]
  examReadonly: boolean
  onOpenMediaPicker: () => void
  onAddLabel: () => void
  onRemoveLabel: (index: number) => void
  onUpdateLabelText: (index: number, label: string) => void
}

export function LabellingImagePanel({
  imageMediaId,
  labels,
  examReadonly,
  onOpenMediaPicker,
  onAddLabel,
  onRemoveLabel,
  onUpdateLabelText,
}: LabellingImagePanelProps) {
  return (
    <div className="space-y-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">
          Hình ảnh bản đồ / sơ đồ
        </Label>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenMediaPicker}
            className="h-7 gap-1.5 text-xs"
          >
            <IconPhoto size={12} /> Chọn ảnh từ thư viện
          </Button>
        )}
      </div>

      {imageMediaId && (
        <p className="text-xs text-muted-foreground">
          Đã gắn ảnh (ID: <span className="font-mono">{imageMediaId}</span>)
        </p>
      )}

      <LabellingLabelsConfig
        labels={labels}
        examReadonly={examReadonly}
        onAddLabel={onAddLabel}
        onRemoveLabel={onRemoveLabel}
        onUpdateLabelText={onUpdateLabelText}
      />
    </div>
  )
}
