"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { SelectableHighlightedText } from "@/features/exam-engine/components/highlight-layer"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocInline, RichDocView } from "@/features/rich-text/render"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import type { CandidateQuestionGroup, RichDoc } from "@/lib/api/types"
import { useExamSessionStore } from "@/stores/exam-session.store"

const RichMediaContext = React.createContext<Record<string, string> | undefined>(
  undefined
)

export function RichMediaProvider({
  richMedia,
  children,
}: {
  richMedia?: Record<string, string>
  children: React.ReactNode
}) {
  const storeRichMedia = useExamSessionStore((s) => s.exam?.richMedia)
  const resolved = richMedia ?? storeRichMedia
  return (
    <RichMediaContext.Provider value={resolved}>
      {children}
    </RichMediaContext.Provider>
  )
}

export function useRichMedia(
  explicit?: Record<string, string>
): Record<string, string> | undefined {
  const ctx = React.useContext(RichMediaContext)
  const storeRichMedia = useExamSessionStore((s) => s.exam?.richMedia)
  return explicit ?? ctx ?? storeRichMedia
}

export function GroupInstructions({
  group,
  highlightable,
  richMedia,
  className,
}: {
  group: CandidateQuestionGroup
  highlightable?: boolean
  richMedia?: Record<string, string>
  className?: string
}) {
  const resolvedRichMedia = useRichMedia(richMedia)
  if (group.instructionsDoc) {
    return highlightable ? (
      <SelectableRichDoc
        targetId={`grp-instr-${group.id}`}
        doc={group.instructionsDoc}
        richMedia={resolvedRichMedia}
        className={cn("text-sm font-medium text-foreground", className)}
      />
    ) : (
      <RichDocView
        doc={group.instructionsDoc}
        richMedia={resolvedRichMedia}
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
  richMedia,
}: {
  targetId: string
  text: string
  doc?: RichDoc | null
  highlightable?: boolean
  richMedia?: Record<string, string>
}) {
  const resolvedRichMedia = useRichMedia(richMedia)
  if (doc) {
    return highlightable ? (
      <SelectableRichDoc
        targetId={targetId}
        doc={doc}
        richMedia={resolvedRichMedia}
        className="inline"
      />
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
