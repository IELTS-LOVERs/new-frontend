"use client"

import * as React from "react"
import {
  createColumnHelper,
  flexRender,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import {
  IconArchive,
  IconArchiveOff,
  IconDots,
  IconPencil,
  IconPlayerStop,
  IconTrash,
  IconVolume,
} from "@tabler/icons-react"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LESSON_POS_META } from "@/features/lesson-flow/components/vocabulary-card"
import type { VocabStatus, VocabularyItemDto } from "@/lib/api/types"

export const VOCAB_STATUS_META: Record<
  VocabStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  new: { label: "Mới", variant: "categoryGray" },
  learning: { label: "Đang học", variant: "categoryBlue" },
  mastered: { label: "Đã thuộc", variant: "success" },
  archived: { label: "Lưu trữ", variant: "neutral" },
}

export function formatNextReviewVi(iso: string, status: VocabStatus): string {
  if (status === "archived") return "Đã lưu trữ"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  if (diffMs <= 0) return "Đến hạn"
  const diffMinutes = Math.round(diffMs / 60_000)
  if (diffMinutes < 60) return `${Math.max(1, diffMinutes)} phút nữa`
  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} giờ nữa`
  const diffDays = Math.round(diffHours / 24)
  if (diffDays <= 1) return "Ngày mai"
  return `${diffDays} ngày nữa`
}

const features = tableFeatures({})
const columnHelper = createColumnHelper<typeof features, VocabularyItemDto>()

export interface VocabularyTableProps {
  items: VocabularyItemDto[]
  onEdit: (item: VocabularyItemDto) => void
  onToggleArchive: (item: VocabularyItemDto) => void
  onDelete: (item: VocabularyItemDto) => void
}

export function VocabularyTable({
  items,
  onEdit,
  onToggleArchive,
  onDelete,
}: VocabularyTableProps) {
  const [playingId, setPlayingId] = React.useState<string | null>(null)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)

  const stopAudio = React.useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis?.cancel?.()
    }
    setPlayingId(null)
  }, [])

  React.useEffect(() => stopAudio, [stopAudio])

  const speakBrowser = React.useCallback((word: string, id: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setPlayingId(null)
      return
    }
    try {
      window.speechSynthesis.cancel?.()
      const utterance = new SpeechSynthesisUtterance(word)
      utterance.lang = "en-GB"
      utterance.rate = 0.9
      utterance.onend = () => setPlayingId((c) => (c === id ? null : c))
      utterance.onerror = () => setPlayingId((c) => (c === id ? null : c))
      setPlayingId(id)
      window.speechSynthesis.speak(utterance)
    } catch {
      setPlayingId(null)
    }
  }, [])

  const handlePronounce = React.useCallback(
    (item: VocabularyItemDto) => {
      if (playingId === item.id) {
        stopAudio()
        return
      }
      stopAudio()
      if (item.audioUrl && typeof Audio !== "undefined") {
        try {
          const audio = new Audio(item.audioUrl)
          audioRef.current = audio
          setPlayingId(item.id)
          audio.onended = () => {
            if (audioRef.current === audio) audioRef.current = null
            setPlayingId((c) => (c === item.id ? null : c))
          }
          audio.onerror = () => {
            if (audioRef.current === audio) audioRef.current = null
            speakBrowser(item.word, item.id)
          }
          const p = audio.play()
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              if (audioRef.current === audio) audioRef.current = null
              speakBrowser(item.word, item.id)
            })
          }
          return
        } catch {
          // fallback
        }
      }
      speakBrowser(item.word, item.id)
    },
    [playingId, speakBrowser, stopAudio]
  )

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("word", {
          header: "Từ vựng",
          cell: (info) => {
            const item = info.row.original
            const posMeta = item.partOfSpeech
              ? LESSON_POS_META[item.partOfSpeech]
              : null
            return (
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-heading text-sm font-semibold text-foreground">
                    {item.word}
                  </span>
                  {posMeta && (
                    <Badge variant={posMeta.variant} className="text-[11px]">
                      {posMeta.label}
                    </Badge>
                  )}
                </div>
                {item.contextSentence && (
                  <p className="max-w-xs truncate text-[11px] text-muted-foreground italic">
                    {item.contextSentence}
                  </p>
                )}
              </div>
            )
          },
        }),
        columnHelper.display({
          id: "ipa",
          header: "IPA",
          cell: (info) => {
            const item = info.row.original
            const isPlaying = playingId === item.id
            return (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant={isPlaying ? "default" : "outline"}
                  size="icon-sm"
                  aria-label={`Phát âm từ ${item.word}`}
                  onClick={() => handlePronounce(item)}
                >
                  {isPlaying ? (
                    <IconPlayerStop size={13} aria-hidden />
                  ) : (
                    <IconVolume size={13} aria-hidden />
                  )}
                </Button>
                {item.ipa && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.ipa}
                  </span>
                )}
              </div>
            )
          },
        }),
        columnHelper.accessor("meaningVi", {
          header: "Nghĩa",
          cell: (info) => {
            const item = info.row.original
            return (
              <div className="max-w-sm space-y-0.5">
                <p className="text-sm text-foreground">{item.meaningVi}</p>
                {item.note && (
                  <p className="truncate text-[11px] text-muted-foreground">
                    Ghi chú: {item.note}
                  </p>
                )}
              </div>
            )
          },
        }),
        columnHelper.accessor("tags", {
          header: "Nhãn",
          cell: (info) => {
            const tags = info.row.original.tags
            if (!tags || tags.length === 0) {
              return <span className="text-xs text-muted-foreground">—</span>
            }
            return (
              <div className="flex flex-wrap gap-1">
                {tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-[11px]">
                    {tag}
                  </Badge>
                ))}
                {tags.length > 3 && (
                  <span className="text-[11px] text-muted-foreground">
                    +{tags.length - 3}
                  </span>
                )}
              </div>
            )
          },
        }),
        columnHelper.display({
          id: "nextReview",
          header: "Ôn lần tới",
          cell: (info) => {
            const item = info.row.original
            return (
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatNextReviewVi(item.srs.nextReviewAt, item.status)}
              </span>
            )
          },
        }),
        columnHelper.accessor("status", {
          header: "Trạng thái",
          cell: (info) => {
            const status = info.row.original.status
            const meta = VOCAB_STATUS_META[status]
            return (
              <Badge variant={meta.variant} withDot>
                {meta.label}
              </Badge>
            )
          },
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Thao tác</span>,
          cell: (info) => {
            const item = info.row.original
            const isArchived = item.status === "archived"
            return (
              <div className="flex justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Tùy chọn cho ${item.word}`}
                    >
                      <IconDots size={15} aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onClick={() => onEdit(item)}>
                      <IconPencil size={14} aria-hidden />
                      <span>Chỉnh sửa</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onToggleArchive(item)}>
                      {isArchived ? (
                        <>
                          <IconArchiveOff size={14} aria-hidden />
                          <span>Khôi phục từ</span>
                        </>
                      ) : (
                        <>
                          <IconArchive size={14} aria-hidden />
                          <span>Lưu trữ</span>
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(item)}
                    >
                      <IconTrash size={14} aria-hidden />
                      <span>Xóa khỏi sổ</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )
          },
        }),
      ]),
    [handlePronounce, onDelete, onEdit, onToggleArchive, playingId]
  )

  const table = useTable<typeof features, VocabularyItemDto>({
    features,
    data: items,
    columns,
  })

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Bảng từ vựng cá nhân"
      className="hidden overflow-x-auto rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] md:block"
    >
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
