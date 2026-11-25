"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { SelectableHighlightedText } from "@/features/exam-engine/components/highlight-layer"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocInline, RichDocView } from "@/features/rich-text/render"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import type { CandidateQuestionGroup, RichDoc } from "@/lib/api/types"

export function GroupInstructions({
  group,
  highlightable,
  className,
}: {
  group: CandidateQuestionGroup
  highlightable?: boolean
  className?: string
}) {
  if (group.instructionsDoc) {
    return highlightable ? (
      <SelectableRichDoc
        targetId={`grp-instr-${group.id}`}
        doc={group.instructionsDoc}
        className={cn("text-sm font-medium text-foreground", className)}
      />
    ) : (
      <RichDocView
        doc={group.instructionsDoc}
        className={cn("text-sm font-medium text-foreground", className)}
      />
    )
  }
  return (
    <p
      className={cn(
        "text-sm font-medium whitespace-pre-line text-foreground",
        className
      )}
    >
      {highlightable ? (
        <SelectableHighlightedText
          targetId={`grp-instr-${group.id}`}
          text={group.instructions}
        />
      ) : (
        <RichText text={group.instructions} />
      )}
    </p>
  )
}

export function PromptText({
  targetId,
  text,
  doc,
  highlightable,
}: {
  targetId: string
  text: string
  doc?: RichDoc | null
  highlightable?: boolean
}) {
  if (doc) {
    return highlightable ? (
      <SelectableRichDoc targetId={targetId} doc={doc} className="inline" />
    ) : (
      <RichDocInline doc={doc} />
    )
  }
  return highlightable ? (
    <SelectableHighlightedText targetId={targetId} text={text} />
  ) : (
    <RichText text={text} />
  )
}

export function OptionContent({
  targetId,
  text,
  highlightable,
}: {
  targetId: string
  text: string
  highlightable?: boolean
}) {
  return highlightable ? (
    <SelectableHighlightedText targetId={targetId} text={text} />
  ) : (
    <RichText text={text} />
  )
}

export function hasTextSelection(): boolean {
  if (typeof window === "undefined") return false
  return Boolean(window.getSelection()?.toString().trim())
}
