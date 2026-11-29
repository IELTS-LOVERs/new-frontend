"use client"

import * as React from "react"
import { IconCopy, IconPhoto } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatSize } from "@/lib/media-file"
import type { MediaPreviewItem } from "../media-library-helpers"

export interface MediaPreviewDialogProps {
  preview: MediaPreviewItem | null
  onClose: () => void
  onCopyUrl: (asset: { url?: string; originalName?: string }) => void
}

export function MediaPreviewDialog({
  preview,
  onClose,
  onCopyUrl,
}: MediaPreviewDialogProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)

  const showFallback =
    !preview?.url || (failedUrl !== null && failedUrl === preview.url)

  return (
    <Dialog open={!!preview} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-bold text-foreground">
            {preview?.originalName}
          </DialogTitle>
        </DialogHeader>
        {preview && (
          <div className="flex flex-col gap-4">
            <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40 p-2">
              {showFallback ? (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-muted-foreground">
                  <IconPhoto size={28} />
                  <p className="text-xs">
                    Không tải được hình ảnh xem trước. URL có thể đã hết hạn.
                  </p>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  alt={preview.originalName ?? ""}
                  onError={() => setFailedUrl(preview.url ?? null)}
                  className="max-h-[60vh] w-full rounded-lg object-contain"
                />
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono">
                {preview.sizeLabel ?? formatSize(preview.size)} ·{" "}
                {preview.mimeType}
              </span>
              <Button
                variant="default"
                size="sm"
                className="gap-2 font-semibold text-xs"
                onClick={() => onCopyUrl(preview)}
                disabled={!preview.url}
              >
                <IconCopy size={14} />
                <span>Sao chép URL</span>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
