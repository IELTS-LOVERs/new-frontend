"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { IconFlag } from "@tabler/icons-react"
import {
  formatQuestionRange,
  getGroupViewMeta,
} from "@/features/exam-engine/lib/exam-flow"
import { questionAnchorId } from "@/features/exam-engine/lib/question-nav"
import { getExamThemeClass, useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import type { BlankAnswers } from "./inline-blank"
import {
  GroupInstructions,
  OptionContent,
  PromptText,
  hasTextSelection,
} from "./shared-text"

export function StandardGroupRenderer({
  group,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  highlightable = false,
  allowChangeAnswer = true,
}: {
  group: CandidateQuestionGroup
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  highlightable?: boolean
  allowChangeAnswer?: boolean
}) {
  const {
    options,
    optionsPool,
    labelsPool,
    isTFNG,
    isYNNG,
    isMatching,
    isCompletion,
    maxWords,
    wordLimitText,
    matchPool,
  } = getGroupViewMeta(group)

  const uiTheme = useExamSessionStore((s) => s.ui.theme)
  const themeClass = getExamThemeClass(uiTheme)

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-4 sm:p-6">
      <div className="space-y-1.5">
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          {formatQuestionRange(group.questions)}
        </p>
        <GroupInstructions
          group={group}
          highlightable={highlightable}
          className="text-sm sm:text-base font-semibold leading-relaxed"
        />
        {wordLimitText && (
          <p className="text-xs sm:text-sm font-bold text-primary">
            {wordLimitText}
          </p>
        )}
      </div>

      {isMatching && matchPool.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3 sm:p-4">
          {matchPool.map((item) => (
            <div key={item.id} className="flex gap-2 text-xs sm:text-sm">
              <span className="w-6 font-bold text-primary">{item.id}</span>
              <span className="text-foreground">
                <OptionContent
                  targetId={`pool-${group.id}-${item.id}`}
                  text={item.text}
                  highlightable={highlightable}
                />
              </span>
            </div>
          ))}
        </div>
      )}

      {optionsPool.length > 0 && (
        <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:p-4">
          <span className="text-xs sm:text-sm font-bold text-primary uppercase">
            Ngân hàng từ khóa:
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {optionsPool.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-sm sm:text-base"
              >
                <span className="text-xs font-bold text-primary sm:text-sm">
                  {item.id}
                </span>
                <span className="text-foreground">
                  <OptionContent
                    targetId={`wbank-${group.id}-${item.id}`}
                    text={item.text}
                    highlightable={highlightable}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {labelsPool.length > 0 && (
        <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 sm:p-4">
          <span className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase">
            Danh sách nhãn:
          </span>
          <div className="flex flex-wrap gap-2">
            {labelsPool.map((l) => (
              <div
                key={l.id}
                className="flex items-center gap-1.5 rounded border border-border bg-card px-3 py-1.5 text-xs sm:text-sm"
              >
                <span className="font-bold text-primary">{l.id}</span>
                <span className="text-foreground">
                  <OptionContent
                    targetId={`label-${group.id}-${l.id}`}
                    text={l.label || l.id}
                    highlightable={highlightable}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {group.questions.map((q) => {
          const answer = answers[q.id]?.value ?? ""
          const isFlagged = !!flagged[q.id]
          const answerLocked = !allowChangeAnswer && answer !== ""
          return (
            <div
              key={q.id}
              id={questionAnchorId(q.id)}
              data-question-id={q.id}
              className="flex items-start gap-3 sm:gap-3.5"
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary sm:size-8 sm:text-sm">
                {q.questionNumber}
              </span>
              <div className="flex-1 min-w-0 space-y-2">
                {(q.prompt || q.promptDoc) && (
                  <div className="text-sm sm:text-base font-medium leading-relaxed text-foreground">
                    <PromptText
                      targetId={`q-${q.id}`}
                      text={q.prompt}
                      doc={q.promptDoc}
                      highlightable={highlightable}
                    />
                  </div>
                )}
                {isTFNG || isYNNG ? (
                  <div className="flex flex-wrap gap-2 sm:gap-2.5">
                    {options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onAnswer(q.id, opt.id)}
                        className={cn(
                          "min-h-11 rounded-md border px-4 py-2 text-xs font-semibold transition-colors md:min-h-9 sm:text-sm",
                          answer === opt.id
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>
                ) : group.groupType === "multiple_choice_single" ? (
                  <div className="space-y-1.5">
                    {options.map((opt) => {
                      const isSelected = answer === opt.id
                      return (
                        <div
                          key={opt.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => {
                            if (hasTextSelection()) return
                            onAnswer(q.id, opt.id)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              onAnswer(q.id, opt.id)
                            }
                          }}
                          className={cn(
                            "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors sm:text-sm",
                            isSelected
                              ? "border-primary bg-primary/5 font-semibold text-primary"
                              : "border-border hover:bg-muted"
                          )}
                        >
                          <div
                            className={cn(
                              "flex size-5 sm:size-5.5 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] sm:text-xs font-bold transition-colors select-none",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/40 bg-card"
                            )}
                          >
                            {opt.id}
                          </div>
                          <span className="flex-1 select-text">
                            <OptionContent
                              targetId={`opt-${q.id}-${opt.id}`}
                              text={opt.text}
                              highlightable={highlightable}
                            />
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : matchPool.length > 0 ? (
                  <div className="space-y-1">
                    <Select
                      value={answer || "__none__"}
                      onValueChange={(value) =>
                        onAnswer(q.id, value === "__none__" ? "" : value)
                      }
                      disabled={answerLocked}
                    >
                      <SelectTrigger
                        aria-label={`Câu ${q.questionNumber}`}
                        title={
                          answerLocked
                            ? "Đã chọn đáp án, không thể đổi"
                            : undefined
                        }
                        className="h-11! w-full max-w-full justify-between text-left font-sans text-sm font-medium md:h-9!"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        position="popper"
                        className={cn(
                          themeClass,
                          "w-(--radix-select-trigger-width) max-w-[calc(100vw-1.5rem)]"
                        )}
                      >
                        <SelectGroup className="p-0.5">
                          <SelectItem
                            value="__none__"
                            className="border-b border-border/40 text-muted-foreground"
                          >
                            — Chọn đáp án —
                          </SelectItem>
                          {matchPool.map((m) => (
                            <SelectItem
                              key={m.id}
                              value={m.id}
                              className="border-b border-border/35 last:border-b-0"
                            >
                              <span className="font-mono font-semibold text-primary">
                                {m.id}:
                              </span>{" "}
                              {m.text}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {answerLocked && (
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Đã chọn đáp án, không thể đổi
                      </p>
                    )}
                  </div>
                ) : optionsPool.length > 0 ? (
                  <div className="space-y-1">
                    <Select
                      value={answer || "__none__"}
                      onValueChange={(value) =>
                        onAnswer(q.id, value === "__none__" ? "" : value)
                      }
                      disabled={answerLocked}
                    >
                      <SelectTrigger
                        aria-label={`Câu ${q.questionNumber}`}
                        title={
                          answerLocked
                            ? "Đã chọn đáp án, không thể đổi"
                            : undefined
                        }
                        className="h-11! w-full max-w-full justify-between text-left font-sans text-sm font-medium md:h-9!"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        position="popper"
                        className={cn(
                          themeClass,
                          "w-(--radix-select-trigger-width) max-w-[calc(100vw-1.5rem)]"
                        )}
                      >
                        <SelectGroup className="p-0.5">
                          <SelectItem
                            value="__none__"
                            className="border-b border-border/40 text-muted-foreground"
                          >
                            — Chọn từ khóa —
                          </SelectItem>
                          {optionsPool.map((opt) => (
                            <SelectItem
                              key={opt.id}
                              value={opt.id}
                              className="border-b border-border/35 last:border-b-0"
                            >
                              <span className="font-mono font-semibold text-primary">
                                {opt.id}:
                              </span>{" "}
                              {opt.text}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {answerLocked && (
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Đã chọn đáp án, không thể đổi
                      </p>
                    )}
                  </div>
                ) : labelsPool.length > 0 ? (
                  <div className="space-y-1">
                    <Select
                      value={answer || "__none__"}
                      onValueChange={(value) =>
                        onAnswer(q.id, value === "__none__" ? "" : value)
                      }
                      disabled={answerLocked}
                    >
                      <SelectTrigger
                        aria-label={`Câu ${q.questionNumber}`}
                        title={
                          answerLocked
                            ? "Đã chọn đáp án, không thể đổi"
                            : undefined
                        }
                        className="h-11! w-full max-w-full justify-between text-left font-sans text-sm font-medium md:h-9!"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        position="popper"
                        className={cn(
                          themeClass,
                          "w-(--radix-select-trigger-width) max-w-[calc(100vw-1.5rem)]"
                        )}
                      >
                        <SelectGroup className="p-0.5">
                          <SelectItem
                            value="__none__"
                            className="border-b border-border/40 text-muted-foreground"
                          >
                            — Chọn nhãn —
                          </SelectItem>
                          {labelsPool.map((l) => (
                            <SelectItem
                              key={l.id}
                              value={l.id}
                              className="border-b border-border/35 last:border-b-0"
                            >
                              <span className="font-mono font-semibold text-primary">
                                {l.id}:
                              </span>{" "}
                              {l.label || l.id}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {answerLocked && (
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Đã chọn đáp án, không thể đổi
                      </p>
                    )}
                  </div>
                ) : (
                  <Input
                    value={answer}
                    onChange={(e) => onAnswer(q.id, e.target.value)}
                    className="h-11 rounded-md text-xs sm:text-sm md:h-9"
                    placeholder={
                      isCompletion && maxWords
                        ? `Tối đa ${maxWords} từ`
                        : "Nhập câu trả lời..."
                    }
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => onToggleFlag(q.id)}
                className={cn(
                  "mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-md transition-colors md:mt-1 md:size-7",
                  isFlagged
                    ? "text-[var(--warning)]"
                    : "text-muted-foreground/40 hover:text-muted-foreground"
                )}
                title="Đánh dấu câu hỏi"
              >
                <IconFlag size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
