"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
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
import type { ExamHighlightItem } from "@/features/exam-engine/lib/highlight"
import type { SectionProps } from "./listening-section"

export function ReadingSection({
  section,
  sectionIndex = 0,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  selectionDisabled = false,
  mobilePane: controlledMobilePane,
  onMobilePaneChange,
}: SectionProps) {
  const highlights = useExamSessionStore((s) => s.highlights)
  const setHighlights = useExamSessionStore((s) => s.setHighlights)
  const notesDrawerOpen = useExamSessionStore((s) => s.notesDrawerOpen)
  const setNotesDrawerOpen = useExamSessionStore((s) => s.setNotesDrawerOpen)
  const isMobile = useIsMobile()
  const [internalMobilePane, setInternalMobilePane] = React.useState<
    "left" | "right"
  >("left")
  const activeMobilePane = controlledMobilePane ?? internalMobilePane
  const setMobilePane = onMobilePaneChange ?? setInternalMobilePane

  const handleFocusHighlightItem = React.useCallback(
    (item: ExamHighlightItem) => {
      if (!isMobile) return
      const targetPane = item.targetId === "passage" ? "left" : "right"
      if (activeMobilePane !== targetPane) {
        setMobilePane(targetPane)
      }
    },
    [isMobile, activeMobilePane, setMobilePane]
  )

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
      onFocusHighlightItem={handleFocusHighlightItem}
      disabled={false}
      className="h-full [&_mark[data-hl-id]]:!bg-[var(--exam-mark-bg)] [&_mark[data-hl-id]]:!text-[var(--exam-mark-fg)]"
    >
      {isMobile ? (
        <div className="flex h-full w-full flex-col overflow-hidden">
          <div className="sticky top-0 z-20 flex shrink-0 items-center justify-center border-b border-border bg-surface px-3 py-1.5">
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              value={activeMobilePane}
              onValueChange={(val) => {
                if (val === "left" || val === "right") setMobilePane(val)
              }}
              aria-label="Chuyển khung Reading"
              className="w-full"
            >
              <ToggleGroupItem
                value="left"
                className="min-h-11 flex-1 text-xs font-semibold"
              >
                Bài đọc
              </ToggleGroupItem>
              <ToggleGroupItem
                value="right"
                className="min-h-11 flex-1 text-xs font-semibold"
              >
                Câu hỏi
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div
            className={
              activeMobilePane === "left"
                ? "min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-card"
                : "min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-muted/10"
            }
          >
            {activeMobilePane === "left" ? passageContent : questionsContent}
          </div>
        </div>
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
