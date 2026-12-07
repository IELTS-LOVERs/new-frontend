"use client"

import * as React from "react"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { loadAttemptSnapshot, clearAttemptSnapshot } from "../lib/idb"
import { getAttemptRecoveryApi } from "@/lib/api/attempts"
import { recordAntiCheatEventApi } from "@/lib/api/anti-cheat"
import { formatApiError } from "@/lib/api/error-messages"
import { getSharedUploadQueueManager } from "@/features/speaking/lib/upload-queue"
import { requestFullscreenSafe } from "../lib/fullscreen"

/**
 * Recovery khi F5 / mở lại attempt:
 * 1. Đọc IndexedDB snapshot (local, có dirty)
 * 2. GET /attempts/:id → server answers + remainingSeconds
 * 3. Merge: local dirty thắng, còn lại lấy server
 * 4. Ghi lại IndexedDB, flush các câu dirty ngay
 * 5. Ghi event RELOAD / INTERRUPTION khi phù hợp
 */
export function useExamRecovery(attemptId: string | null) {
  const init = useExamSessionStore((s) => s.init)
  const setPhase = useExamSessionStore((s) => s.setPhase)
  const setAnswer = useExamSessionStore((s) => s.setAnswer)
  const setActiveSectionIndex = useExamSessionStore((s) => s.setActiveSectionIndex)

  const [status, setStatus] = React.useState<"loading" | "done" | "error" | "finished">("loading")
  const [error, setError] = React.useState<string | null>(null)
  const [needsGesture, setNeedsGesture] = React.useState(false)

  React.useEffect(() => {
    if (!attemptId) return
    let cancelled = false

    const store = useExamSessionStore.getState()
    if (store.attemptId && store.attemptId !== attemptId) {
      store.reset()
    }

    async function run() {
      try {
        const [local, server] = await Promise.all([
          loadAttemptSnapshot(attemptId!),
          getAttemptRecoveryApi(attemptId!),
        ])

        if (cancelled) return

        if (server.status === "submitted" || server.status === "expired") {
          await clearAttemptSnapshot(attemptId!)
          useExamSessionStore.getState().reset()
          setStatus("finished")
          setPhase("finished")
          return
        }

        // Merge: server answers trước
        init(attemptId!, server.exam, server.remainingSeconds, server.revision, {
          isUnlimitedTime: server.isUnlimitedTime,
          startedAt: server.startedAt,
        })
        for (const a of server.answers) {
          setAnswer(a.questionId, a.value)
          // mark synced ngay
          useExamSessionStore.getState().markAnswersSynced([a.questionId], Date.now())
        }
        if (server.writingOutlines && server.writingOutlines.length > 0) {
          useExamSessionStore.getState().hydrateWritingOutlines(server.writingOutlines)
        }

        // local dirty ghi đè
        if (local) {
          for (const [qid, la] of Object.entries(local.answers)) {
            if (la.dirty) {
              setAnswer(qid, la.value)
            }
          }
          for (const qid of Object.keys(local.flagged ?? {})) {
            useExamSessionStore.getState().toggleFlag(qid)
          }
          if (local.highlights && Array.isArray(local.highlights)) {
            useExamSessionStore.getState().setHighlights(local.highlights)
          }
        }

        const isPractice = server.exam?.kind === "practice"

        // Resume any pending Speaking recording uploads persisted in IDB
        if (server.exam?.sections?.some((sec) => sec.skill === "speaking")) {
          void getSharedUploadQueueManager().processNext()
        }

        // Reload / Interruption event (chỉ kích hoạt với đề thi mock)
        if (!isPractice) {
          const navEntries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[]
          const navType = navEntries?.[0]?.type
          const sessionMarker = sessionStorage.getItem(`exam-session:${attemptId}`)
          if (navType === "reload") {
            void recordAntiCheatEventApi({ attemptId: attemptId!, type: "RELOAD" }).catch((err) => {
              console.warn("[exam-recovery] recordAntiCheatEvent (RELOAD) failed:", err)
            })
          } else if (!sessionMarker) {
            void recordAntiCheatEventApi({ attemptId: attemptId!, type: "INTERRUPTION" }).catch((err) => {
              console.warn("[exam-recovery] recordAntiCheatEvent (INTERRUPTION) failed:", err)
            })
          }
        }
        sessionStorage.setItem(`exam-session:${attemptId}`, "1")

        // Fullscreen cần user gesture sau F5 (chỉ kích hoạt với đề thi mock; practice không khóa fullscreen)
        if (!isPractice && !document.fullscreenElement) {
          setNeedsGesture(true)
          setPhase("resumeGate")
        } else {
          setPhase("active")
        }

        setStatus("done")
      } catch (err) {
        if (cancelled) return
        setStatus("error")
        setError(formatApiError(err, "Không thể khôi phục bài làm."))
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [attemptId, init, setPhase, setAnswer, setActiveSectionIndex])

  const confirmResume = React.useCallback(() => {
    const isPractice = useExamSessionStore.getState().exam?.kind === "practice"
    if (!isPractice) {
      void requestFullscreenSafe("exam-resume")
    }
    setNeedsGesture(false)
    setPhase("active")
  }, [setPhase])

  return { status, error, needsGesture, confirmResume }
}
