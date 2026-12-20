"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  buildExamQuestionIndex,
  computeAnsweredCount,
} from "@/features/exam-engine/lib/exam-flow"
import { exitFullscreenSafe } from "@/features/exam-engine/lib/fullscreen"
import { clearAttemptSnapshot } from "@/features/exam-engine/lib/idb"
import { scrollToQuestion } from "@/features/exam-engine/lib/question-nav"
import { useAntiCheat } from "@/features/exam-engine/hooks/use-anti-cheat"
import { flushAttemptWritingOutlines } from "./use-writing-outline"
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
import type { WritingTelemetryDelta } from "@/lib/api/types"
import { useExamSessionStore } from "@/stores/exam-session.store"

export interface WritingTelemetryBridge {
  consumeDeltas: () => WritingTelemetryDelta[]
  restoreDeltas: (deltas: WritingTelemetryDelta[]) => void
}

export function useExamRoomController(attemptId: string) {
  const router = useRouter()
  const exam = useExamSessionStore((s) => s.exam)
  const phase = useExamSessionStore((s) => s.phase)
  const answers = useExamSessionStore((s) => s.answers)
  const flagged = useExamSessionStore((s) => s.flagged)
  const highlights = useExamSessionStore((s) => s.highlights)
  const saveStatus = useExamSessionStore((s) => s.saveStatus)
  const ui = useExamSessionStore((s) => s.ui)
  const activeSectionIndex = useExamSessionStore((s) => s.activeSectionIndex)
  const setActiveSectionIndex = useExamSessionStore(
    (s) => s.setActiveSectionIndex
  )
  const setAnswer = useExamSessionStore((s) => s.setAnswer)
  const toggleFlag = useExamSessionStore((s) => s.toggleFlag)
  const setStoreActiveQuestion = useExamSessionStore((s) => s.setActiveQuestion)
  const setPhase = useExamSessionStore((s) => s.setPhase)
  const setUITheme = useExamSessionStore((s) => s.setUITheme)
  const setUIProseSize = useExamSessionStore((s) => s.setUIProseSize)
  const zoomIn = useExamSessionStore((s) => s.zoomIn)
  const zoomOut = useExamSessionStore((s) => s.zoomOut)
  const resetZoom = useExamSessionStore((s) => s.resetZoom)
  const setNotesDrawerOpen = useExamSessionStore((s) => s.setNotesDrawerOpen)

  const [isSubmitOpen, setIsSubmitOpen] = React.useState(false)
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = React.useState(false)
  const [writingTask, setWritingTask] = React.useState<"task1" | "task2">(
    "task1"
  )
  const [mobilePane, setMobilePane] = React.useState<"left" | "right">("left")
  const [activeQuestionId, setActiveQuestionId] = React.useState<string | null>(
    null
  )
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
  const telemetryBridgeRef = React.useRef<WritingTelemetryBridge | null>(null)
  const pendingTelemetry = React.useRef<WritingTelemetryDelta[]>([])
  const registerWritingTelemetryBridge = React.useCallback(
    (bridge: WritingTelemetryBridge | null) => {
      if (!bridge && telemetryBridgeRef.current) {
        pendingTelemetry.current.push(...telemetryBridgeRef.current.consumeDeltas())
      }
      if (bridge) bridge.restoreDeltas(pendingTelemetry.current.splice(0))
      telemetryBridgeRef.current = bridge
    },
    []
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
    void handleSubmitRef.current(true)
  }, [])

  const { secondsLeft, elapsedSeconds, isUnlimitedTime } = useExamTimer(handleExpire)

  const { flush } = useAutosave(attemptId, {
    onFatal: () => void handleSubmitRef.current(true),
    consumeWritingTelemetry: () => telemetryBridgeRef.current?.consumeDeltas() ?? pendingTelemetry.current.splice(0),
    restoreWritingTelemetry: (deltas) => {
      if (telemetryBridgeRef.current) telemetryBridgeRef.current.restoreDeltas(deltas)
      else pendingTelemetry.current.push(...deltas)
    },
  })

  const isMock = exam?.kind === "mock"
  const selectionBlocked = exam?.disableTextSelection === true
  useAntiCheat(attemptId, isMock && (phase === "active" || phase === "offline"))
  useClipboardGuard(selectionBlocked && !isMock)

  const handleExamContentUpdate = React.useCallback(
    (event: ExamContentUpdateEvent) => {
      setContentUpdate(event)
      if (event.activeQuestionRemoved) {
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
      await Promise.race([
        Promise.all([flush(), flushAttemptWritingOutlines(attemptId)]),
        new Promise((_, rej) =>
          setTimeout(() => rej(new Error("flush-timeout")), 10_000)
        ),
      ]).catch((err) => {
        console.warn("[exam] flush before submit failed:", err)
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
      router.replace(`/student/results/${attemptId}?justSubmitted=1`)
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
        toast.info("Bài thi đã kết thúc.")
        router.replace(`/student/results/${attemptId}?justSubmitted=1`)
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

  const currentSection = exam
    ? (exam.sections[activeSectionIndex] ?? exam.sections[0])
    : null
  const isSectionSwitchLocked = Boolean(
    exam?.kind === "mock" && currentSection?.skill === "speaking"
  )

  const guardedSetActiveSectionIndex = React.useCallback(
    (index: number) => {
      if (isSectionSwitchLocked) return
      setActiveSectionIndex(index)
    },
    [isSectionSwitchLocked, setActiveSectionIndex]
  )

  // Keyboard shortcuts: `[` (previous section) and `]` (next section)
  React.useEffect(() => {
    const canNavigateSections =
      (phase === "active" || phase === "offline") &&
      !isSubmitOpen &&
      !isDisplaySettingsOpen &&
      !isSectionSwitchLocked &&
      (exam?.sections.length ?? 0) > 1

    if (!canNavigateSections || !exam) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key !== "[" && e.key !== "]") return
      if (isSectionSwitchLocked) return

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
        setActiveSectionIndex(
          Math.min(exam.sections.length - 1, activeSectionIndex + 1)
        )
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [
    phase,
    isSubmitOpen,
    isDisplaySettingsOpen,
    isSectionSwitchLocked,
    exam,
    activeSectionIndex,
    setActiveSectionIndex,
  ])

  const jumpToQuestion = React.useCallback(
    (questionId: string, sectionIndex: number) => {
      setActiveQuestionId(questionId)
      setStoreActiveQuestion(questionId)
      const needsPaneSwitch = mobilePane !== "right"
      if (needsPaneSwitch) setMobilePane("right")
      if (sectionIndex !== activeSectionIndex || needsPaneSwitch) {
        setPendingScrollQuestionId(questionId)
        if (sectionIndex !== activeSectionIndex) {
          setActiveSectionIndex(sectionIndex)
        }
      } else {
        window.requestAnimationFrame(() => scrollToQuestion(questionId))
      }
    },
    [
      activeSectionIndex,
      mobilePane,
      setActiveSectionIndex,
      setStoreActiveQuestion,
    ]
  )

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
  }, [pendingScrollQuestionId, activeSectionIndex, mobilePane])

  const allQuestions = React.useMemo(
    () => (exam ? buildExamQuestionIndex(exam) : []),
    [exam]
  )
  const answeredCount = React.useMemo(
    () => computeAnsweredCount(answers, allQuestions),
    [answers, allQuestions]
  )
  const notesCount = React.useMemo(
    () =>
      highlights.filter(
        (item) =>
          item.sectionIndex === activeSectionIndex &&
          Boolean(item.note && item.note.trim())
      ).length,
    [highlights, activeSectionIndex]
  )

  return {
    recoveryStatus,
    recoveryError,
    needsGesture,
    confirmResume,
    exam,
    phase,
    answers,
    flagged,
    saveStatus,
    ui,
    activeSectionIndex,
    setActiveSectionIndex: guardedSetActiveSectionIndex,
    isSectionSwitchLocked,
    setAnswer,
    toggleFlag,
    setUITheme,
    setUIProseSize,
    zoomIn,
    zoomOut,
    resetZoom,
    setNotesDrawerOpen,
    secondsLeft,
    elapsedSeconds,
    isUnlimitedTime,
    isSubmitOpen,
    setIsSubmitOpen,
    setIsDisplaySettingsOpen,
    writingTask,
    setWritingTask,
    mobilePane,
    setMobilePane,
    activeQuestionId,
    contentUpdate,
    setContentUpdate,
    handleSubmit,
    submitting: submitMutation.isPending || phase === "submitting",
    jumpToQuestion,
    currentSection,
    allQuestions,
    answeredCount,
    totalQuestions: allQuestions.length,
    notesCount,
    showNotesButton:
      currentSection?.skill === "reading" ||
      currentSection?.skill === "listening" ||
      notesCount > 0,
    selectionBlocked,
    registerWritingTelemetryBridge,
  }
}
