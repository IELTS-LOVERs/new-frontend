"use client"

import * as React from "react"
import { formatQuestionRange } from "@/features/exam-engine/lib/exam-flow"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import { GroupInstructions, OptionContent } from "./shared-text"

export function TemplateGroupWrapper({
  group,
  highlightable = false,
  wordLimitText,
  optionsPool,
  containerClassName = "space-y-4 rounded-xl border border-border bg-card p-5",
  children,
}: {
  group: CandidateQuestionGroup
  highlightable?: boolean
  wordLimitText?: string | null
  optionsPool?: Array<{ id: string; text: string }>
  containerClassName?: string
  children: React.ReactNode
}) {
  return (
    <div className={containerClassName}>
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {formatQuestionRange(group.questions)}
        </p>
        <GroupInstructions group={group} highlightable={highlightable} />
        {wordLimitText && (
          <p className="text-xs font-semibold text-primary">{wordLimitText}</p>
        )}
      </div>

      {optionsPool && optionsPool.length > 0 && (
        <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <span className="text-xs font-bold text-primary uppercase">
            Word Bank / Danh sách từ khóa:
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {optionsPool.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1 text-sm sm:text-base"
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

      {children}
    </div>
  )
}
