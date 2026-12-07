"use client"

import * as React from "react"
import {
  IconArchive,
  IconArchiveOff,
  IconDots,
  IconPencil,
  IconPlayerStop,
  IconTrash,
  IconVolume,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LESSON_POS_META } from "@/features/lesson-flow/components/vocabulary-card"
import type { VocabularyItemDto } from "@/lib/api/types"
import { VOCAB_STATUS_META, formatNextReviewVi } from "./vocabulary-table"

export interface VocabularyMobileListProps {
  items: VocabularyItemDto[]
  onEdit: (item: VocabularyItemDto) => void
  onToggleArchive: (item: VocabularyItemDto) => void
  onDelete: (item: VocabularyItemDto) => void
}

export function VocabularyMobileList({
  items,
  onEdit,
  onToggleArchive,
  onDelete,
}: VocabularyMobileListProps) {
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

  const speakBrowser = (word: string, id: string) => {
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
  }

  const handlePronounce = (item: VocabularyItemDto) => {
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
  }

  return (
    <div className="flex flex-col gap-3 md:hidden">
      {items.map((item) => {
        const statusMeta = VOCAB_STATUS_META[item.status]
        const posMeta = item.partOfSpeech
          ? LESSON_POS_META[item.partOfSpeech]
          : null
        const isPlaying = playingId === item.id
        const isArchived = item.status === "archived"

        return (
          <article
            key={item.id}
            className="flex flex-col gap-2.5 rounded-lg border border-border bg-surface p-3.5 shadow-[var(--elevation-card)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-heading text-base font-bold text-foreground">
                    {item.word}
                  </h3>
                  {item.ipa && (
                    <span className="font-mono text-xs text-muted-foreground">
                      {item.ipa}
                    </span>
                  )}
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
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={statusMeta.variant} withDot>
                    {statusMeta.label}
                  </Badge>
                  {posMeta && <Badge variant={posMeta.variant}>{posMeta.label}</Badge>}
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {formatNextReviewVi(item.srs.nextReviewAt, item.status)}
                  </span>
                </div>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Tùy chọn cho ${item.word}`}
                  >
                    <IconDots size={16} aria-hidden />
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

            <p className="text-sm font-medium text-foreground">{item.meaningVi}</p>

            {item.contextSentence && (
              <p className="rounded-md border border-border/70 bg-bg-subtle px-2.5 py-1.5 text-xs italic text-text-secondary">
                {item.contextSentence}
              </p>
            )}

            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-[11px]">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
