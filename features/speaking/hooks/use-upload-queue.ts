"use client"

import * as React from "react"
import type { SpeakingRecording } from "@/lib/api/types"
import {
  getSharedUploadQueueManager,
  type EnqueueSpeakingUploadInput,
  type UploadQueueSnapshot,
} from "../lib/upload-queue"

export function useUploadQueue(
  attemptId: string,
  options?: { onConfirmed?: (recording: SpeakingRecording) => void }
) {
  const manager = React.useMemo(() => getSharedUploadQueueManager(), [])
  const onConfirmedRef = React.useRef(options?.onConfirmed)

  React.useEffect(() => {
    onConfirmedRef.current = options?.onConfirmed
  }, [options?.onConfirmed])

  const [snapshot, setSnapshot] = React.useState<UploadQueueSnapshot>({
    pendingCount: 0,
    uploading: false,
    failedCount: 0,
    lastError: null,
    items: [],
  })

  React.useEffect(() => {
    let active = true
    void manager.getSnapshot(attemptId).then((initial) => {
      if (active) {
        setSnapshot(initial)
      }
      if (initial.pendingCount > 0) {
        void manager.processNext()
      }
    })

    const unsub = manager.subscribe((next) => {
      if (!active) return
      const scopedItems = next.items.filter((i) => i.attemptId === attemptId)
      setSnapshot({
        pendingCount: scopedItems.length,
        uploading: next.uploading && scopedItems.length > 0,
        failedCount: scopedItems.filter((i) => i.attempts > 0).length,
        lastError: next.lastError,
        items: scopedItems,
      })
    })

    const unsubConfirmed = manager.subscribeConfirmed((recording) => {
      if (!active) return
      onConfirmedRef.current?.(recording)
    })

    return () => {
      active = false
      unsub()
      unsubConfirmed()
    }
  }, [attemptId, manager])

  const enqueue = React.useCallback(
    async (input: Omit<EnqueueSpeakingUploadInput, "attemptId">) => {
      return manager.enqueue({ ...input, attemptId })
    },
    [attemptId, manager]
  )

  const retryAll = React.useCallback(() => {
    return manager.retryAll()
  }, [manager])

  const flush = React.useCallback(
    (timeoutMs = 60_000) => {
      return manager.flush(attemptId, timeoutMs)
    },
    [attemptId, manager]
  )

  return {
    ...snapshot,
    enqueue,
    retryAll,
    flush,
  }
}
