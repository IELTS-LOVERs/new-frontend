"use client"

import * as React from "react"
import { get, set } from "idb-keyval"
import { upsertWritingOutlineApi } from "@/lib/api/attempts"
import type {
  WritingOutlineDto,
  WritingOutlineTask1,
  WritingOutlineTask2,
} from "@/lib/api/types"

export type OutlineSaveStatus = "idle" | "saving" | "saved" | "offline" | "error"

interface StoredOutlineEntry {
  outline: WritingOutlineDto
  dirty: boolean
  updatedAtMs: number
}

const outlineStorageKey = (attemptId: string, questionId: string) =>
  `writing-outline:${attemptId}:${questionId}`

export function createDefaultWritingOutline(
  questionId: string,
  task: 1 | 2
): WritingOutlineDto {
  return {
    questionId,
    task,
    ...(task === 1
      ? {
          task1: {
            diagramAbout: "",
            overview: "",
            bodyGroups: [
              { label: "Body 1", details: "" },
              { label: "Body 2", details: "" },
            ],
          },
        }
      : {
          task2: {
            position: "",
            organisation: "parallel",
            paragraphs: [{}, {}],
          },
        }),
    updatedAt: new Date(0).toISOString(),
  }
}

export interface UseWritingOutlineOptions {
  attemptId: string | null
  questionId: string | null | undefined
  task: 1 | 2
  serverOutline?: WritingOutlineDto | null
  enabled?: boolean
  onSynced?: (outline: WritingOutlineDto) => void
}

export function useWritingOutline({
  attemptId,
  questionId,
  task,
  serverOutline,
  enabled = true,
  onSynced,
}: UseWritingOutlineOptions) {
  const [outline, setOutline] = React.useState<WritingOutlineDto>(() =>
    serverOutline ?? createDefaultWritingOutline(questionId ?? "", task)
  )
  const [saveStatus, setSaveStatus] = React.useState<OutlineSaveStatus>(
    serverOutline ? "saved" : "idle"
  )

  const dirtyRef = React.useRef(false)
  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestOutlineRef = React.useRef<WritingOutlineDto>(outline)
  const onSyncedRef = React.useRef(onSynced)

  React.useLayoutEffect(() => {
    onSyncedRef.current = onSynced
  }, [onSynced])

  const flushOutline = React.useCallback(async () => {
    if (!enabled || !attemptId || !questionId) return
    if (!dirtyRef.current) return
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }

    const current = latestOutlineRef.current
    setSaveStatus("saving")
    try {
      const payload =
        current.task === 1
          ? {
              questionId,
              task: 1 as const,
              task1: current.task1,
            }
          : {
              questionId,
              task: 2 as const,
              task2: current.task2,
            }
      const res = await upsertWritingOutlineApi(attemptId, payload)
      dirtyRef.current = false
      latestOutlineRef.current = res.outline
      setOutline(res.outline)
      setSaveStatus("saved")
      onSyncedRef.current?.(res.outline)
      await set(outlineStorageKey(attemptId, questionId), {
        outline: res.outline,
        dirty: false,
        updatedAtMs: Date.parse(res.outline.updatedAt) || Date.now(),
      } satisfies StoredOutlineEntry).catch(() => {})
    } catch {
      setSaveStatus("offline")
    }
  }, [attemptId, enabled, questionId])

  // Hydrate & reconcile IDB vs server on question/attempt change
  React.useEffect(() => {
    if (!enabled || !attemptId || !questionId) return
    let cancelled = false

    async function hydrate() {
      let local: StoredOutlineEntry | undefined
      try {
        local = await get<StoredOutlineEntry>(
          outlineStorageKey(attemptId!, questionId!)
        )
      } catch {
        local = undefined
      }
      if (cancelled) return

      const serverMs = serverOutline?.updatedAt
        ? Date.parse(serverOutline.updatedAt) || 0
        : 0
      const localMs = local?.updatedAtMs ?? 0

      if (local && local.dirty && localMs >= serverMs) {
        dirtyRef.current = true
        latestOutlineRef.current = local.outline
        setOutline(local.outline)
        setSaveStatus("saving")
        void flushOutline()
      } else if (serverOutline) {
        dirtyRef.current = false
        latestOutlineRef.current = serverOutline
        setOutline(serverOutline)
        setSaveStatus("saved")
        await set(outlineStorageKey(attemptId!, questionId!), {
          outline: serverOutline,
          dirty: false,
          updatedAtMs: serverMs || Date.now(),
        } satisfies StoredOutlineEntry).catch(() => {})
      } else if (local?.outline) {
        dirtyRef.current = false
        latestOutlineRef.current = local.outline
        setOutline(local.outline)
        setSaveStatus("saved")
      } else {
        const fresh = createDefaultWritingOutline(questionId!, task)
        dirtyRef.current = false
        latestOutlineRef.current = fresh
        setOutline(fresh)
        setSaveStatus("idle")
      }
    }

    void hydrate()
    return () => {
      cancelled = true
    }
  }, [attemptId, questionId, task, enabled, serverOutline, flushOutline])

  const updateOutline = React.useCallback(
    (patch: { task1?: WritingOutlineTask1; task2?: WritingOutlineTask2 }) => {
      if (!questionId) return
      const nowIso = new Date().toISOString()
      const next: WritingOutlineDto = {
        ...latestOutlineRef.current,
        questionId,
        task,
        ...(task === 1 && patch.task1 !== undefined ? { task1: patch.task1 } : {}),
        ...(task === 2 && patch.task2 !== undefined ? { task2: patch.task2 } : {}),
        updatedAt: nowIso,
      }
      latestOutlineRef.current = next
      dirtyRef.current = true
      setOutline(next)
      setSaveStatus("saving")

      if (attemptId) {
        void set(outlineStorageKey(attemptId, questionId), {
          outline: next,
          dirty: true,
          updatedAtMs: Date.now(),
        } satisfies StoredOutlineEntry).catch(() => {})
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null
        void flushOutline()
      }, 2_000)
    },
    [attemptId, flushOutline, questionId, task]
  )

  React.useEffect(() => {
    if (!enabled || !attemptId || !questionId) return
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current) {
        void flushOutline()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      if (dirtyRef.current) {
        void flushOutline()
      }
    }
  }, [attemptId, enabled, flushOutline, questionId])

  return {
    outline,
    saveStatus,
    updateOutline,
    flushOutline,
  }
}
