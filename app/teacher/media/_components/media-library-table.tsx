"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCopy,
  IconEye,
  IconMusic,
  IconPhoto,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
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
import { formatSize } from "@/lib/media-file"
import { cn } from "@/lib/utils"
import {
  getMediaRowMeta,
  type MediaPreviewItem,
  type UploadingItem,
} from "../media-library-helpers"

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
    <>
      <Card className="border-border overflow-hidden">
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
            {uploadingForTab.map((u) => {
              const isAudio = u.file.type.startsWith("audio")
              return (
                <TableRow key={u.localId} className="bg-muted/10">
                  <TableCell className="text-center py-2.5">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground mx-auto"
                      title="Đang tải lên…"
                    >
                      {isAudio ? <IconMusic size={15} /> : <IconPhoto size={15} />}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <p className="font-heading text-xs font-semibold text-foreground truncate max-w-sm">
                          {u.file.name}
                        </p>
                        <Badge
                          variant="outline"
                          className="gap-1 text-[10px] h-4 px-1.5 font-normal border-[var(--warning)]/30 text-[var(--warning)] bg-[var(--warning-bg)]"
                        >
                          <IconAlertTriangle size={10} />
                          {u.status === "error" ? "Lỗi" : "Chưa hoàn tất"}
                        </Badge>
                      </div>
                      {u.status === "error" ? (
                        <p className="text-[11px] text-destructive">
                          {u.errorMessage}
                        </p>
                      ) : (
                        <div className="max-w-40">
                          <Progress value={u.progress} className="h-1" />
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-2.5">
                    <span className="font-mono text-xs tabular-nums text-foreground">
                      {formatSize(u.file.size)}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5">
                    <span className="font-mono text-xs text-muted-foreground">
                      —
                    </span>
                  </TableCell>
                  <TableCell className="text-right py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {u.status === "error" && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() => onRetryUpload(u)}
                          title="Thử lại"
                        >
                          <IconRefresh size={13} />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onDiscardUpload(u)}
                        title="Huỷ tải lên"
                      >
                        <IconTrash size={13} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}

            {items.map((asset) => {
              const { isAudio, isReady, uploadedAt, sizeLabel, mimeLabel } =
                getMediaRowMeta(asset)
              const isPlaying = playingId === asset.id
              const imageFailed = !asset.url || Boolean(failedUrls[asset.url])

              return (
                <TableRow
                  key={asset.id}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <TableCell className="text-center py-2.5">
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
                          "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors mx-auto",
                          isPlaying
                            ? "bg-primary text-primary-foreground"
                            : isReady
                              ? "bg-primary/10 text-primary hover:bg-primary hover:text-white"
                              : "bg-muted text-muted-foreground cursor-not-allowed"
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
                        className="relative block size-8 rounded-lg overflow-hidden border border-border bg-muted mx-auto hover:opacity-85 transition-opacity"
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
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        {isAudio ? (
                          <IconMusic size={14} />
                        ) : (
                          <IconPhoto size={14} />
                        )}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-heading text-xs font-semibold text-foreground truncate max-w-sm">
                          {asset.originalName}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                          <span>{mimeLabel}</span>
                          {!isReady && (
                            <Badge
                              variant="outline"
                              className="gap-1 text-[10px] h-4 px-1.5 font-normal border-[var(--warning)]/30 text-[var(--warning)] bg-[var(--warning-bg)]"
                            >
                              <IconAlertTriangle size={10} />
                              Chưa hoàn tất
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-2.5">
                    <span className="font-mono text-xs tabular-nums text-foreground">
                      {sizeLabel}
                    </span>
                  </TableCell>

                  <TableCell className="py-2.5">
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDateShort(uploadedAt)}
                    </span>
                  </TableCell>

                  <TableCell className="text-right py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {!isAudio && isReady && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            onPreview({
                              ...asset,
                              sizeLabel,
                            })
                          }
                          title="Xem trước ảnh"
                        >
                          <IconEye size={13} />
                        </Button>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px] font-medium gap-1"
                        onClick={() => onCopyUrl(asset)}
                        title="Sao chép đường dẫn URL"
                        disabled={!asset.url}
                      >
                        <IconCopy size={12} />
                        <span>Sao chép URL</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onRequestDelete(asset)}
                        disabled={isDeletePending}
                        title="Xoá tệp khỏi thư viện"
                      >
                        <IconTrash size={13} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>

      {meta && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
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
    </>
  )
}
