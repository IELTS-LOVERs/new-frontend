"use client"

import type { ExamAudioMode } from "@/features/exam-engine/hooks/use-audio-player"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import {
  HighlightControls,
  HighlightLayer,
  SelectableHighlightedText,
} from "@/features/exam-engine/components/highlight-layer"
import { SharedListeningAudioBar } from "@/features/exam-engine/components/shared-listening-audio-bar"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import type { CandidateExam, CandidateSection } from "@/lib/api/types"
import { useExamSessionStore, type ExamTheme } from "@/stores/exam-session.store"

export interface SectionProps {
  section: CandidateSection
  sectionIndex?: number
  answers: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  uiTheme?: ExamTheme
  selectionDisabled?: boolean
  examKind?: CandidateExam["kind"]
  mobilePane?: "left" | "right"
  onMobilePaneChange?: (pane: "left" | "right") => void
  /** When true, exam-level SharedListeningAudioBar handles continuous audio playback. */
  hasSharedAudio?: boolean
  /** `practice` cho phép phát/dừng/tua; `exam` chỉ nghe 1 lần như thi thật. */
  audioMode?: ExamAudioMode
  /** Phạm vi nhớ vị trí audio (attemptId) — tránh lẫn giữa các lượt thi. */
  audioScope?: string
  richMedia?: Record<string, string>
}

export function ListeningSection({
  section,
  sectionIndex = 0,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  hasSharedAudio = false,
  audioMode = "exam",
  audioScope,
  richMedia,
}: SectionProps) {
  const audioMedia = section.media?.find((m) => m.type === "audio")
  const highlights = useExamSessionStore((s) => s.highlights)
  const setHighlights = useExamSessionStore((s) => s.setHighlights)
  const notesDrawerOpen = useExamSessionStore((s) => s.notesDrawerOpen)
  const setNotesDrawerOpen = useExamSessionStore((s) => s.setNotesDrawerOpen)
  const storeRichMedia = useExamSessionStore((s) => s.exam?.richMedia)
  const resolvedRichMedia = richMedia ?? storeRichMedia

  return (
    <HighlightLayer
      sectionIndex={sectionIndex}
      items={highlights}
      onItemsChange={setHighlights}
      notesOpen={notesDrawerOpen}
      onNotesOpenChange={setNotesDrawerOpen}
      disabled={false}
      className="flex h-full flex-col overflow-y-auto [&_mark[data-hl-id]]:!bg-[var(--exam-mark-bg)] [&_mark[data-hl-id]]:!text-[var(--exam-mark-fg)]"
    >
      {/* Sticky audio player (hidden when shared exam-wide Listening audio is active) */}
      {!hasSharedAudio && audioMedia?.url && (
        <SharedListeningAudioBar
          key={audioMedia.id}
          audioMedia={audioMedia}
          audioMode={audioMode}
          audioScope={audioScope}
          scopeSuffix=""
          fallbackTitle={`${section.title} audio`}
          introEndSeconds={section.audioIntroEndSeconds}
          className="sticky top-0"
        />
      )}

      {/* Questions */}
      <div className="mx-auto w-full max-w-4xl space-y-8 p-4 sm:p-6 md:p-8">
        <div className="space-y-2 rounded-lg border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">
              {section.title}
            </h3>
            <HighlightControls hideNotesOnMobile />
          </div>
          {section.instructionsDoc ? (
            <SelectableRichDoc
              targetId={`listening-sec-${section.part}-instr`}
              doc={section.instructionsDoc}
              richMedia={resolvedRichMedia}
              className="text-xs text-muted-foreground sm:text-sm"
            />
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              <SelectableHighlightedText
                targetId={`listening-sec-${section.part}-instr`}
                text={section.instructions ?? ""}
              />
            </p>
          )}
        </div>

        <MediaImages media={section.media} />

        <div className="space-y-8">
          {(section.questionGroups ?? []).map((group) => (
            <GroupRenderer
              key={group.id}
              group={group}
              answers={answers}
              flagged={flagged}
              onAnswer={onAnswer}
              onToggleFlag={onToggleFlag}
              highlightable
              richMedia={resolvedRichMedia}
            />
          ))}
        </div>
      </div>
    </HighlightLayer>
  )
}
