"use client"

import * as React from "react"
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import type {
  CandidateImageMatchingItem,
  LessonCheckResultItem,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface ImageMatchingGridProps {
  items: CandidateImageMatchingItem[]
  showWordBank: boolean
  wordBank?: string[]
  answers: Record<string, string>
  resultsByKey?: Record<string, LessonCheckResultItem>
  disabled?: boolean
  onAnswerChange: (answerKey: string, value: string) => void
}

export function ImageMatchingGrid({
  items,
  showWordBank,
  wordBank,
  answers,
  resultsByKey,
  disabled = false,
  onAnswerChange,
}: ImageMatchingGridProps) {
  const [focusedItemId, setFocusedItemId] = React.useState<string | null>(
    items[0]?.id ?? null
  )

  const handleChipClick = (word: string) => {
    if (disabled || items.length === 0) return
    const targetItem =
      items.find((it) => it.id === focusedItemId) ??
      items.find((it) => !(answers[`img:${it.id}`] ?? "").trim()) ??
      items[0]
    if (!targetItem) return
    onAnswerChange(`img:${targetItem.id}`, word)
    const idx = items.findIndex((it) => it.id === targetItem.id)
    const nextEmpty = items
      .slice(idx + 1)
      .find((it) => !(answers[`img:${it.id}`] ?? "").trim())
    if (nextEmpty) setFocusedItemId(nextEmpty.id)
  }

  return (
    <div className="flex flex-col gap-4">
      {showWordBank && wordBank && wordBank.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle p-3">
          <span className="text-xs font-semibold text-muted-foreground">
            Ngân hàng từ gợi ý (bấm để điền vào ô đang chọn)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {wordBank.map((word) => (
              <Button
                key={word}
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => handleChipClick(word)}
                className="h-7 rounded-md bg-surface text-xs"
              >
                {word}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => {
          const answerKey = `img:${item.id}`
          const value = answers[answerKey] ?? ""
          const result = resultsByKey?.[answerKey]
          const isFocused = focusedItemId === item.id

          return (
            <div
              key={item.id}
              className={cn(
                "flex flex-col gap-2.5 rounded-lg border border-border bg-surface p-3 shadow-[var(--elevation-card)]",
                isFocused && "border-primary/60"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary" className="font-mono tabular-nums">
                  Hình {idx + 1}
                </Badge>
                {result &&
                  (result.isCorrect ? (
                    <Badge variant="success">
                      <IconCircleCheck aria-hidden />
                      <span>Đúng</span>
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      <IconCircleX aria-hidden />
                      <span>Chưa đúng</span>
                    </Badge>
                  ))}
              </div>

              <div className="overflow-hidden rounded-md border border-border bg-bg-subtle">
                {item.imageUrl ? (
                  <ExamImage
                    src={item.imageUrl}
                    alt={`Hình minh họa ${idx + 1}`}
                    zoomable
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center text-xs text-muted-foreground">
                    Không có ảnh
                  </div>
                )}
              </div>

              <Input
                type="text"
                aria-label={`Đáp án hình ${idx + 1}`}
                value={value}
                disabled={disabled}
                spellCheck={false}
                placeholder="Nhập từ tương ứng..."
                onFocus={() => setFocusedItemId(item.id)}
                onChange={(e) => onAnswerChange(answerKey, e.target.value)}
                className={cn(
                  "min-h-10 font-serif text-sm",
                  result?.isCorrect === true &&
                    "border-[var(--status-success)] bg-[var(--status-success-muted)]",
                  result?.isCorrect === false &&
                    "border-[var(--status-error)] bg-[var(--status-error-muted)]"
                )}
              />

              {result && !result.isCorrect && result.acceptedAnswers.length > 0 && (
                <p className="text-xs text-[var(--status-error-foreground)]">
                  Đáp án:{" "}
                  <strong className="font-semibold">
                    {result.acceptedAnswers.join(" / ")}
                  </strong>
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
