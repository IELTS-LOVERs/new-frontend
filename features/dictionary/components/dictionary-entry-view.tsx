"use client"

import * as React from "react"
import { IconPlayerStop, IconSparkles, IconVolume } from "@tabler/icons-react"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import type {
  DictionaryEntryDto,
  SaveVocabularyPayload,
  VocabularyPartOfSpeech,
} from "@/lib/api/types"

export interface DictionarySourceContext {
  examId?: string
  attemptId?: string
}

const POS_BADGE_MAP: Record<
  string,
  { label: string; variant: BadgeProps["variant"]; canonical?: VocabularyPartOfSpeech }
> = {
  noun: { label: "Danh từ", variant: "categoryBlue", canonical: "noun" },
  n: { label: "Danh từ", variant: "categoryBlue", canonical: "noun" },
  verb: { label: "Động từ", variant: "categoryTeal", canonical: "verb" },
  v: { label: "Động từ", variant: "categoryTeal", canonical: "verb" },
  adjective: { label: "Tính từ", variant: "categoryGreen", canonical: "adjective" },
  adj: { label: "Tính từ", variant: "categoryGreen", canonical: "adjective" },
  adverb: { label: "Trạng từ", variant: "categoryCyan", canonical: "adverb" },
  adv: { label: "Trạng từ", variant: "categoryCyan", canonical: "adverb" },
  phrase: { label: "Cụm từ", variant: "categoryOrange", canonical: "phrase" },
  phrasal_verb: {
    label: "Cụm động từ",
    variant: "categoryYellow",
    canonical: "phrasal_verb",
  },
  idiom: { label: "Thành ngữ", variant: "categoryPink", canonical: "idiom" },
  preposition: {
    label: "Giới từ",
    variant: "categoryGray",
    canonical: "preposition",
  },
  conjunction: {
    label: "Liên từ",
    variant: "categoryPurple",
    canonical: "conjunction",
  },
}

function resolvePosMeta(pos?: string) {
  if (!pos) return null
  const normalized = pos.trim().toLowerCase()
  return (
    POS_BADGE_MAP[normalized] ?? {
      label: pos,
      variant: "neutral" as const,
      canonical: undefined,
    }
  )
}

function buildSavePayload(
  entry: DictionaryEntryDto,
  contextSentence?: string,
  sourceContext?: DictionarySourceContext
): SaveVocabularyPayload {
  const firstMeaningVi =
    entry.translation?.trim() ||
    entry.senses.find((s) => s.meaningVi?.trim())?.meaningVi?.trim() ||
    entry.senses.find((s) => s.meaningEn?.trim())?.meaningEn?.trim() ||
    entry.headword

  const firstMeaningEn = entry.senses
    .find((s) => s.meaningEn?.trim())
    ?.meaningEn?.trim()

  const firstPos = resolvePosMeta(entry.senses[0]?.pos)?.canonical
  const examples = entry.senses
    .flatMap((s) => s.examples ?? [])
    .map((e) => e.trim())
    .filter(Boolean)
    .slice(0, 5)

  const ipa = entry.ipa?.uk || entry.ipa?.us

  return {
    word: entry.headword.slice(0, 120),
    meaningVi: firstMeaningVi.slice(0, 500),
    ...(ipa ? { ipa: ipa.slice(0, 120) } : {}),
    ...(firstPos ? { partOfSpeech: firstPos } : {}),
    ...(firstMeaningEn ? { meaningEn: firstMeaningEn.slice(0, 500) } : {}),
    ...(examples.length > 0 ? { examples } : {}),
    ...(entry.synonyms && entry.synonyms.length > 0
      ? { synonyms: entry.synonyms.slice(0, 10) }
      : {}),
    ...(entry.antonyms && entry.antonyms.length > 0
      ? { antonyms: entry.antonyms.slice(0, 10) }
      : {}),
    ...(contextSentence?.trim()
      ? { contextSentence: contextSentence.trim().slice(0, 1000) }
      : {}),
    source: {
      type: "dictionary",
      ...(sourceContext?.examId ? { examId: sourceContext.examId } : {}),
      ...(sourceContext?.attemptId
        ? { attemptId: sourceContext.attemptId }
        : {}),
    },
  }
}

export interface DictionaryEntryViewProps {
  entry: DictionaryEntryDto
  contextSentence?: string
  sourceContext?: DictionarySourceContext
  onSaved?: () => void
  onPremiumRequired?: () => void
}

