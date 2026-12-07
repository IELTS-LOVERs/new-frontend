"use client"

import * as React from "react"
import { IconPlayerStop, IconVolume } from "@tabler/icons-react"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import type {
  SerializedLessonCard,
  VocabularyPartOfSpeech,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

export const LESSON_POS_META: Record<
  VocabularyPartOfSpeech,
  { label: string; variant: BadgeProps["variant"] }
> = {
  noun: { label: "Danh từ", variant: "categoryBlue" },
  verb: { label: "Động từ", variant: "categoryGreen" },
  adjective: { label: "Tính từ", variant: "categoryOrange" },
  adverb: { label: "Trạng từ", variant: "categoryPurple" },
  phrase: { label: "Cụm từ", variant: "categoryTeal" },
  phrasal_verb: { label: "Cụm động từ", variant: "categoryCyan" },
  idiom: { label: "Thành ngữ", variant: "categoryPink" },
  preposition: { label: "Giới từ", variant: "categoryYellow" },
  conjunction: { label: "Liên từ", variant: "categoryGray" },
  other: { label: "Khác", variant: "categoryGray" },
}

export interface VocabularyCardProps {
  card: SerializedLessonCard
  compact?: boolean
  className?: string
  actionSlot?: React.ReactNode
}

const subscribeNoop = () => () => {}

function getSpeechSnapshot(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  )
}

function getSpeechServerSnapshot(): boolean {
  return false
}

export function VocabularyCard({
  card,
  compact = false,
  className,
  actionSlot,
}: VocabularyCardProps) {
  const [isPlaying, setIsPlaying] = React.useState(false)
  const speechSupported = React.useSyncExternalStore(
    subscribeNoop,
    getSpeechSnapshot,
    getSpeechServerSnapshot
  )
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
    setIsPlaying(false)
  }, [])

  React.useEffect(() => stopAudio, [stopAudio])

  const speakBrowser = React.useCallback(() => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setIsPlaying(false)
      return
    }
    try {
      window.speechSynthesis.cancel?.()
      const utterance = new SpeechSynthesisUtterance(card.word)
      utterance.lang = "en-GB"
      utterance.rate = 0.9
      utterance.onend = () => setIsPlaying(false)
      utterance.onerror = () => setIsPlaying(false)
      setIsPlaying(true)
      window.speechSynthesis.speak(utterance)
    } catch {
      setIsPlaying(false)
    }
  }, [card.word])

  const handleTogglePronounce = () => {
    if (isPlaying) {
      stopAudio()
      return
    }
    stopAudio()

    if (card.audioUrl && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(card.audioUrl)
        audioRef.current = audio
        setIsPlaying(true)
        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null
          setIsPlaying(false)
        }
        audio.onerror = () => {
          if (audioRef.current === audio) audioRef.current = null
          if (speechSupported) speakBrowser()
          else setIsPlaying(false)
        }
        const p = audio.play()
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (audioRef.current === audio) audioRef.current = null
            if (speechSupported) speakBrowser()
            else setIsPlaying(false)
          })
        }
        return
      } catch {
        // fall through to speechSynthesis
      }
    }

    if (speechSupported) {
      speakBrowser()
    }
  }

  const canPronounce = Boolean(card.audioUrl) || speechSupported
  const posMeta = card.partOfSpeech ? LESSON_POS_META[card.partOfSpeech] : null
  const hasExamples = Array.isArray(card.examples) && card.examples.length > 0
  const hasSynonyms = Array.isArray(card.synonyms) && card.synonyms.length > 0
  const hasAntonyms = Array.isArray(card.antonyms) && card.antonyms.length > 0

  return (
    <article
      data-slot="vocabulary-card"
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)]",
        compact && "border-0 p-0 shadow-none",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-base font-bold text-primary">
              {card.word}
            </h3>
            {card.phonetic && (
              <span className="font-mono text-xs text-muted-foreground">
                {card.phonetic}
              </span>
            )}
            {posMeta && <Badge variant={posMeta.variant}>{posMeta.label}</Badge>}
            {canPronounce && (
              <Button
                type="button"
                variant={isPlaying ? "default" : "outline"}
                size="icon-sm"
                aria-label={`Phát âm từ ${card.word}`}
                title={isPlaying ? "Dừng phát âm" : "Nghe phát âm"}
                onClick={handleTogglePronounce}
              >
                {isPlaying ? (
                  <IconPlayerStop aria-hidden />
                ) : (
                  <IconVolume aria-hidden />
                )}
              </Button>
            )}
          </div>

          <p className="text-sm font-medium text-foreground">{card.meaning}</p>
          {card.meaningEn && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {card.meaningEn}
            </p>
          )}
        </div>

        {actionSlot && <div className="shrink-0">{actionSlot}</div>}

        {card.imageUrl && (
          <div className="w-20 shrink-0 overflow-hidden rounded-md border border-border bg-bg-subtle">
            <ExamImage
              src={card.imageUrl}
              alt={card.word}
              zoomable={!compact}
              className="aspect-square w-full object-cover"
            />
          </div>
        )}
      </div>

      {card.contextSentence && (
        <p className="rounded-md border border-border/80 bg-bg-subtle px-3 py-2 text-xs italic leading-relaxed text-text-secondary">
          {card.contextSentence}
        </p>
      )}

      {hasExamples && (
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Ví dụ
          </span>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-text-secondary">
            {card.examples!.map((ex, idx) => (
              <li key={idx}>{ex}</li>
            ))}
          </ul>
        </div>
      )}

      {(hasSynonyms || hasAntonyms) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs">
          {hasSynonyms && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Đồng nghĩa:
              </span>
              {card.synonyms!.map((syn) => (
                <Badge key={syn} variant="categoryTeal">
                  {syn}
                </Badge>
              ))}
            </div>
          )}
          {hasAntonyms && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Trái nghĩa:
              </span>
              {card.antonyms!.map((ant) => (
                <Badge key={ant} variant="categoryRed">
                  {ant}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
