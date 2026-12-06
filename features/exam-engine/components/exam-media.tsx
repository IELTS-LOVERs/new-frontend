"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { dedupeMediaItems } from "@/features/exam-engine/lib/exam-flow"
import { cn } from "@/lib/utils"
import { IconPhoto, IconRefresh, IconZoomIn } from "@tabler/icons-react"
import type { MediaItem } from "@/lib/api/types"

/**
 * #12: exam images can fail on mobile (expired presign, flaky network). Retry
 * once, then show a readable placeholder instead of a broken-image icon.
 * HTTPS pages also surface mixed-content HTTP URLs clearly.
 *
 * Presigned MinIO/S3 URLs sign their whole query string, so appending a
 * cache-buster would make the retry 403. For those we remount the <img> with
 * the same URL instead; only unsigned (public) URLs get `_retry=`.
 */
export function ExamImage({
  src,
  alt,
  className,
  zoomable = false,
}: {
  src: string
  alt: string
  className?: string
  zoomable?: boolean
}) {
  const [reloadKey, setReloadKey] = React.useState(0)
  const [failed, setFailed] = React.useState(false)
  const [mixedContent, setMixedContent] = React.useState(false)
  const [zoomOpen, setZoomOpen] = React.useState(false)
  const [prevSrc, setPrevSrc] = React.useState(src)

  // Reset retry state when the API hands us a new presigned URL.
  if (prevSrc !== src) {
    setPrevSrc(src)
    setReloadKey(0)
    setFailed(false)
    setMixedContent(false)
    setZoomOpen(false)
  }

  const retry = () => {
    setFailed(false)
    setMixedContent(false)
    setReloadKey((value) => value + 1)
  }

  if (failed) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-5 text-center",
          className
        )}
      >
        <IconPhoto size={24} className="text-muted-foreground" />
        <p className="text-xs font-semibold text-foreground">
          Không tải được hình ảnh
        </p>
        <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
          {mixedContent
            ? "Hình ảnh đang dùng liên kết HTTP nên bị trình duyệt chặn khi trang chạy HTTPS. Vui lòng báo giáo viên."
            : "Kết nối có thể bị gián đoạn. Hãy thử tải lại hình ảnh."}
        </p>
        {!mixedContent && (
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            <IconRefresh size={13} className="mr-1" />
            Thử lại
          </Button>
        )}
      </div>
    )
  }

  const isPresigned = /[?&](X-Amz-Signature|Signature)=/i.test(src)
  const url =
    reloadKey > 0 && !isPresigned
      ? `${src}${src.includes("?") ? "&" : "?"}_retry=${reloadKey}`
      : src

  const imgEl = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={reloadKey}
      src={url}
      alt={alt}
      loading="eager"
      decoding="async"
      className={cn(className, zoomable && "cursor-zoom-in")}
      onError={() => {
        if (reloadKey < 1) {
          setReloadKey(reloadKey + 1)
          return
        }
        setMixedContent(
          typeof window !== "undefined" &&
            window.location.protocol === "https:" &&
            /^http:\/\//i.test(src)
        )
        setFailed(true)
      }}
    />
  )

  if (!zoomable) return imgEl

  return (
    <>
      <button
        type="button"
        onClick={() => setZoomOpen(true)}
        className="group relative block w-full cursor-zoom-in rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`Phóng to ${alt}`}
      >
        {imgEl}
        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground shadow-xs opacity-85 transition-opacity group-hover:opacity-100">
          <IconZoomIn className="size-3" aria-hidden />
          Phóng to
        </span>
      </button>

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-4xl p-3 sm:p-5">
          <DialogTitle className="text-xs font-medium text-muted-foreground">
            {alt}
          </DialogTitle>
          <div className="max-h-[80vh] overflow-auto rounded-md bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={alt}
              className="mx-auto max-h-[75vh] w-auto object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * Render illustration images (presigned URLs from the API) for a section or a
 * question group. Renders nothing when there are no image items.
 */
export function MediaImages({
  media,
  className,
  imageClassName,
  zoomable = false,
}: {
  media?: MediaItem[]
  className?: string
  imageClassName?: string
  zoomable?: boolean
}) {
  const images = dedupeMediaItems(
    (media ?? []).filter((m) => m.type === "image")
  )
  if (images.length === 0) return null
  return (
    <div className={cn("space-y-3", className)}>
      {images.map((m) => (
        <ExamImage
          key={m.id}
          src={m.url}
          alt={m.originalName || "Hình ảnh minh hoạ"}
          zoomable={zoomable}
          className={cn("w-full rounded-lg border border-border", imageClassName)}
        />
      ))}
    </div>
  )
}
