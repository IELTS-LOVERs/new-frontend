"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  buildExamQuestionIndex,
  computeAnsweredCount,
} from "@/features/exam-engine/lib/exam-flow"
import { exitFullscreenSafe } from "@/features/exam-engine/lib/fullscreen"
import { clearAttemptSnapshot } from "@/features/exam-engine/lib/idb"
import { scrollToQuestion } from "@/features/exam-engine/lib/question-nav"
import { ListeningSection } from "@/features/exam-engine/components/listening-section"
import { ReadingSection } from "@/features/exam-engine/components/reading-section"
import { SharedListeningAudioBar } from "@/features/exam-engine/components/shared-listening-audio-bar"
import { SubmitReviewDialog } from "@/features/exam-engine/components/submit-review-dialog"
import { WritingSection } from "@/features/exam-engine/components/writing-section"
import { useAntiCheat } from "@/features/exam-engine/hooks/use-anti-cheat"
import { useAutosave } from "@/features/exam-engine/hooks/use-autosave"
import { useClipboardGuard } from "@/features/exam-engine/hooks/use-clipboard-guard"
import {
  useExamContentSync,
  type ExamContentUpdateEvent,
} from "@/features/exam-engine/hooks/use-exam-content-sync"
import { useExamTimer } from "@/features/exam-engine/hooks/use-exam-timer"
import { useExamRecovery } from "@/features/exam-engine/hooks/use-recovery"
import { useSubmitAttemptMutation } from "@/hooks/use-attempts"
import { formatApiError } from "@/lib/api/error-messages"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { ExamBottomPalette } from "./_components/exam-bottom-palette"
import { ExamContentUpdateBanner } from "./_components/exam-content-update-banner"
import { ExamDisplaySheet } from "./_components/exam-display-sheet"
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