export function DictionaryEntryView({
  entry,
  contextSentence,
  sourceContext,
  onSaved,
  onPremiumRequired,
}: DictionaryEntryViewProps) {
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

  React.useEffect(() => stopAudio, [stopAudio])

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
      const utterance = new SpeechSynthesisUtterance(entry.headword)
      utterance.lang = "en-GB"
      utterance.rate = 0.9
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      setIsSpeaking(true)
      window.speechSynthesis.speak(utterance)
    } catch {
      setIsSpeaking(false)
    }
  }, [entry.headword])

  const handlePronounce = () => {
    if (isSpeaking) {
      stopAudio()
      return
    }
    stopAudio()

    if (entry.audioUrl && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(entry.audioUrl)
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

  const savePayload = React.useMemo(
    () => buildSavePayload(entry, contextSentence, sourceContext),
    [entry, contextSentence, sourceContext]
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-base font-bold text-foreground break-words">
              {entry.headword}
            </h3>
            {entry.dir === "en-vi" && (
              <Button
                type="button"
                variant={isSpeaking ? "default" : "outline"}
                size="icon-sm"
                aria-label={`Phát âm từ ${entry.headword}`}
                title={isSpeaking ? "Dừng phát âm" : "Nghe phát âm"}
                onClick={handlePronounce}
              >
                {isSpeaking ? (
                  <IconPlayerStop aria-hidden />
                ) : (
                  <IconVolume aria-hidden />
                )}
              </Button>
            )}
          </div>

          {(entry.ipa?.uk || entry.ipa?.us) && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
              {entry.ipa?.uk && <span>UK {entry.ipa.uk}</span>}
              {entry.ipa?.us && <span>US {entry.ipa.us}</span>}
            </div>
          )}
        </div>

        <SaveWordButton
          word={entry.headword}
          payload={savePayload}
          checkExists
          onSaved={onSaved}
          onPremiumRequired={onPremiumRequired}
        />
      </div>

      {entry.translation && (
        <div className="rounded-md border border-[var(--info-border)] bg-[var(--info-bg)] p-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--info)]">
            <IconSparkles size={13} aria-hidden />
            <span>Bản dịch ngữ cảnh</span>
          </div>
          <p className="text-sm font-medium text-foreground">
            {entry.translation}
          </p>
        </div>
      )}

      {entry.notesVi && (
        <p className="rounded-md border border-border bg-bg-subtle px-2.5 py-2 text-xs leading-relaxed text-text-secondary">
          {entry.notesVi}
        </p>
      )}

      {entry.senses.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {entry.senses.slice(0, 6).map((sense, idx) => {
            const posMeta = resolvePosMeta(sense.pos)
            const avoidDupVi =
              entry.translation &&
              sense.meaningVi?.trim() === entry.translation.trim()

            return (
              <div
                key={idx}
                className="flex flex-col gap-1 border-t border-border/70 pt-2 first:border-t-0 first:pt-0"
              >
                {posMeta && (
                  <Badge variant={posMeta.variant} className="w-fit">
                    {posMeta.label}
                  </Badge>
                )}
                {sense.meaningVi && !avoidDupVi && (
                  <p className="text-sm font-medium text-foreground">
                    {sense.meaningVi}
                  </p>
                )}
                {sense.meaningEn && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {sense.meaningEn}
                  </p>
                )}
                {sense.examples && sense.examples.length > 0 && (
                  <ul className="list-disc space-y-0.5 pl-4 text-xs italic text-text-secondary">
                    {sense.examples.slice(0, 3).map((ex, exIdx) => (
                      <li key={exIdx}>{ex}</li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}

      {((entry.synonyms && entry.synonyms.length > 0) ||
        (entry.antonyms && entry.antonyms.length > 0)) && (
        <div className="flex flex-col gap-1.5 border-t border-border/70 pt-2 text-xs">
          {entry.synonyms && entry.synonyms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">
                Đồng nghĩa:
              </span>
              {entry.synonyms.slice(0, 6).map((syn) => (
                <Badge key={syn} variant="categoryTeal">
                  {syn}
                </Badge>
              ))}
            </div>
          )}
          {entry.antonyms && entry.antonyms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">
                Trái nghĩa:
              </span>
              {entry.antonyms.slice(0, 6).map((ant) => (
                <Badge key={ant} variant="categoryRed">
                  {ant}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {entry.source !== "ai" && (
        <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
          {entry.attribution || "Nguồn: Wiktionary · CC BY-SA 3.0 / GFDL"}
        </p>
      )}
    </div>
  )
}
