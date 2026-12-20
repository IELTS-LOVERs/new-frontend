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

interface OutlineDraft {
  attemptId: string | null
  key: string
  outline: WritingOutlineDto
  dirty: boolean
  saving: Promise<void> | null
  notify?: (status: OutlineSaveStatus) => void
  onSynced?: (outline: WritingOutlineDto) => void
}

const pendingDrafts = new Map<string, OutlineDraft>()

function parseUpdatedAtMs(updatedAt: string | undefined): number {
  if (!updatedAt) return NaN
  return Date.parse(updatedAt)
}

function getOrCreateDraft(
  localDrafts: Map<string, OutlineDraft>,
  attemptId: string | null,
  questionId: string | null | undefined,
  task: 1 | 2
): OutlineDraft {
  const key = outlineStorageKey(attemptId ?? "", questionId ?? "")
  const existing = pendingDrafts.get(key) ?? localDrafts.get(key)
  if (existing) {
    existing.attemptId = attemptId
    return existing
  }
  const created: OutlineDraft = {
    attemptId,
    key,
    dirty: false,
    saving: null,
    outline: createDefaultWritingOutline(questionId ?? "", task),
  }
  localDrafts.set(key, created)
  return created
}

async function safeIdbGet<T>(key: string): Promise<T | undefined> {
  try {
    return await get<T>(key)
  } catch {
    return undefined
  }
}

async function safeIdbSet(key: string, value: unknown): Promise<void> {
  try {
    await set(key, value)
  } catch {
    // Ignore IndexedDB errors (unavailable, quota exceeded, private mode)
  }
}

function persistDraft(draft: OutlineDraft) {
  return safeIdbSet(draft.key, {
    outline: draft.outline,
    dirty: draft.dirty,
    updatedAtMs: parseUpdatedAtMs(draft.outline.updatedAt) || Date.now(),
  } satisfies StoredOutlineEntry)
}

function saveDraft(draft: OutlineDraft): Promise<void> {
  if (draft.saving) return draft.saving
  const attemptId = draft.attemptId
  if (!attemptId || !draft.dirty) return Promise.resolve()
  draft.saving = (async () => {
    while (draft.dirty) {
      const sent = draft.outline
      draft.notify?.("saving")
      const { questionId, task, task1, task2 } = sent
      const { outline } = await upsertWritingOutlineApi(attemptId, {
        questionId,
        task,
        task1,
        task2,
      })
      if (draft.outline !== sent) continue
      draft.outline = outline
      draft.dirty = false
      draft.notify?.("saved")
      draft.onSynced?.(outline)
      await persistDraft(draft)
    }
    if (!draft.dirty) {
      pendingDrafts.delete(draft.key)
    }
  })()
    .catch((error) => {
      draft.notify?.("offline")
      throw error
    })
    .finally(() => {
      draft.saving = null
    })
  return draft.saving
}

export async function flushAttemptWritingOutlines(attemptId: string) {
  await Promise.all(
    [...pendingDrafts.values()]
      .filter((draft) => draft.attemptId === attemptId)
      .map(saveDraft)
  )
}

export function useWritingOutline({
  attemptId,
  questionId,
  task,
  serverOutline,
  enabled = true,
  onSynced,
}: UseWritingOutlineOptions) {
  const latestServer = React.useRef(serverOutline)
  const synced = React.useRef(onSynced)
  React.useLayoutEffect(() => {
    latestServer.current = serverOutline
    synced.current = onSynced
  }, [serverOutline, onSynced])

  const localDraftsRef = React.useRef<Map<string, OutlineDraft>>(new Map())
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentKey = outlineStorageKey(attemptId ?? "", questionId ?? "")

  const [snapshot, setSnapshot] = React.useState<{
    key: string
    outline: WritingOutlineDto
    status: OutlineSaveStatus
  }>(() => ({
    key: currentKey,
    outline: serverOutline ?? createDefaultWritingOutline(questionId ?? "", task),
    status: serverOutline ? "saved" : "idle",
  }))

  const [prevKey, setPrevKey] = React.useState(currentKey)
  if (currentKey !== prevKey) {
    setPrevKey(currentKey)
    setSnapshot({
      key: currentKey,
      outline: serverOutline ?? createDefaultWritingOutline(questionId ?? "", task),
      status: serverOutline ? "saved" : "idle",
    })
  }

  const flushOutline = React.useCallback(() => {
    if (!attemptId || !questionId) return Promise.resolve()
    const draft = getOrCreateDraft(localDraftsRef.current, attemptId, questionId, task)
    return saveDraft(draft)
  }, [attemptId, questionId, task])

  React.useLayoutEffect(() => {
    if (!enabled || !attemptId || !questionId) return
    let active = true
    const draft = getOrCreateDraft(localDraftsRef.current, attemptId, questionId, task)
    const server = latestServer.current
    const notify = (status: OutlineSaveStatus) => {
      if (active) {
        setSnapshot({ key: draft.key, outline: draft.outline, status })
      }
    }
    draft.notify = notify
    draft.onSynced = (outline) => {
      synced.current?.(outline)
    }

    if (!draft.dirty && server) {
      const serverUpdatedAtMs = parseUpdatedAtMs(server.updatedAt)
      const draftUpdatedAtMs = parseUpdatedAtMs(draft.outline.updatedAt) || 0
      if (!Number.isFinite(serverUpdatedAtMs) || draftUpdatedAtMs <= serverUpdatedAtMs) {
        draft.outline = server
      }
    }

    const beforeHydration = draft.outline
    notify(draft.dirty ? "saving" : server || parseUpdatedAtMs(draft.outline.updatedAt) > 0 ? "saved" : "idle")

    void safeIdbGet<StoredOutlineEntry>(draft.key)
      .then((local) => {
        if (!active || !local || draft.dirty || draft.outline !== beforeHydration) return
        const serverUpdatedAtMs = parseUpdatedAtMs(server?.updatedAt)
        const preferServer =
          Boolean(server) &&
          (!local.dirty || local.updatedAtMs < serverUpdatedAtMs) &&
          (!Number.isFinite(serverUpdatedAtMs) || local.updatedAtMs <= serverUpdatedAtMs)
        if (preferServer) return
        draft.outline = local.outline
        draft.dirty = local.dirty
        notify(local.dirty ? "saving" : "saved")
        if (local.dirty) {
          pendingDrafts.set(draft.key, draft)
          void saveDraft(draft).catch(() => {})
        }
      })
      .catch(() => {})

    const onVisibility = () => {
      if (document.visibilityState === "hidden") void saveDraft(draft).catch(() => {})
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      active = false
      draft.notify = undefined
      document.removeEventListener("visibilitychange", onVisibility)
      if (timer.current) clearTimeout(timer.current)
      void saveDraft(draft).catch(() => {})
    }
  }, [attemptId, questionId, task, enabled])

  const updateOutline = React.useCallback(
    (patch: { task1?: WritingOutlineTask1; task2?: WritingOutlineTask2 }) => {
      if (!enabled || !questionId) return
      const draft = getOrCreateDraft(localDraftsRef.current, attemptId, questionId, task)
      draft.outline = {
        ...draft.outline,
        ...patch,
        updatedAt: new Date().toISOString(),
      }
      draft.dirty = true
      draft.notify?.("saving")
      if (!attemptId) return
      pendingDrafts.set(draft.key, draft)
      void persistDraft(draft)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        void saveDraft(draft).catch(() => {})
      }, 2000)
    },
    [attemptId, questionId, task, enabled]
  )

  return {
    outline: snapshot.outline,
    saveStatus: snapshot.status,
    updateOutline,
    flushOutline,
  }
}