// ═══════════════════════════════════════════════════════════════
// Real exam engine (API + IndexedDB + anti-cheat)
// ═══════════════════════════════════════════════════════════════
function RealExamEngine({
  attemptId,
  onRetry,
}: {
  attemptId: string
  onRetry: () => void
}) {
  const router = useRouter()
  const exam = useExamSessionStore((s) => s.exam)
  const phase = useExamSessionStore((s) => s.phase)
  const answers = useExamSessionStore((s) => s.answers)
  const flagged = useExamSessionStore((s) => s.flagged)
  const saveStatus = useExamSessionStore((s) => s.saveStatus)
  const ui = useExamSessionStore((s) => s.ui)
  const setActiveSectionIndex = useExamSessionStore(
    (s) => s.setActiveSectionIndex
  )
  const activeSectionIndex = useExamSessionStore((s) => s.activeSectionIndex)
  const setAnswer = useExamSessionStore((s) => s.setAnswer)
  const toggleFlag = useExamSessionStore((s) => s.toggleFlag)
  const setStoreActiveQuestion = useExamSessionStore((s) => s.setActiveQuestion)
  const setPhase = useExamSessionStore((s) => s.setPhase)
  const increaseFontScale = useExamSessionStore((s) => s.increaseFontScale)
  const decreaseFontScale = useExamSessionStore((s) => s.decreaseFontScale)
  const resetFontScale = useExamSessionStore((s) => s.resetFontScale)
  const setUITheme = useExamSessionStore((s) => s.setUITheme)

  const [isSubmitOpen, setIsSubmitOpen] = React.useState(false)
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = React.useState(false)
  const [writingTask, setWritingTask] = React.useState<"task1" | "task2">(
    "task1"
  )
  const [activeQuestionId, setActiveQuestionId] = React.useState<
    string | null
  >(null)
  const [contentUpdate, setContentUpdate] =
    React.useState<ExamContentUpdateEvent | null>(null)
  const [pendingScrollQuestionId, setPendingScrollQuestionId] = React.useState<
    string | null
  >(null)
  const submitMutation = useSubmitAttemptMutation()
  const isSubmittingRef = React.useRef(false)
  const handleSubmitRef = React.useRef<(auto?: boolean) => Promise<void>>(
    async () => {}
  )

  const {
    status: recoveryStatus,
    error: recoveryError,
    needsGesture,
    confirmResume,
  } = useExamRecovery(attemptId)

  React.useEffect(() => {
    if (recoveryStatus === "finished") {
      router.replace(`/exam/${attemptId}/submitted`)
    }
  }, [recoveryStatus, attemptId, router])

  const handleExpire = React.useCallback(() => {
    // Hết giờ → submit
    void handleSubmitRef.current(true)
  }, [])

  const { secondsLeft } = useExamTimer(handleExpire)

  const { flush } = useAutosave(attemptId, {
    // FIX-10: if autosave learns the attempt is already over, run the real
    // submit flow (which redirects to /submitted) instead of hanging.
    onFatal: () => void handleSubmitRef.current(true),
  })
  const isMock = exam?.kind === "mock"
  const selectionBlocked = exam?.disableTextSelection === true
  useAntiCheat(attemptId, isMock && (phase === "active" || phase === "offline"))
  // #10: mock exams already block + log clipboard events in useAntiCheat.
  // Practice exams block clipboard only when the teacher disabled selection.
  useClipboardGuard(selectionBlocked && !isMock)

  // ─── Live content sync (teacher edited the exam while we are taking it) ───
  const handleExamContentUpdate = React.useCallback(
    (event: ExamContentUpdateEvent) => {
      setContentUpdate(event)
      if (event.activeQuestionRemoved) {
        // `applyExamUpdate` already picked the nearest surviving question.
        setActiveQuestionId(useExamSessionStore.getState().activeQuestionId)
        toast.warning(
          "Câu bạn đang làm đã được giáo viên xoá. Bài làm đã chuyển sang câu gần nhất."
        )
      }

      const time = new Date(event.at).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
      const changes = [
        event.addedQuestions > 0 ? `thêm ${event.addedQuestions} câu` : null,
        event.removedQuestions > 0 ? `xoá ${event.removedQuestions} câu` : null,
      ]
        .filter(Boolean)
        .join(", ")
      toast.info(
        `Giáo viên vừa cập nhật đề lúc ${time}. Nội dung mới đã được áp dụng${
          changes ? ` (${changes})` : ""
        }.`
      )
    },
    []
  )

  useExamContentSync(attemptId, {
    enabled: phase === "active" || phase === "offline",
    onUpdate: handleExamContentUpdate,
  })

  // ─── Submit ────────────────────────────────────────────────
  const handleSubmit = async (auto = false) => {
    if (
      isSubmittingRef.current ||
      useExamSessionStore.getState().phase === "finished"
    ) {
      return
    }
    isSubmittingRef.current = true
    setPhase("submitting")
    try {
      // Flush tất cả dirty answers trước (tối đa 10s)
      await Promise.race([
        flush(),
        new Promise((_, rej) =>
          setTimeout(() => rej(new Error("flush-timeout")), 10_000)
        ),
      ]).catch((err) => {
        console.warn("[exam] flush before submit failed:", err)
        // Nếu flush thất bại vì mạng và không phải hết giờ → cho phép thử lại
        if (!auto) {
          isSubmittingRef.current = false
          setPhase("active")
          toast.error(
            "Chưa thể đồng bộ đáp án. Kiểm tra kết nối rồi bấm Thử lại."
          )
          throw new Error("flush-failed")
        }
      })

      const result = await submitMutation.mutateAsync(attemptId)
      await clearAttemptSnapshot(attemptId)
      setPhase("finished")
      await exitFullscreenSafe("exam-submit")
      if (result.message) {
        toast.info(result.message)
      } else {
        toast.success("Đã nộp bài thi thành công!")
      }
      router.replace(`/exam/${attemptId}/submitted`)
    } catch (err: unknown) {
      const errObj =
        typeof err === "object" && err !== null
          ? (err as Record<string, unknown>)
          : null
      const message =
        typeof errObj?.message === "string" ? errObj.message : String(err)
      if (message === "flush-failed") return
      const code = errObj?.code
      if (code === "EXAM_ALREADY_SUBMITTED" || code === "EXAM_EXPIRED") {
        await clearAttemptSnapshot(attemptId)
        await exitFullscreenSafe("exam-terminal")
        setPhase("finished")
        router.replace(`/exam/${attemptId}/submitted`)
        return
      }
      isSubmittingRef.current = false
      setPhase("active")
      toast.error(formatApiError(err, "Không thể nộp bài. Vui lòng thử lại."))
    }
  }

  React.useEffect(() => {
    handleSubmitRef.current = handleSubmit
  })

  // Keyboard shortcuts: `[` (previous section) and `]` (next section)
  React.useEffect(() => {
    const canNavigateSections =
      (phase === "active" || phase === "offline") &&
      !isSubmitOpen &&
      !isDisplaySettingsOpen &&
      (exam?.sections.length ?? 0) > 1

    if (!canNavigateSections || !exam) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key !== "[" && e.key !== "]") return

      const target = e.target
      if (target instanceof Element) {
        const tag = target.tagName
        const editableAncestor = target.closest("[contenteditable]")
        const isInsideEditable =
          (target instanceof HTMLElement && target.isContentEditable) ||
          (editableAncestor !== null &&
            editableAncestor.getAttribute("contenteditable")?.toLowerCase() !==
              "false")

        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          isInsideEditable ||
          target.closest(
            "[role='dialog'], [role='alertdialog'], [role='listbox'], [role='menu']"
          )
        ) {
          return
        }
      }

      e.preventDefault()
      if (e.key === "[") {
        setActiveSectionIndex(Math.max(0, activeSectionIndex - 1))
      } else {
        setActiveSectionIndex(Math.min(exam.sections.length - 1, activeSectionIndex + 1))
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [
    phase,
    isSubmitOpen,
    isDisplaySettingsOpen,
    exam,
    activeSectionIndex,
    setActiveSectionIndex,
  ])

  // ─── Question navigation (palette → scroll inside question panel) ─────────
  const jumpToQuestion = React.useCallback(
    (questionId: string, sectionIndex: number) => {
      setActiveQuestionId(questionId)
      setStoreActiveQuestion(questionId)
      if (sectionIndex !== activeSectionIndex) {
        setPendingScrollQuestionId(questionId)
        setActiveSectionIndex(sectionIndex)
      } else {
        window.requestAnimationFrame(() => scrollToQuestion(questionId))
      }
    },
    [activeSectionIndex, setActiveSectionIndex, setStoreActiveQuestion]
  )

  // After a section switch the question panel mounts asynchronously — scroll on
  // the next frame so the anchor element exists.
  React.useEffect(() => {
    if (pendingScrollQuestionId == null) return
    let raf2 = 0
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        scrollToQuestion(pendingScrollQuestionId)
        setPendingScrollQuestionId(null)
      })
    })
    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
    }
  }, [pendingScrollQuestionId, activeSectionIndex])

  // ─── Recovery states ───────────────────────────────────────
  if (recoveryStatus === "loading") return <ExamLoadingState />
  if (recoveryStatus === "error") {
    return (
      <ExamErrorState
        error={recoveryError}
        examKind={exam?.kind}
        onRetry={onRetry}
      />
    )
  }
  if (recoveryStatus === "finished") return <ExamFinishedRedirectState />
  if (needsGesture) return <ExamResumeGateState onConfirmResume={confirmResume} />
  if (!exam) return <ExamEmptyState />

  const currentSection = exam.sections[activeSectionIndex] ?? exam.sections[0]
  const allQuestions = buildExamQuestionIndex(exam)
  const answeredCount = computeAnsweredCount(answers, allQuestions)
  const totalQuestions = allQuestions.length

  return (
    <div
      data-exam-overlay-root=""
      className={cn(
        "flex h-dvh flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
        ui.theme === "cream" && "exam-theme-cream"
      )}
    >
      <ExamHeader
        title={exam.title}
        sections={exam.sections}
        activeSectionIndex={activeSectionIndex}
        onSelectSection={setActiveSectionIndex}
        saveStatus={saveStatus}
        secondsLeft={secondsLeft}
        theme={ui.theme}
        onSelectTheme={setUITheme}
        fontScale={ui.fontScale}
        onDecreaseFont={decreaseFontScale}
        onResetFont={resetFontScale}
        onIncreaseFont={increaseFontScale}
        onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
        onOpenSubmit={() => setIsSubmitOpen(true)}
      />

      {contentUpdate && (
        <ExamContentUpdateBanner
          contentUpdate={contentUpdate}
          onDismiss={() => setContentUpdate(null)}
        />
      )}

      <ExamDisplaySheet
        open={isDisplaySettingsOpen}
        onOpenChange={setIsDisplaySettingsOpen}
        fontScale={ui.fontScale}
        theme={ui.theme}
        onDecreaseFont={decreaseFontScale}
        onIncreaseFont={increaseFontScale}
        onResetFont={resetFontScale}
        onSelectTheme={setUITheme}
      />

      {/* BODY */}
      {/* Tailwind dùng đơn vị rem cho text-*, nên font-size % trên <main>
          không làm chữ to lên. `zoom` scale toàn bộ nội dung bài thi. */}
      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden",
          selectionBlocked && "exam-no-select"
        )}
        style={{ zoom: ui.fontScale }}
      >
        <h2 className="sr-only">{currentSection.title}</h2>
        {currentSection.skill === "listening" &&
          Boolean(exam?.listeningAudio?.url) && (
            <SharedListeningAudioBar
              audioMedia={exam?.listeningAudio}
              audioMode={exam?.kind === "practice" ? "practice" : "exam"}
              audioScope={attemptId}
            />
          )}
        <div className="min-h-0 flex-1 overflow-hidden">
          {currentSection.skill === "listening" && (
            <ListeningSection
              section={currentSection}
              sectionIndex={activeSectionIndex}
              answers={answers}
              flagged={flagged}
              onAnswer={(qid, v) => setAnswer(qid, v)}
              onToggleFlag={toggleFlag}
              uiTheme={ui.theme}
              hasSharedAudio={Boolean(exam?.listeningAudio?.url)}
              audioMode={exam?.kind === "practice" ? "practice" : "exam"}
              audioScope={attemptId}
            />
          )}
          {currentSection.skill === "reading" && (
            <ReadingSection
              section={currentSection}
              sectionIndex={activeSectionIndex}
              answers={answers}
              flagged={flagged}
              onAnswer={(qid, v) => setAnswer(qid, v)}
              onToggleFlag={toggleFlag}
              selectionDisabled={selectionBlocked}
            />
          )}
          {currentSection.skill === "writing" && (
            <WritingSection
              section={currentSection}
              answers={answers}
              writingTask={writingTask}
              onSwitchTask={setWritingTask}
              onAnswer={(qid, v) => setAnswer(qid, v)}
            />
          )}
        </div>
      </main>

      <ExamBottomPalette
        allQuestions={allQuestions}
        answers={answers}
        flagged={flagged}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        activeSectionIndex={activeSectionIndex}
        totalSections={exam.sections.length}
        activeQuestionId={activeQuestionId}
        onJumpToQuestion={jumpToQuestion}
        onPrevSection={() =>
          setActiveSectionIndex(Math.max(0, activeSectionIndex - 1))
        }
        onNextSection={() =>
          setActiveSectionIndex(
            Math.min(exam.sections.length - 1, activeSectionIndex + 1)
          )
        }
      />

      <SubmitReviewDialog
        open={isSubmitOpen}
        onOpenChange={setIsSubmitOpen}
        exam={exam}
        answers={answers}
        flagged={flagged}
        onConfirm={() => {
          setIsSubmitOpen(false)
          handleSubmit(false)
        }}
        submitting={submitMutation.isPending || phase === "submitting"}
      />
    </div>
  )
}
