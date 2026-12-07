"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import { useIsMobile } from "@/hooks/use-mobile"
import type { SaveVocabularyPayload, SerializedLessonCard } from "@/lib/api/types"
import { VocabularyCard } from "./vocabulary-card"

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

export function buildLessonCardSavePayload(
  card: SerializedLessonCard,
  examId?: string
): SaveVocabularyPayload {
  const cardId = card.id || card._id
  if (
    examId &&
    OBJECT_ID_REGEX.test(examId) &&
    cardId &&
    OBJECT_ID_REGEX.test(cardId)
  ) {
    return {
      source: {
        type: "exam_card",
        examId,
        cardId,
      },
      ...(card.contextSentence ? { contextSentence: card.contextSentence } : {}),
    }
  }
  return {
    word: card.word,
    meaningVi: card.meaning,
    ...(card.phonetic ? { ipa: card.phonetic } : {}),
    ...(card.partOfSpeech ? { partOfSpeech: card.partOfSpeech } : {}),
    ...(card.meaningEn ? { meaningEn: card.meaningEn } : {}),
    ...(card.examples && card.examples.length > 0
      ? { examples: card.examples.slice(0, 5) }
      : {}),
    ...(card.synonyms && card.synonyms.length > 0
      ? { synonyms: card.synonyms.slice(0, 10) }
      : {}),
    ...(card.antonyms && card.antonyms.length > 0
      ? { antonyms: card.antonyms.slice(0, 10) }
      : {}),
    ...(card.contextSentence ? { contextSentence: card.contextSentence } : {}),
    source: {
      type: "manual",
      ...(examId && OBJECT_ID_REGEX.test(examId) ? { examId } : {}),
    },
  }
}

export interface VocabularyCardPopoverProps {
  card: SerializedLessonCard | null
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: React.ReactNode
  examId?: string
}

/**
 * Displays a VocabularyCard in a desktop Popover (when `trigger` is provided)
 * or a centered/anchored Sheet/Drawer on mobile or when triggered programmatically
 * (e.g., clicking a decorated word inside Reading passage).
 */
export function VocabularyCardPopover({
  card,
  open,
  onOpenChange,
  trigger,
  examId,
}: VocabularyCardPopoverProps) {
  const isMobile = useIsMobile()
  const routeParams = useParams<{ examId?: string }>()
  const resolvedExamId = examId ?? routeParams?.examId

  if (!card) return <>{trigger ?? null}</>

  const actionSlot = (
    <SaveWordButton
      word={card.word}
      payload={buildLessonCardSavePayload(card, resolvedExamId)}
      checkExists
    />
  )

  if (isMobile || !trigger) {
    return (
      <>
        {trigger}
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent
            side={isMobile ? "bottom" : "right"}
            className={
              isMobile
                ? "max-h-[82dvh] overflow-y-auto rounded-t-xl p-5"
                : "sm:max-w-md overflow-y-auto p-5"
            }
          >
            <SheetHeader className="p-0 pb-3 pr-8">
              <SheetTitle className="font-heading text-base font-bold">
                Chi tiết từ vựng
              </SheetTitle>
            </SheetHeader>
            <VocabularyCard card={card} compact actionSlot={actionSlot} />
          </SheetContent>
        </Sheet>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[340px] max-w-[calc(100vw-2rem)] p-4"
      >
        <VocabularyCard card={card} compact actionSlot={actionSlot} />
      </PopoverContent>
    </Popover>
  )
}
