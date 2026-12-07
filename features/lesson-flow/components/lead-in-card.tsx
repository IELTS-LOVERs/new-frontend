"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { QueryClientContext } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import { useVocabularyExistsQuery } from "@/features/vocabulary/hooks/use-vocabulary"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"
import type { RichDoc, SerializedLessonCard } from "@/lib/api/types"
import { VocabularyCard } from "./vocabulary-card"
import {
  VocabularyCardPopover,
  buildLessonCardSavePayload,
} from "./vocabulary-card-popover"
import { VocabularyIntroText } from "./vocabulary-intro"

export interface LeadInCardProps {
  introDoc?: RichDoc | null
  introText?: string | null
  introImageUrl?: string | null
  richMedia?: Record<string, string>
  cards: SerializedLessonCard[]
  viewedCardIds?: string[]
  onCardViewed?: (cardId: string) => void
  examId?: string
}

/**
 * Reading Step 1 Lead-in card:
 * Desktop: 40% left image / 60% right prompt (when `introImageUrl` is present),
 * stacked on mobile. Target words inside intro prompt open VocabularyCardPopover.
 */
export function LeadInCard(props: LeadInCardProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (queryClient) {
    return <LeadInCardWithQuery {...props} />
  }
  return <LeadInCardBody {...props} savedKeys={[]} />
}

function LeadInCardWithQuery(props: LeadInCardProps) {
  const routeParams = useParams<{ examId?: string }>()
  const resolvedExamId = props.examId ?? routeParams?.examId
  const words = React.useMemo(
    () => props.cards.map((c) => c.word),
    [props.cards]
  )
  const existsQuery = useVocabularyExistsQuery(
    words,
    Boolean(resolvedExamId && words.length > 0)
  )
  return (
    <LeadInCardBody
      {...props}
      examId={resolvedExamId}
      savedKeys={existsQuery.data?.saved ?? []}
    />
  )
}

function LeadInCardBody({
  introDoc,
  introText,
  introImageUrl,
  richMedia,
  cards,
  viewedCardIds,
  onCardViewed,
  examId,
  savedKeys,
}: LeadInCardProps & { savedKeys: string[] }) {
  const routeParams = useParams<{ examId?: string }>()
  const resolvedExamId = examId ?? routeParams?.examId
  const savedSet = React.useMemo(() => new Set(savedKeys), [savedKeys])
  const [selectedCard, setSelectedCard] =
    React.useState<SerializedLessonCard | null>(null)
  const [popoverOpen, setPopoverOpen] = React.useState(false)

  const handleSelectCard = (card: SerializedLessonCard) => {
    setSelectedCard(card)
    setPopoverOpen(true)
    onCardViewed?.(card.id || card._id)
  }

  const hasIntro =
    Boolean(introText?.trim()) ||
    Boolean(introDoc?.content && introDoc.content.length > 0)

  return (
    <div className="flex flex-col gap-5">
      {(introImageUrl || hasIntro) && (
        <div
          data-slot="lead-in-card"
          className={
            introImageUrl
              ? "grid grid-cols-1 gap-4 rounded-lg border border-border bg-bg-subtle p-4 md:grid-cols-[2fr_3fr] md:items-center"
              : "rounded-lg border border-border bg-bg-subtle p-4"
          }
        >
          {introImageUrl && (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              <ExamImage
                src={introImageUrl}
                alt="Ảnh dẫn nhập bài đọc"
                zoomable
                className="aspect-video w-full object-cover md:aspect-[4/3]"
              />
            </div>
          )}

          {hasIntro && (
            <div className="min-w-0">
              <VocabularyIntroText
                introDoc={introDoc}
                introText={introText}
                richMedia={richMedia}
                cards={cards}
                onCardClick={handleSelectCard}
              />
            </div>
          )}
        </div>
      )}

      {cards.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Thẻ từ vựng chủ điểm
            </h2>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {cards.length} từ
            </Badge>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {cards.map((card) => {
              const cid = card.id || card._id
              const isViewed = viewedCardIds?.includes(cid)
              const isSaved = savedSet.has(normalizeLexeme(card.word))
              return (
                <div
                  key={cid}
                  onMouseEnter={() => onCardViewed?.(cid)}
                  className={isViewed ? "rounded-lg ring-1 ring-primary/20" : undefined}
                >
                  <VocabularyCard
                    card={card}
                    actionSlot={
                      <SaveWordButton
                        word={card.word}
                        payload={buildLessonCardSavePayload(card, resolvedExamId)}
                        initialSaved={isSaved ? true : undefined}
                      />
                    }
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      <VocabularyCardPopover
        card={selectedCard}
        open={popoverOpen}
        onOpenChange={setPopoverOpen}
        examId={resolvedExamId}
      />
    </div>
  )
}
