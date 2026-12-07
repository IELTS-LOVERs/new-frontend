"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { WRITING_TASK_TYPE_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { WritingTaskType } from "@/lib/api/types"
import type { WritingQuestionView } from "@/features/exam-engine/lib/exam-flow"
import { partitionWritingInstructions } from "@/features/exam-engine/lib/writing-layout"
import { RichDocView } from "@/features/rich-text/render"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { SampleAnswerPanel } from "./sample-answer-panel"

export interface WritingPromptPaneProps {
  task1Q?: WritingQuestionView
  task2Q?: WritingQuestionView
  effectiveTask: "task1" | "task2"
  currentQ?: WritingQuestionView
  sectionMedia?: WritingQuestionView["media"]
  onSwitchTask: (t: "task1" | "task2") => void
  isPractice: boolean
  richMedia?: Record<string, string>
}

export function WritingPromptPane({
  task1Q,
  task2Q,
  effectiveTask,
  currentQ,
  sectionMedia,
  onSwitchTask,
  isPractice,
  richMedia,
}: WritingPromptPaneProps) {
  const [showSample, setShowSample] = React.useState(false)

  const subtypeLabel =
    currentQ?.writingTaskType &&
    currentQ.writingTaskType in WRITING_TASK_TYPE_LABEL
      ? WRITING_TASK_TYPE_LABEL[currentQ.writingTaskType as WritingTaskType]
      : null

  const taskImages = React.useMemo(() => {
    const items = [...(currentQ?.media ?? []), ...(sectionMedia ?? [])]
    const seen = new Set<string>()
    return items.filter((m) => {
      if (m.type !== "image") return false
      const key = m.id || m.url.split("?")[0]
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [currentQ?.media, sectionMedia])

  const instructionLayout = React.useMemo(
    () =>
      partitionWritingInstructions(
        effectiveTask,
        currentQ?.content,
        currentQ?.instructionsDoc
      ),
    [effectiveTask, currentQ?.content, currentQ?.instructionsDoc]
  )

  const hasSampleContent = Boolean(
    currentQ?.sampleAnswer?.trim() ||
      (currentQ?.sampleAnswerDoc && currentQ.sampleAnswerDoc.content?.length) ||
      currentQ?.sampleAnswerImageUrl
  )
  const canToggleSample =
    isPractice &&
    currentQ?.sampleVisibility === "during_practice" &&
    hasSampleContent

  return (
    <div className="h-full w-full space-y-4 overflow-y-auto bg-card p-4 sm:p-5 md:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap gap-2">
          {task1Q && (
            <button
              type="button"
              onClick={() => onSwitchTask("task1")}
              className={cn(
                "min-h-10 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors md:min-h-9",
                effectiveTask === "task1"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border bg-muted/20 text-muted-foreground hover:text-foreground"
              )}
            >
              Writing Task 1
            </button>
          )}
          {task2Q && (
            <button
              type="button"
              onClick={() => onSwitchTask("task2")}
              className={cn(
                "min-h-10 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors md:min-h-9",
                effectiveTask === "task2"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border bg-muted/20 text-muted-foreground hover:text-foreground"
              )}
            >
              Writing Task 2
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isPractice && (
            <Badge
              variant={effectiveTask === "task1" ? "categoryOrange" : "categoryYellow"}
              className="text-[11px] font-semibold"
            >
              {effectiveTask === "task1" ? "Task 1" : "Task 2"}
            </Badge>
          )}
          {subtypeLabel && (
            <Badge variant="outline" className="text-[11px] font-medium">
              {subtypeLabel}
            </Badge>
          )}
        </div>
      </div>

      {currentQ && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
            <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
              {effectiveTask === "task1" ? "Writing Task 1" : "Writing Task 2"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {instructionLayout.headerGuidance}
            </p>
          </div>

          <div className="space-y-3">
            {instructionLayout.leadIn && (
              <p className="text-sm font-medium text-foreground">
                {instructionLayout.leadIn}
              </p>
            )}

            <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
              {currentQ.promptDoc ? (
                <RichDocView
                  doc={currentQ.promptDoc}
                  richMedia={richMedia}
                  className="text-[15px] leading-relaxed font-semibold text-foreground sm:text-base"
                />
              ) : (
                <p className="text-[15px] leading-relaxed font-semibold whitespace-pre-line text-foreground sm:text-base">
                  <RichText text={currentQ.prompt} />
                </p>
              )}
            </div>

            {instructionLayout.afterPromptDoc ? (
              <RichDocView
                doc={instructionLayout.afterPromptDoc}
                richMedia={richMedia}
                className="text-sm leading-relaxed text-muted-foreground"
              />
            ) : instructionLayout.afterPrompt ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                <RichText text={instructionLayout.afterPrompt} />
              </p>
            ) : null}
          </div>

          <MediaImages
            media={taskImages}
            zoomable
            imageClassName="mx-auto max-h-[320px] w-auto bg-white p-2 object-contain"
          />

          {canToggleSample && (
            <div className="space-y-3 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-3">
                <Label
                  htmlFor={`toggle-sample-${currentQ.id}`}
                  className="cursor-pointer text-xs font-semibold text-foreground"
                >
                  Xem bài mẫu
                </Label>
                <SwitchPrimitive.Root
                  id={`toggle-sample-${currentQ.id}`}
                  aria-label="Xem bài mẫu"
                  checked={showSample}
                  onCheckedChange={setShowSample}
                  className={cn(
                    "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    showSample ? "bg-primary" : "bg-border-strong/60"
                  )}
                >
                  <SwitchPrimitive.Thumb
                    className={cn(
                      "pointer-events-none block size-4 rounded-full bg-surface shadow-xs ring-0 transition-transform",
                      showSample ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </SwitchPrimitive.Root>
              </div>

              {showSample && (
                <SampleAnswerPanel
                  sampleAnswer={currentQ.sampleAnswer}
                  sampleAnswerDoc={currentQ.sampleAnswerDoc}
                  sampleAnswerImageUrl={currentQ.sampleAnswerImageUrl}
                  richMedia={richMedia}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
