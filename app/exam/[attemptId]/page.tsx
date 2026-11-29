"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { ListeningSection } from "@/features/exam-engine/components/listening-section"
import { ReadingSection } from "@/features/exam-engine/components/reading-section"
import { SharedListeningAudioBar } from "@/features/exam-engine/components/shared-listening-audio-bar"
import { SubmitReviewDialog } from "@/features/exam-engine/components/submit-review-dialog"
import { WritingSection } from "@/features/exam-engine/components/writing-section"
import { useExamRoomController } from "@/features/exam-engine/hooks/use-exam-room-controller"
import {
  EXAM_PROSE_SIZE_PX,
  getExamThemeClass,
} from "@/stores/exam-session.store"
import { ExamBottomPalette } from "./_components/exam-bottom-palette"
import { ExamContentUpdateBanner } from "./_components/exam-content-update-banner"
import { ExamHeader } from "./_components/exam-header"
import {
  ExamEmptyState,
  ExamErrorState,
  ExamFinishedRedirectState,
  ExamLoadingState,
  ExamResumeGateState,
} from "./_components/exam-recovery-gates"

export default function ExamEnginePage() {
  const params = useParams<{ attemptId: string }>()
  const [retryKey, setRetryKey] = React.useState(0)
  return (
    <RealExamEngine
      key={retryKey}
      attemptId={params.attemptId}
      onRetry={() => setRetryKey((k) => k + 1)}
    />
  )
}

function RealExamEngine({
  attemptId,
  onRetry,
}: {
  attemptId: string
  onRetry: () => void
}) {
  const c = useExamRoomController(attemptId)

  if (c.recoveryStatus === "loading") return <ExamLoadingState />
  if (c.recoveryStatus === "error") {
    return (
      <ExamErrorState
        error={c.recoveryError}
        examKind={c.exam?.kind}
        onRetry={onRetry}
      />
    )
  }
  if (c.recoveryStatus === "finished") return <ExamFinishedRedirectState />
  if (c.needsGesture) return <ExamResumeGateState onConfirmResume={c.confirmResume} />
  if (!c.exam || !c.currentSection) return <ExamEmptyState />

  const themeClass = getExamThemeClass(c.ui.theme)
  const proseStyle = {
    "--exam-prose-size": EXAM_PROSE_SIZE_PX[c.ui.proseSize],
  } as React.CSSProperties

  return (
    <div
      data-exam-overlay-root=""
      style={proseStyle}
      className={cn(
        "flex h-dvh flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
        themeClass
      )}
    >
      <ExamHeader
        title={c.exam.title}
        sections={c.exam.sections}
        activeSectionIndex={c.activeSectionIndex}
        onSelectSection={c.setActiveSectionIndex}
        saveStatus={c.saveStatus}
        secondsLeft={c.secondsLeft}
        theme={c.ui.theme}
        onSelectTheme={c.setUITheme}
        proseSize={c.ui.proseSize}
        onSelectProseSize={c.setUIProseSize}
        showNotesButton={c.showNotesButton}
        notesCount={c.notesCount}
        onOpenNotes={() => c.setNotesDrawerOpen(true)}
        onDisplayOpenChange={c.setIsDisplaySettingsOpen}
        onOpenSubmit={() => c.setIsSubmitOpen(true)}
      />

      {c.contentUpdate && (
        <ExamContentUpdateBanner
          contentUpdate={c.contentUpdate}
          onDismiss={() => c.setContentUpdate(null)}
        />
      )}

      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden",
          c.selectionBlocked && "exam-no-select"
        )}
      >
        <h2 className="sr-only">{c.currentSection.title}</h2>
        {c.currentSection.skill === "listening" &&
          Boolean(c.exam.listeningAudio?.url) && (
            <SharedListeningAudioBar
              audioMedia={c.exam.listeningAudio}
              audioMode={c.exam.kind === "practice" ? "practice" : "exam"}
              audioScope={attemptId}
            />
          )}
        <div className="min-h-0 flex-1 overflow-hidden">
          {c.currentSection.skill === "listening" && (
            <ListeningSection
              section={c.currentSection}
              sectionIndex={c.activeSectionIndex}
              answers={c.answers}
              flagged={c.flagged}
              onAnswer={(qid, v) => c.setAnswer(qid, v)}
              onToggleFlag={c.toggleFlag}
              uiTheme={c.ui.theme}
              hasSharedAudio={Boolean(c.exam.listeningAudio?.url)}
              audioMode={c.exam.kind === "practice" ? "practice" : "exam"}
              audioScope={attemptId}
            />
          )}
          {c.currentSection.skill === "reading" && (
            <ReadingSection
              section={c.currentSection}
              sectionIndex={c.activeSectionIndex}
              answers={c.answers}
              flagged={c.flagged}
              onAnswer={(qid, v) => c.setAnswer(qid, v)}
              onToggleFlag={c.toggleFlag}
              selectionDisabled={c.selectionBlocked}
              mobilePane={c.mobilePane}
              onMobilePaneChange={c.setMobilePane}
            />
          )}
          {c.currentSection.skill === "writing" && (
            <WritingSection
              section={c.currentSection}
              answers={c.answers}
              writingTask={c.writingTask}
              onSwitchTask={c.setWritingTask}
              onAnswer={(qid, v) => c.setAnswer(qid, v)}
              examKind={c.exam.kind}
              mobilePane={c.mobilePane}
              onMobilePaneChange={c.setMobilePane}
            />
          )}
        </div>
      </main>

      <ExamBottomPalette
        allQuestions={c.allQuestions}
        answers={c.answers}
        flagged={c.flagged}
        answeredCount={c.answeredCount}
        totalQuestions={c.totalQuestions}
        activeSectionIndex={c.activeSectionIndex}
        totalSections={c.exam.sections.length}
        activeQuestionId={c.activeQuestionId}
        onJumpToQuestion={c.jumpToQuestion}
        onPrevSection={() =>
          c.setActiveSectionIndex(Math.max(0, c.activeSectionIndex - 1))
        }
        onNextSection={() =>
          c.setActiveSectionIndex(
            Math.min(c.exam!.sections.length - 1, c.activeSectionIndex + 1)
          )
        }
      />

      <SubmitReviewDialog
        open={c.isSubmitOpen}
        onOpenChange={c.setIsSubmitOpen}
        exam={c.exam}
        answers={c.answers}
        flagged={c.flagged}
        onConfirm={() => {
          c.setIsSubmitOpen(false)
          void c.handleSubmit(false)
        }}
        submitting={c.submitting}
      />
    </div>
  )
}
