"use client"

import type { ExamAudioMode } from "@/features/exam-engine/hooks/use-audio-player"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import { SharedListeningAudioBar } from "@/features/exam-engine/components/shared-listening-audio-bar"
import type { CandidateExam, CandidateSection } from "@/lib/api/types"
import type { ExamTheme } from "@/stores/exam-session.store"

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
}

export function ListeningSection({
  section,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  hasSharedAudio = false,
  audioMode = "exam",
  audioScope,
}: SectionProps) {
  const audioMedia = section.media?.find((m) => m.type === "audio")

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Sticky audio player (hidden when shared exam-wide Listening audio is active) */}
      {!hasSharedAudio && audioMedia?.url && (
        <SharedListeningAudioBar
          audioMedia={audioMedia}
          audioMode={audioMode}
          audioScope={audioScope}
          scopeSuffix=""
          fallbackTitle={`${section.title} audio`}
          className="sticky top-0"
        />
      )}

      {/* Questions */}
      <div className="mx-auto w-full max-w-4xl space-y-8 p-4 sm:p-6 md:p-8">
        <div className="space-y-1.5 rounded-lg border border-border bg-card p-4 sm:p-5">
          <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">
            {section.title}
          </h3>
          {section.instructionsDoc ? (
            <RichDocView
              doc={section.instructionsDoc}
              className="text-xs text-muted-foreground sm:text-sm"
            />
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              <RichText text={section.instructions} />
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
            />
          ))}
        </div>
      </div>
    </div>
  )
}
