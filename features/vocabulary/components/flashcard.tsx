"use client"

import * as React from "react"
import { IconEye, IconPlayerStop, IconRotate, IconVolume } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import { LESSON_POS_META } from "@/features/lesson-flow/components/vocabulary-card"
import type { VocabularyItemDto } from "@/lib/api/types"
import { cn } from "@/lib/utils"

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

export interface FlashcardProps {
  item: VocabularyItemDto
  flipped: boolean
  hideImage?: boolean
  onToggleFlip: () => void
  className?: string
}

export function Flashcard({
  item,
  flipped,
  hideImage = false,
  onToggleFlip,
  className,
}: FlashcardProps) {
  const [isSpeaking, setIsSpeaking] = React.useState(false)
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
    setIsSpeaking(false)
  }, [])

  React.useEffect(() => stopAudio, [stopAudio, item.id])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.key === " ") {
        if (isTypingElement(event.target)) return
        // Avoid double-toggle when focus is already on the flip card button itself
        if (
          event.target instanceof HTMLElement &&
          event.target.closest("[data-slot='flashcard-surface']")
        ) {
          return
        }
        event.preventDefault()
        onToggleFlip()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onToggleFlip])

  const speakBrowser = React.useCallback(() => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setIsSpeaking(false)
      return
    }
    try {
      window.speechSynthesis.cancel?.()
      const utterance = new SpeechSynthesisUtterance(item.word)
      utterance.lang = "en-GB"
      utterance.rate = 0.9
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      setIsSpeaking(true)
      window.speechSynthesis.speak(utterance)
    } catch {
      setIsSpeaking(false)
    }
  }, [item.word])

  const handlePronounce = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (isSpeaking) {
      stopAudio()
      return
    }
    stopAudio()

    if (item.audioUrl && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(item.audioUrl)
        audioRef.current = audio
        setIsSpeaking(true)
        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null
          setIsSpeaking(false)
        }
        audio.onerror = () => {
          if (audioRef.current === audio) audioRef.current = null
          speakBrowser()
        }
        const p = audio.play()
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (audioRef.current === audio) audioRef.current = null
            speakBrowser()
          })
        }
        return
      } catch {
        // fallback to speechSynthesis
      }
    }
    speakBrowser()
  }

  const posMeta = item.partOfSpeech ? LESSON_POS_META[item.partOfSpeech] : null
  const showImage = Boolean(item.imageUrl && !hideImage)

  return (
    <div
      className={cn("w-full [perspective:1200px]", className)}
      data-flipped={flipped ? "true" : "false"}
    >
      <div
        role="button"
        tabIndex={0}
        data-slot="flashcard-surface"
        aria-label={
          flipped
            ? `Mặt sau thẻ ${item.word}. Bấm hoặc nhấn Space để lật lại.`
            : `Mặt trước thẻ ${item.word}. Bấm hoặc nhấn Space để xem nghĩa.`
        }
        onClick={onToggleFlip}
        onKeyDown={(e) => {
          if (e.code === "Space" || e.key === " " || e.key === "Enter") {
            e.preventDefault()
            onToggleFlip()
          }
        }}
        className={cn(
          "relative grid min-h-[320px] w-full cursor-pointer rounded-xl border border-border bg-surface p-6 text-left shadow-[var(--elevation-card)] outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-[360px] sm:p-8",
          "motion-safe:transition-transform motion-safe:duration-300 motion-safe:[transform-style:preserve-3d]",
          flipped && "motion-safe:[transform:rotateY(180deg)]"
        )}
      >
        {/* Front Face */}
        <div
          aria-hidden={flipped}
          className={cn(
            "col-start-1 row-start-1 flex flex-col items-center justify-center gap-4 text-center",
            "motion-safe:[backface-visibility:hidden]",
            flipped && "pointer-events-none motion-reduce:hidden"
          )}
        >
          {showImage && item.imageUrl && (
            <div className="size-28 overflow-hidden rounded-lg border border-border bg-bg-subtle sm:size-32">
              <ExamImage
                src={item.imageUrl}
                alt={item.word}
                className="size-full object-cover"
              />
            </div>
          )}

          <div className="flex flex-col items-center gap-2">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {item.word}
            </h2>
            {item.ipa && (
              <p className="font-mono text-sm text-muted-foreground">
                {item.ipa}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isSpeaking ? "default" : "outline"}
              size="sm"
              aria-label={`Phát âm từ ${item.word}`}
              onClick={handlePronounce}
            >
              {isSpeaking ? (
                <IconPlayerStop size={15} aria-hidden />
              ) : (
                <IconVolume size={15} aria-hidden />
              )}
              <span>{isSpeaking ? "Đang phát" : "Nghe phát âm"}</span>
            </Button>
          </div>

          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <IconEye size={14} aria-hidden />
            <span>Bấm thẻ hoặc nhấn Space để xem nghĩa</span>
          </p>
        </div>

        {/* Back Face */}
        <div
          aria-hidden={!flipped}
          className={cn(
            "col-start-1 row-start-1 flex flex-col justify-between gap-4",
            "motion-safe:[backface-visibility:hidden] motion-safe:[transform:rotateY(180deg)]",
            !flipped && "pointer-events-none motion-reduce:hidden"
          )}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading text-xl font-bold text-primary">
                  {item.word}
                </span>
                {item.ipa && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.ipa}
                  </span>
                )}
                {posMeta && (
                  <Badge variant={posMeta.variant}>{posMeta.label}</Badge>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Phát âm từ ${item.word}`}
                onClick={handlePronounce}
              >
                {isSpeaking ? (
                  <IconPlayerStop size={15} aria-hidden />
                ) : (
                  <IconVolume size={15} aria-hidden />
                )}
              </Button>
            </div>

            <div className="space-y-1">
              <p className="text-lg font-semibold text-foreground sm:text-xl">
                {item.meaningVi}
              </p>
              {item.meaningEn && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.meaningEn}
                </p>
              )}
            </div>

            {item.contextSentence && (
              <div className="rounded-lg border border-border bg-bg-subtle p-3">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Ngữ cảnh đã lưu
                </p>
                <p className="text-xs italic leading-relaxed text-foreground sm:text-sm">
                  {item.contextSentence}
                </p>
              </div>
            )}

            {item.examples.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Ví dụ
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs text-text-secondary sm:text-sm">
                  {item.examples.slice(0, 3).map((ex, idx) => (
                    <li key={idx}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}

            {(item.synonyms.length > 0 || item.antonyms.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                {item.synonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Đồng nghĩa:
                    </span>
                    {item.synonyms.slice(0, 5).map((syn) => (
                      <Badge key={syn} variant="categoryTeal">
                        {syn}
                      </Badge>
                    ))}
                  </div>
                )}
                {item.antonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Trái nghĩa:
                    </span>
                    {item.antonyms.slice(0, 5).map((ant) => (
                      <Badge key={ant} variant="categoryRed">
                        {ant}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            {item.note && (
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Ghi chú: </span>
                {item.note}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <IconRotate size={13} aria-hidden />
              <span>Space để lật</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
