"use client"

import * as React from "react"
import {
  IconCopy,
  IconEye,
  IconMusic,
  IconPhoto,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PaginatedMeta } from "@/lib/api/assignments"
import type { MediaListItem } from "@/lib/api/media"
import { formatDateShort } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  getMediaRowMeta,
  type MediaPreviewItem,
  type UploadingItem,
} from "../media-library-helpers"
import { MediaUploadingRow } from "./media-uploading-row"

export interface MediaLibraryTableProps {
  tab: string
  uploadingForTab: UploadingItem[]
  items: MediaListItem[]
  meta: PaginatedMeta | undefined
  page: number
  totalPages: number
  playingId: string | null
  isDeletePending: boolean
  onRetryUpload: (item: UploadingItem) => void
  onDiscardUpload: (item: UploadingItem) => void
  onTogglePlay: (asset: MediaListItem) => void
  onPreview: (asset: MediaPreviewItem) => void
  onCopyUrl: (asset: { url?: string; originalName?: string }) => void
  onRequestDelete: (asset: MediaListItem) => void
  onPageChange: (nextPage: number) => void
}

export function MediaLibraryTable({
  tab,
  uploadingForTab,
  items,
  meta,
  page,
  totalPages,
  playingId,
  isDeletePending,
  onRetryUpload,
  onDiscardUpload,
  onTogglePlay,
  onPreview,
  onCopyUrl,
  onRequestDelete,
  onPageChange,
}: MediaLibraryTableProps) {
  const [failedUrls, setFailedUrls] = React.useState<Record<string, true>>({})

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-[64px] text-center">
                {tab === "audio" ? "Phát" : "Xem"}
              </TableHead>
              <TableHead className="min-w-[280px]">Tên tệp</TableHead>
              <TableHead className="w-[110px]">Dung lượng</TableHead>
              <TableHead className="w-[130px]">Ngày tải lên</TableHead>
              <TableHead className="w-[140px] text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {uploadingForTab.map((u) => (
              <MediaUploadingRow
                key={u.localId}
                item={u}
                onRetry={onRetryUpload}
                onDiscard={onDiscardUpload}
              />
            ))}

            {items.map((asset) => {
              const { isAudio, isReady, uploadedAt, sizeLabel, mimeLabel } =
                getMediaRowMeta(asset)
              const isPlaying = playingId === asset.id
              const imageFailed = !asset.url || Boolean(failedUrls[asset.url])

              return (
                <TableRow
                  key={asset.id}
                  className="transition-colors hover:bg-muted/20"
                >
                  <TableCell className="py-2.5 text-center">
                    {isAudio ? (
                      <button
                        type="button"
                        onClick={() => isReady && onTogglePlay(asset)}
                        disabled={!isReady}
                        title={
                          !isReady
                            ? "Đang tải lên…"
                            : isPlaying
                              ? "Tạm dừng"
                              : "Phát thử âm thanh"
                        }
                        className={cn(
                          "mx-auto flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                          isPlaying
                            ? "bg-primary text-primary-foreground"
                            : isReady
                              ? "bg-primary/10 text-primary hover:bg-primary hover:text-white"
                              : "cursor-not-allowed bg-muted text-muted-foreground"
                        )}
                      >
                        {isPlaying ? (
                          <IconPlayerPause size={15} />
                        ) : (
                          <IconPlayerPlay size={15} />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          isReady &&
                          onPreview({
                            ...asset,
                            sizeLabel,
                          })
                        }
                        disabled={!isReady}
                        title="Bấm để xem kích thước lớn"
                        className="relative mx-auto block size-8 overflow-hidden rounded-lg border border-border bg-muted transition-opacity hover:opacity-85"
                      >
                        {imageFailed ? (
                          <span className="flex size-full items-center justify-center text-muted-foreground">
                            <IconPhoto size={14} />
                          </span>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={asset.url}
                            alt={asset.originalName ?? ""}
                            onError={() =>
                              setFailedUrls((prev) => ({
                                ...prev,
                                [asset.url]: true,
                              }))
                            }
                            className="size-full object-cover"
                          />
                        )}
                      </button>
                    )}
                  </TableCell>

                  <TableCell className="py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        {isAudio ? (
                          <IconMusic size={14} />
                        ) : (
                          <IconPhoto size={14} />
                        )}
                      </span>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="max-w-sm truncate font-heading text-xs font-semibold text-foreground">
                          {asset.originalName}
                        </p>
                        <div className="flex items-center gap-2 font-sans text-[11px] tabular-nums text-muted-foreground">
                          <span>{mimeLabel}</span>
                          {!isReady && (
                            <Badge
                              variant="warning"
                              withDot
                              className="h-4 px-1.5 text-[10px] font-medium"
                            >
                              Chưa hoàn tất
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-2.5">
                    <span className="font-sans text-xs tabular-nums text-foreground">
                      {sizeLabel}
                    </span>
                  </TableCell>

                  <TableCell className="py-2.5">
                    <span className="font-sans text-xs tabular-nums text-muted-foreground">
                      {formatDateShort(uploadedAt)}
                    </span>
                  </TableCell>

                  <TableCell className="py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!isAudio && isReady && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Xem trước ảnh"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            onPreview({
                              ...asset,
                              sizeLabel,
                            })
                          }
                          title="Xem trước ảnh"
                        >
                          <IconEye size={13} aria-hidden />
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                        onClick={() => onCopyUrl(asset)}
                        title="Sao chép đường dẫn URL"
                        disabled={!asset.url}
                      >
                        <IconCopy size={13} />
                        <span>Sao chép URL</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Xóa tệp khỏi thư viện"
                        className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onRequestDelete(asset)}
                        disabled={isDeletePending}
                        title="Xoá tệp khỏi thư viện"
                      >
                        <IconTrash size={13} aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {meta && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs tabular-nums text-muted-foreground">
            Trang {meta.page}/{totalPages} · {meta.total} tệp
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
