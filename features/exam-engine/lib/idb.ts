"use client"

import { createStore, del, get, keys, set } from "idb-keyval"
import type { ExamHighlightItem } from "./highlight"

const key = (attemptId: string) => `attempt:${attemptId}`

export interface AttemptSnapshot {
  answers: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  flagged: Record<string, true>
  highlights?: ExamHighlightItem[]
  savedAt: number
}

export async function saveAttemptSnapshot(attemptId: string, snapshot: AttemptSnapshot) {
  try {
    await set(key(attemptId), snapshot)
  } catch {
    // bỏ qua lỗi IndexedDB (quota đầy, private mode)
  }
}

export async function loadAttemptSnapshot(attemptId: string): Promise<AttemptSnapshot | null> {
  try {
    const v = await get<AttemptSnapshot>(key(attemptId))
    return v ?? null
  } catch {
    return null
  }
}

export async function clearAttemptSnapshot(attemptId: string) {
  try {
    await del(key(attemptId))
  } catch {
    // bỏ qua
  }
}

// ─── Speaking IDB Store ("ielts-speaking", "blobs") ──────────────────────────

let speakingStore: ReturnType<typeof createStore> | null = null

function getSpeakingStore() {
  if (typeof window === "undefined") return null
  if (!speakingStore) {
    speakingStore = createStore("ielts-speaking", "blobs")
  }
  return speakingStore
}

export async function saveSpeakingChunk(chunkKey: string, blob: Blob): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await set(chunkKey, blob, store)
  } catch {
    // Ignore IDB quota/private-mode errors
  }
}

export async function loadSpeakingChunks(prefix: string): Promise<Blob[]> {
  const store = getSpeakingStore()
  if (!store) return []
  try {
    const allKeys = await keys<string>(store)
    const matching = allKeys
      .filter((k) => typeof k === "string" && k.startsWith(prefix))
      .sort((a, b) => a.localeCompare(b))
    const blobs: Blob[] = []
    for (const k of matching) {
      const b = await get<Blob>(k, store)
      if (b) blobs.push(b)
    }
    return blobs
  } catch {
    return []
  }
}

export async function listSpeakingChunkPrefixes(attemptId: string): Promise<string[]> {
  const store = getSpeakingStore()
  if (!store) return []
  try {
    const allKeys = await keys<string>(store)
    const prefixes = new Set<string>()
    for (const key of allKeys) {
      if (typeof key !== "string" || !key.startsWith(`speaking:${attemptId}:`)) continue
      const match = /^(speaking:[^:]+:[^:]+:\d+:chunk:)\d+$/.exec(key)
      if (match) prefixes.add(match[1])
    }
    return [...prefixes]
  } catch {
    return []
  }
}

export async function deleteSpeakingChunks(prefix: string): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    const allKeys = await keys<string>(store)
    for (const k of allKeys) {
      if (typeof k === "string" && k.startsWith(prefix)) {
        await del(k, store)
      }
    }
  } catch {
    // Ignore
  }
}

export async function saveSpeakingUploadItem<T>(item: T & { id: string }): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await set(`queue:${item.id}`, item, store)
  } catch {
    // Ignore
  }
}

export async function loadSpeakingUploadItems<T extends { attemptId?: string }>(
  attemptId?: string
): Promise<T[]> {
  const store = getSpeakingStore()
  if (!store) return []
  try {
    const allKeys = await keys<string>(store)
    const queueKeys = allKeys
      .filter((k) => typeof k === "string" && k.startsWith("queue:"))
      .sort((a, b) => a.localeCompare(b))
    const items: T[] = []
    for (const k of queueKeys) {
      const item = await get<T>(k, store)
      if (item && (!attemptId || item.attemptId === attemptId)) {
        items.push(item)
      }
    }
    return items
  } catch {
    return []
  }
}

export async function deleteSpeakingUploadItem(id: string): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await del(`queue:${id}`, store)
  } catch {
    // Ignore
  }
}

export async function saveSpeakingPart2Note(
  attemptId: string,
  questionId: string,
  note: string
): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await set(`part2note:${attemptId}:${questionId}`, note, store)
  } catch {
    // Ignore
  }
}

export async function loadSpeakingPart2Note(
  attemptId: string,
  questionId: string
): Promise<string> {
  const store = getSpeakingStore()
  if (!store) return ""
  try {
    return (await get<string>(`part2note:${attemptId}:${questionId}`, store)) ?? ""
  } catch {
    return ""
  }
}

export interface SpeakingBuilderDraft {
  directAnswer: string
  reason: string
  example: string
  conclusion: string
  updatedAt: number
}

export async function saveSpeakingBuilderDraft(
  attemptId: string,
  questionId: string,
  draft: SpeakingBuilderDraft
): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await set(`builder:${attemptId}:${questionId}`, draft, store)
  } catch {
    // Ignore
  }
}

export async function loadSpeakingBuilderDraft(
  attemptId: string,
  questionId: string
): Promise<SpeakingBuilderDraft | null> {
  const store = getSpeakingStore()
  if (!store) return null
  try {
    return (await get<SpeakingBuilderDraft>(`builder:${attemptId}:${questionId}`, store)) ?? null
  } catch {
    return null
  }
}

export async function saveSpeakingShadowBlob(
  attemptId: string,
  questionId: string,
  blob: Blob
): Promise<void> {
  const store = getSpeakingStore()
  if (!store) return
  try {
    await set(`shadow:${attemptId}:${questionId}`, blob, store)
  } catch {
    // Ignore
  }
}

export async function loadSpeakingShadowBlob(
  attemptId: string,
  questionId: string
): Promise<Blob | null> {
  const store = getSpeakingStore()
  if (!store) return null
  try {
    return (await get<Blob>(`shadow:${attemptId}:${questionId}`, store)) ?? null
  } catch {
    return null
  }
}
