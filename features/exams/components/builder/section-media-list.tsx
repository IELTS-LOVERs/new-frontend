"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { IconMusic, IconPlus, IconTrash } from "@tabler/icons-react"
import type { BuilderSection, MediaItem } from "@/lib/api/types"

export interface SectionMediaListProps {
  active: BuilderSection
  activeIndex: number
  activeMedia: MediaItem[]
  activeAudio: MediaItem[]
  activeImages: MediaItem[]
  examReadonly: boolean
  onRemoveSectionMedia: (index: number, mediaId: string) => void
  onOpenMediaPicker: () => void
  onOpenImagePicker: () => void
}

export function SectionMediaList({
  active,
  activeIndex,
  activeMedia,
  activeAudio,
  activeImages,
  examReadonly,
  onRemoveSectionMedia,
  onOpenMediaPicker,
  onOpenImagePicker,
}: SectionMediaListProps) {
  return (
    <>
      {active.skill === "listening" && (
        <div className="flex flex-col gap-2">
          <Label className="text-xs">Audio của phần</Label>
          <div className="flex flex-col gap-2">
            {activeAudio.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2"
              >
                <IconMusic size={16} className="shrink-0 text-primary" />
                <span className="flex-1 truncate text-xs font-medium">
                  {m.originalName}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Gỡ tệp audio ${m.originalName}`}
                  disabled={examReadonly}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => onRemoveSectionMedia(activeIndex, m.id)}
                >
                  <IconTrash aria-hidden />
                </Button>
              </div>
            ))}
            {activeAudio.length === 0 &&
              activeMedia.length === 0 &&
              (active.mediaIds ?? []).length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {active.mediaIds!.length} tệp audio đã gắn (id:{" "}
                  {active.mediaIds!.join(", ")})
                </p>
              )}
            <div>
              <Button
                variant="outline"
                size="sm"
                disabled={examReadonly}
                className="text-xs"
                onClick={onOpenMediaPicker}
              >
                <IconPlus data-icon="inline-start" aria-hidden />
                Chọn audio từ thư viện
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label className="text-xs">Ảnh minh hoạ của phần</Label>
        <div className="flex flex-col gap-2">
          {activeImages.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.url}
                alt={m.originalName || "Ảnh minh hoạ"}
                className="h-12 w-16 shrink-0 rounded-md border border-border object-cover"
              />
              <span className="flex-1 truncate text-xs font-medium">
                {m.originalName || "Ảnh minh hoạ"}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Gỡ ảnh ${m.originalName || "minh họa"}`}
                disabled={examReadonly}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onRemoveSectionMedia(activeIndex, m.id)}
              >
                <IconTrash aria-hidden />
              </Button>
            </div>
          ))}
          {activeImages.length === 0 &&
            activeMedia.length === 0 &&
            (active.mediaIds ?? []).length > 0 && (
              <p className="text-xs text-muted-foreground">
                {active.mediaIds!.length} tệp đã gắn (id: {active.mediaIds!.join(", ")})
              </p>
            )}
          <div>
            <Button
              variant="outline"
              size="sm"
              disabled={examReadonly}
              className="text-xs"
              onClick={onOpenImagePicker}
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              Chọn ảnh minh hoạ
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
