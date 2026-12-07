"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { QueryClientContext } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { RichDocView } from "@/features/rich-text/render"
import { blockStyle, textAlignStyle } from "@/features/rich-text/style-utils"
import { splitTextByVocabWords } from "@/features/lesson-flow/lib/vocab-decorate"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import { useVocabularyExistsQuery } from "@/features/vocabulary/hooks/use-vocabulary"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"
import type { RichDoc, RichTextNodeJSON, SerializedLessonCard } from "@/lib/api/types"
import { VocabularyCard } from "./vocabulary-card"
import {
  VocabularyCardPopover,
  buildLessonCardSavePayload,
} from "./vocabulary-card-popover"

function DecoratedTextSpan({
  text,
  cards,
  onCardClick,
}: {
  text: string
  cards: SerializedLessonCard[]
  onCardClick: (card: SerializedLessonCard) => void
}) {
  const matchTargets = React.useMemo(
    () => cards.map((c) => ({ id: c.id || c._id, word: c.word })),
    [cards]
  )
  const cardById = React.useMemo(() => {
    const map = new Map<string, SerializedLessonCard>()
    for (const c of cards) {
      map.set(c.id || c._id, c)
    }
    return map
  }, [cards])

  const segments = React.useMemo(
    () => splitTextByVocabWords(text, matchTargets),
    [text, matchTargets]
  )

  return (
    <>
      {segments.map((seg, idx) => {
        if (!seg.cardId) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>
        }
        const card = cardById.get(seg.cardId)
        if (!card) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>
        }
        return (
          <button
            key={idx}
            type="button"
            data-vocab-card-id={seg.cardId}
            onClick={() => onCardClick(card)}
            className="inline cursor-pointer rounded-xs font-medium text-primary underline decoration-primary/60 decoration-dotted underline-offset-4 transition-colors hover:bg-primary-soft/60"
          >
            {seg.text}
          </button>
        )
      })}
    </>
  )
}

function isHeaderOnlyRow(row: RichTextNodeJSON): boolean {
  const cells = row.content ?? []
  return cells.length > 0 && cells.every((cell) => cell.type === "tableHeader")
}

function positiveSpan(value: unknown): number | undefined {
  const num = Number(value)
  return Number.isInteger(num) && num > 1 ? num : undefined
}

