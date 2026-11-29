"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  HighlightControls,
  HighlightLayer,
  SelectableHighlightedText,
} from "@/features/exam-engine/components/highlight-layer"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import type { SectionProps } from "./listening-section"

export function ReadingSection({
  section,
  sectionIndex = 0,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  selectionDisabled = false,
}: SectionProps) {
  const highlights = useExamSessionStore((s) => s.highlights)
  const setHighlights = useExamSessionStore((s) => s.setHighlights)
  const notesDrawerOpen = useExamSessionStore((s) => s.notesDrawerOpen)
  const setNotesDrawerOpen = useExamSessionStore((s) => s.setNotesDrawerOpen)
  const isMobile = useIsMobile()

  const passageContent = React.useMemo(
    () => (
      <div className="w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:px-8 md:py-6 lg:px-10 lg:py-8">
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/95 px-4 py-2.5 backdrop-blur-xs sm:-mx-6 sm:-mt-6 sm:mb-6 sm:px-6 sm:py-3 md:-mx-8 md:-mt-6 md:mb-6 md:px-8 md:py-3.5 lg:-mx-10 lg:px-10">
          <Badge
            variant="outline"
            className="max-w-[160px] truncate rounded-md text-xs font-semibold text-primary sm:max-w-none sm:text-sm"
          >
            {section.title}
          </Badge>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="hidden text-xs text-muted-foreground lg:inline">
              {selectionDisabled
                ? "Vẫn có thể bôi đen để highlight / ghi chú · Không thể sao chép"
                : "Bôi đen để highlight / ghi chú"}
            </span>
            <HighlightControls hideNotesOnMobile />
          </div>
        </div>
        <MediaImages media={section.media} className="mb-4" />

        <div className="exam-prose space-y-6 whitespace-pre-line text-foreground/95 select-text tracking-normal [&_mark[data-hl-id]]:!bg-[var(--exam-mark-bg)] [&_mark[data-hl-id]]:!text-[var(--exam-mark-fg)]">
          {section.passageDoc ? (
            <SelectableRichDoc targetId="passage" doc={section.passageDoc} />
          ) : (
            <SelectableHighlightedText
              targetId="passage"
              text={section.passageText ?? ""}
            />
          )}
        </div>
      </div>
    ),
    [
      section.title,
      selectionDisabled,
      section.media,
      section.passageDoc,
      section.passageText,
    ]
  )

  const questionsContent = (
    <div className="w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:px-8 md:py-6 lg:px-10 lg:py-8">
      <div className="space-y-1.5 rounded-lg border border-border bg-card p-4 sm:p-5">
        <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">
          {section.title}
        </h3>
        {section.instructionsDoc ? (
          <SelectableRichDoc
            targetId="reading-sec-instr"
            doc={section.instructionsDoc}
            className="text-xs text-muted-foreground sm:text-sm"
          />
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <SelectableHighlightedText
              targetId="reading-sec-instr"
              text={section.instructions ?? ""}
            />
          </p>
        )}
      </div>

      <div className="space-y-6 sm:space-y-8">
        {(section.questionGroups ?? []).map((group) => (
          <GroupRenderer
            key={group.id}
            group={group}
            answers={answers}
            flagged={flagged}
            onAnswer={onAnswer}
            onToggleFlag={onToggleFlag}
            highlightable
          />
        ))}
      </div>
    </div>
  )

  return (
    <HighlightLayer
      sectionIndex={sectionIndex}
      items={highlights}
      onItemsChange={setHighlights}
      notesOpen={notesDrawerOpen}
      onNotesOpenChange={setNotesDrawerOpen}
      disabled={false}
      className="h-full [&_mark[data-hl-id]]:!bg-[var(--exam-mark-bg)] [&_mark[data-hl-id]]:!text-[var(--exam-mark-fg)]"
    >
      {isMobile ? (
        <ResizablePanelGroup
          orientation="vertical"
          className="h-full w-full"
        >
          <ResizablePanel
            defaultSize={52}
            minSize={25}
            className="overflow-y-auto overflow-x-hidden border-b border-border bg-card"
          >
            {passageContent}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=horizontal]:h-2.5 aria-[orientation=horizontal]:after:h-7"
          />

          <ResizablePanel
            defaultSize={48}
            minSize={25}
            className="overflow-y-auto overflow-x-hidden bg-muted/10"
          >
            {questionsContent}
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <ResizablePanelGroup
          orientation="horizontal"
          className="h-full w-full"
        >
          <ResizablePanel
            defaultSize={50}
            minSize={25}
            className="overflow-y-auto border-r border-border bg-card"
          >
            {passageContent}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=vertical]:w-2 aria-[orientation=vertical]:after:w-6"
          />

          <ResizablePanel
            defaultSize={50}
            minSize={25}
            className="overflow-y-auto bg-muted/10"
          >
            {questionsContent}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </HighlightLayer>
  )
}
