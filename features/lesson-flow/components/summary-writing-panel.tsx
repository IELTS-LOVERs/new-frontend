"use client"

import * as React from "react"
import { IconCheck, IconChevronDown } from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Textarea } from "@/components/ui/textarea"
import { RichDocView } from "@/features/rich-text/render"
import { useIsMobile } from "@/hooks/use-mobile"
import type { ISummaryWritingTask, SerializedLessonCard } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import { TargetWordChecklist } from "./target-word-checklist"
import { WordRangeMeter } from "./word-range-meter"

export function countSummaryWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

export interface SummaryWritingPanelProps {
  task: ISummaryWritingTask
  cards: SerializedLessonCard[]
  richMedia?: Record<string, string>
  summaryText: string
  usedCardIds: string[]
  disabled?: boolean
  isCompleted?: boolean
  onSummaryTextChange: (text: string) => void
  onUsedCardIdsChange: (cardIds: string[]) => void
  onComplete: () => void
}

export function SummaryWritingPanel({
  task,
  cards,
  richMedia,
  summaryText,
  usedCardIds,
  disabled = false,
  isCompleted = false,
  onSummaryTextChange,
  onUsedCardIdsChange,
  onComplete,
}: SummaryWritingPanelProps) {
  const isMobile = useIsMobile()
  const [promptOpen, setPromptOpen] = React.useState(true)
  const [checklistOpen, setChecklistOpen] = React.useState(true)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  const wordCount = React.useMemo(
    () => countSummaryWords(summaryText),
    [summaryText]
  )
  const isInRange = wordCount >= task.minWords && wordCount <= task.maxWords

  const handleCompleteClick = () => {
    if (disabled) return
    if (isInRange) {
      onComplete()
    } else {
      setConfirmOpen(true)
    }
  }

  return (
    <section
      data-slot="summary-writing-panel"
      className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-[var(--elevation-card)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-heading text-base font-bold text-foreground">
            Viết đoạn tóm tắt (Summary Writing)
          </h3>
          <p className="text-xs text-muted-foreground">
            Tóm tắt nội dung chính trong khoảng {task.minWords}–{task.maxWords} từ
            và vận dụng các từ vựng mục tiêu.
          </p>
        </div>

        {!disabled && (
          <Button
            type="button"
            variant={isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={handleCompleteClick}
          >
            <IconCheck data-icon="inline-start" aria-hidden />
            <span>
              {isCompleted ? "Đã hoàn thành" : "Đánh dấu hoàn thành"}
            </span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(240px,1fr)_2fr_minmax(220px,1fr)] lg:items-start">
        {/* Left column: Prompt & Outline Hints */}
        <Collapsible
          open={!isMobile || promptOpen}
          onOpenChange={(next) => {
            if (isMobile) setPromptOpen(next)
          }}
          className="flex flex-col gap-2.5 rounded-lg border border-border bg-bg-subtle p-3.5"
        >
          <CollapsibleTrigger
            disabled={!isMobile}
            className={cn(
              "flex w-full items-center justify-between text-left text-xs font-semibold text-foreground",
              !isMobile && "cursor-default"
            )}
          >
            <span>Yêu cầu &amp; gợi ý bố cục</span>
            {isMobile && (
              <IconChevronDown
                size={15}
                className={cn(
                  "transition-transform",
                  promptOpen && "rotate-180"
                )}
                aria-hidden
              />
            )}
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-3">
            {task.promptDoc &&
            Array.isArray(task.promptDoc.content) &&
            task.promptDoc.content.length > 0 ? (
              <RichDocView
                doc={task.promptDoc}
                richMedia={richMedia}
                className="text-xs leading-relaxed text-foreground sm:text-sm"
              />
            ) : (
              <p className="whitespace-pre-line text-xs leading-relaxed text-foreground sm:text-sm">
                {task.promptText}
              </p>
            )}

            {task.outlineHints.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-border pt-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Gợi ý dàn ý
                </span>
                <ol className="flex list-decimal flex-col gap-1 pl-4 text-xs leading-relaxed text-text-secondary">
                  {task.outlineHints.map((hint, idx) => (
                    <li key={idx}>{hint}</li>
                  ))}
                </ol>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Middle column: Editor + Word Range Meter */}
        <div className="flex flex-col gap-3">
          <WordRangeMeter
            wordCount={wordCount}
            minWords={task.minWords}
            maxWords={task.maxWords}
          />
          <Textarea
            aria-label="Nội dung bài tóm tắt"
            value={summaryText}
            disabled={disabled}
            spellCheck={false}
            maxLength={3000}
            rows={10}
            onChange={(e) => onSummaryTextChange(e.target.value)}
            placeholder="Viết đoạn tóm tắt của bạn tại đây..."
            className="min-h-[240px] resize-y bg-surface font-serif text-sm leading-relaxed sm:text-base"
          />
        </div>

        {/* Right column: Target Word Checklist */}
        <Collapsible
          open={!isMobile || checklistOpen}
          onOpenChange={(next) => {
            if (isMobile) setChecklistOpen(next)
          }}
          className="flex flex-col gap-2.5 rounded-lg border border-border bg-bg-subtle p-3.5"
        >
          {isMobile && (
            <CollapsibleTrigger className="flex w-full items-center justify-between text-left text-xs font-semibold text-foreground">
              <span>Checklist từ vựng mục tiêu</span>
              <IconChevronDown
                size={15}
                className={cn(
                  "transition-transform",
                  checklistOpen && "rotate-180"
                )}
                aria-hidden
              />
            </CollapsibleTrigger>
          )}
          <CollapsibleContent>
            <TargetWordChecklist
              cards={cards}
              targetCardIds={task.targetCardIds}
              summaryText={summaryText}
              usedCardIds={usedCardIds}
              disabled={disabled}
              onUsedCardIdsChange={onUsedCardIdsChange}
            />
          </CollapsibleContent>
        </Collapsible>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Chưa đạt độ dài khuyến nghị</AlertDialogTitle>
            <AlertDialogDescription>
              Bài tóm tắt hiện có{" "}
              <strong className="font-mono tabular-nums">{wordCount} từ</strong>{" "}
              (mục tiêu {task.minWords}–{task.maxWords} từ). Bạn vẫn muốn đánh
              dấu hoàn thành bước này chứ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Viết tiếp</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmOpen(false)
                onComplete()
              }}
            >
              Nộp dù chưa đúng độ dài
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
