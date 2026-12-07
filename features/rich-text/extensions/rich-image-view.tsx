"use client"

import * as React from "react"
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react"
import {
  IconAlertCircle,
  IconLoader2,
  IconPhoto,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { clampWidthPct } from "../style-utils"
import { RichImageContext } from "./rich-image"

const WIDTH_PRESETS = [50, 75, 100] as const

export function RichImageNodeView({
  node,
  selected,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const attrs = node.attrs as {
    mediaId?: string | null
    src?: string | null
    alt?: string | null
    caption?: string | null
    widthPct?: number | null
    uploadId?: string | null
    uploading?: boolean
    error?: string | null
  }

  const { richMedia, onRetryUpload } = React.useContext(RichImageContext)

  const resolvedSrc =
    (typeof attrs.src === "string" && attrs.src.trim() ? attrs.src : undefined) ??
    (attrs.mediaId ? richMedia?.[attrs.mediaId] : undefined)

  const widthPct = clampWidthPct(attrs.widthPct) ?? 100
  const isEditable = editor.isEditable
  const isUploading = Boolean(attrs.uploading)
  const errorMsg = typeof attrs.error === "string" && attrs.error ? attrs.error : null

  return (
    <NodeViewWrapper
      className="my-3 flex flex-col items-center"
      data-drag-handle
    >
      <figure
        className={cn(
          "group relative max-w-full overflow-hidden rounded-lg border border-border bg-muted/20 transition-shadow",
          selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
        )}
        style={{ width: `${widthPct}%` }}
      >
        {resolvedSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={attrs.alt ?? ""}
            className={cn(
              "block h-auto w-full object-contain",
              isUploading && "opacity-60"
            )}
            draggable={false}
          />
        ) : (
          <div className="flex min-h-28 flex-col items-center justify-center gap-1.5 bg-muted/40 p-4 text-xs text-muted-foreground">
            <IconPhoto className="size-6 opacity-60" aria-hidden />
            <span>{attrs.mediaId ? "Đang tải hình ảnh…" : "Hình ảnh trống"}</span>
          </div>
        )}

        {isUploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background/75 p-3 text-center backdrop-blur-[1px]">
            <IconLoader2 className="size-5 animate-spin text-primary" aria-hidden />
            <span className="text-xs font-medium text-foreground">
              Đang tải ảnh lên…
            </span>
          </div>
        )}

        {errorMsg && !isUploading && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <IconAlertCircle className="size-4 shrink-0" aria-hidden />
              {errorMsg}
            </span>
            {isEditable && (
              <div className="flex items-center gap-1.5">
                {attrs.uploadId && onRetryUpload && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    onClick={() => onRetryUpload(attrs.uploadId!)}
                  >
                    <IconRefresh data-icon="inline-start" aria-hidden />
                    Thử lại
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  onClick={() => deleteNode()}
                >
                  <IconTrash data-icon="inline-start" aria-hidden />
                  Xoá
                </Button>
              </div>
            )}
          </div>
        )}

        {isEditable && !isUploading && !errorMsg && (
          <div
            className={cn(
              "absolute top-2 right-2 flex items-center gap-1 rounded-md border border-border bg-background/95 p-1 shadow-xs transition-opacity",
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
            )}
            contentEditable={false}
          >
            {WIDTH_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => updateAttributes({ widthPct: pct })}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                  widthPct === pct
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                title={`Chiều rộng ${pct}%`}
              >
                {pct}%
              </button>
            ))}
            <button
              type="button"
              onClick={() => deleteNode()}
              aria-label="Xoá hình ảnh"
              title="Xoá hình ảnh"
              className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <IconTrash className="size-3.5" aria-hidden />
            </button>
          </div>
        )}

        {attrs.caption && (
          <figcaption className="border-t border-border bg-muted/20 px-3 py-1.5 text-center text-xs text-muted-foreground">
            {attrs.caption}
          </figcaption>
        )}
      </figure>
    </NodeViewWrapper>
  )
}
