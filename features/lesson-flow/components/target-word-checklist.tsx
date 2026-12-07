"use client"

import * as React from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { isTargetWordInText } from "@/features/lesson-flow/lib/vocab-decorate"
import type { SerializedLessonCard } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface TargetWordChecklistProps {
  cards: SerializedLessonCard[]
  targetCardIds: string[]
  summaryText: string
  usedCardIds: string[]
  disabled?: boolean
  onUsedCardIdsChange: (nextIds: string[]) => void
}

export function TargetWordChecklist({
  cards,
  targetCardIds,
  summaryText,
  usedCardIds,
  disabled = false,
  onUsedCardIdsChange,
}: TargetWordChecklistProps) {
  const targetCards = React.useMemo(() => {
    const cardMap = new Map<string, SerializedLessonCard>()
    for (const c of cards) {
      cardMap.set(c.id || c._id, c)
    }
    const list: SerializedLessonCard[] = []
    for (const id of targetCardIds) {
      const found = cardMap.get(id)
      if (found) list.push(found)
    }
    return list
  }, [cards, targetCardIds])

  if (targetCards.length === 0) return null

  const toggleCard = (cardId: string, checked: boolean) => {
    if (disabled) return
    if (checked) {
      if (!usedCardIds.includes(cardId)) {
        onUsedCardIdsChange([...usedCardIds, cardId])
      }
    } else {
      onUsedCardIdsChange(usedCardIds.filter((id) => id !== cardId))
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          Từ mục tiêu ({usedCardIds.length}/{targetCards.length})
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Chấm xanh gợi ý từ đã xuất hiện trong bài viết; hãy tự tick để xác nhận.
      </p>

      <div className="flex flex-col gap-2">
        {targetCards.map((card) => {
          const cid = card.id || card._id
          const checked = usedCardIds.includes(cid)
          const detected = isTargetWordInText(card.word, summaryText)

          return (
            <label
              key={cid}
              data-testid={`target-card-${cid}`}
              data-vocab-detected={detected ? "true" : "false"}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface p-2.5 text-xs transition-colors hover:bg-item-hover/50",
                checked && "border-primary/40 bg-primary-soft/20"
              )}
            >
              <Checkbox
                checked={checked}
                disabled={disabled}
                aria-label={card.word}
                onCheckedChange={(val) => toggleCard(cid, val === true)}
                className="mt-0.5"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">
                    {card.word}
                  </span>
                  {detected && (
                    <span
                      title="Đã phát hiện trong bài tóm tắt"
                      className="inline-block size-2 shrink-0 rounded-full bg-[var(--status-success)]"
                      aria-label="Đã phát hiện trong bài viết"
                    />
                  )}
                </div>
                <span className="line-clamp-1 text-[11px] text-muted-foreground">
                  {card.meaning}
                </span>
              </div>
            </label>
          )
        })}
      </div>
    </div>
  )
}