function renderDecoratedRichNodes(
  nodes: RichTextNodeJSON[],
  cards: SerializedLessonCard[],
  onCardClick: (card: SerializedLessonCard) => void,
  prefix = "intro"
): React.ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${prefix}-${index}`
    if (node.type === "text") {
      const content = (
        <DecoratedTextSpan
          text={node.text ?? ""}
          cards={cards}
          onCardClick={onCardClick}
        />
      )
      const isBold = node.marks?.some((m) => m.type === "bold")
      const isItalic = node.marks?.some((m) => m.type === "italic")
      const isUnderline = node.marks?.some((m) => m.type === "underline")
      const isStrike = node.marks?.some((m) => m.type === "strike")
      const isCode = node.marks?.some((m) => m.type === "code")
      let wrapped: React.ReactNode = content
      if (isBold) wrapped = <strong>{wrapped}</strong>
      if (isItalic) wrapped = <em>{wrapped}</em>
      if (isUnderline) wrapped = <u>{wrapped}</u>
      if (isStrike) wrapped = <s>{wrapped}</s>
      if (isCode) wrapped = <code>{wrapped}</code>
      return <React.Fragment key={key}>{wrapped}</React.Fragment>
    }
    if (node.type === "hardBreak") return <br key={key} />
    if (node.type === "horizontalRule") return <hr key={key} />
    if (node.type === "paragraph") {
      const children = renderDecoratedRichNodes(
        node.content ?? [],
        cards,
        onCardClick,
        key
      )
      return (
        <p key={key} style={blockStyle(node.attrs)}>
          {children.length > 0 ? children : <br />}
        </p>
      )
    }
    if (node.type === "heading") {
      const lvl = Math.min(3, Math.max(1, Number(node.attrs?.level ?? 2)))
      return React.createElement(
        `h${lvl}`,
        { key, style: blockStyle(node.attrs) },
        ...renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)
      )
    }
    if (node.type === "bulletList") {
      return (
        <ul key={key}>
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </ul>
      )
    }
    if (node.type === "orderedList") {
      const start = Number(node.attrs?.start)
      return (
        <ol
          key={key}
          start={Number.isFinite(start) && start !== 1 ? start : undefined}
        >
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </ol>
      )
    }
    if (node.type === "listItem") {
      return (
        <li key={key}>
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </li>
      )
    }
    if (node.type === "blockquote") {
      return (
        <blockquote key={key}>
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </blockquote>
      )
    }
    if (node.type === "codeBlock") {
      return (
        <pre key={key}>
          <code>{node.content?.map((c) => c.text ?? "").join("") ?? ""}</code>
        </pre>
      )
    }
    if (node.type === "table") {
      const rows = (node.content ?? []).filter((c) => c.type === "tableRow")
      let splitIndex = 0
      while (splitIndex < rows.length && isHeaderOnlyRow(rows[splitIndex])) {
        splitIndex += 1
      }
      const headRows = rows.slice(0, splitIndex)
      const bodyRows = rows.slice(splitIndex)
      return (
        <div
          key={key}
          tabIndex={0}
          role="region"
          aria-label="Bảng nội dung"
          className="rich-table-scroll my-3 max-w-full overflow-x-auto rounded-lg border border-border bg-surface"
        >
          <table className="w-full border-collapse text-left text-sm [&_p]:mb-0">
            {headRows.length > 0 && (
              <thead className="bg-muted/50">
                {renderDecoratedRichNodes(headRows, cards, onCardClick, `${key}-h`)}
              </thead>
            )}
            {bodyRows.length > 0 && (
              <tbody>
                {renderDecoratedRichNodes(bodyRows, cards, onCardClick, `${key}-b`)}
              </tbody>
            )}
          </table>
        </div>
      )
    }
    if (node.type === "tableRow") {
      return (
        <tr key={key}>
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </tr>
      )
    }
    if (node.type === "tableHeader") {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <th
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 font-semibold text-foreground align-top"
        >
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </th>
      )
    }
    if (node.type === "tableCell") {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <td
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 align-top"
        >
          {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
        </td>
      )
    }
    return (
      <React.Fragment key={key}>
        {renderDecoratedRichNodes(node.content ?? [], cards, onCardClick, key)}
      </React.Fragment>
    )
  })
}

export interface VocabularyIntroTextProps {
  introDoc?: RichDoc | null
  introText?: string | null
  richMedia?: Record<string, string>
  cards: SerializedLessonCard[]
  onCardClick: (card: SerializedLessonCard) => void
}

export function VocabularyIntroText({
  introDoc,
  introText,
  richMedia,
  cards,
  onCardClick,
}: VocabularyIntroTextProps) {
  const hasDocImages = Boolean(
    introDoc?.content?.some((n) => n.type === "image")
  )

  if (introDoc && Array.isArray(introDoc.content) && introDoc.content.length > 0) {
    if (hasDocImages) {
      return <RichDocView doc={introDoc} richMedia={richMedia} />
    }
    return (
      <div className="exam-prose space-y-2 text-sm leading-relaxed text-foreground">
        {renderDecoratedRichNodes(introDoc.content, cards, onCardClick)}
      </div>
    )
  }

  if (introText && introText.trim()) {
    return (
      <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
        <DecoratedTextSpan
          text={introText}
          cards={cards}
          onCardClick={onCardClick}
        />
      </p>
    )
  }

  return null
}

export interface VocabularyIntroProps {
  introDoc?: RichDoc | null
  introText?: string | null
  richMedia?: Record<string, string>
  cards: SerializedLessonCard[]
  viewedCardIds?: string[]
  onCardViewed?: (cardId: string) => void
  examId?: string
}

export function VocabularyIntro(props: VocabularyIntroProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (queryClient) {
    return <VocabularyIntroWithQuery {...props} />
  }
  return <VocabularyIntroBody {...props} savedKeys={[]} />
}

function VocabularyIntroWithQuery(props: VocabularyIntroProps) {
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
    <VocabularyIntroBody
      {...props}
      examId={resolvedExamId}
      savedKeys={existsQuery.data?.saved ?? []}
    />
  )
}

function VocabularyIntroBody({
  introDoc,
  introText,
  richMedia,
  cards,
  viewedCardIds,
  onCardViewed,
  examId,
  savedKeys,
}: VocabularyIntroProps & { savedKeys: string[] }) {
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
      {hasIntro && (
        <div className="rounded-lg border border-border bg-bg-subtle p-4">
          <VocabularyIntroText
            introDoc={introDoc}
            introText={introText}
            richMedia={richMedia}
            cards={cards}
            onCardClick={handleSelectCard}
          />
        </div>
      )}

      {cards.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Từ vựng trọng tâm trước khi làm bài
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
