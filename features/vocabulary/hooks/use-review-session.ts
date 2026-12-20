"use client"

import * as React from "react"
import { QueryClientContext } from "@tanstack/react-query"
import { get as idbGet, set as idbSet } from "idb-keyval"
import { ApiError } from "@/lib/api/client"
import { queryKeys } from "@/lib/api/query-keys"
import type { SrsRatingQuality, VocabularyItemDto } from "@/lib/api/types"
import {
  getVocabularyReviewQueueApi,
  reviewVocabularyApi,
} from "@/lib/api/vocabulary"

export const VOCAB_OFFLINE_QUEUE_KEY = "vocab-review-queue"
const FORGOT_REPOST_WINDOW_MS = 10 * 60_000

export interface OfflineReviewEntry {
  id: string
  quality: SrsRatingQuality
  reviewedAt: string
  clientReviewId: string
}

export interface ReviewSessionSummaryStats {
  reviewedActions: number
  rememberedCount: number
  forgotCount: number
  hardestCard: VocabularyItemDto | null
}

function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true
  if (error instanceof TypeError) return true
  if (error instanceof ApiError && error.status === 0) return true
  return false
}

function generateClientReviewId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

async function readOfflineQueue(): Promise<OfflineReviewEntry[]> {
  try {
    const raw = await idbGet<OfflineReviewEntry[]>(VOCAB_OFFLINE_QUEUE_KEY)
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

async function writeOfflineQueue(items: OfflineReviewEntry[]): Promise<void> {
  try {
    await idbSet(VOCAB_OFFLINE_QUEUE_KEY, items)
  } catch {
    // Ignore IDB storage failures in restricted environments
  }
}

export interface UseReviewSessionOptions {
  initialLimit?: number
}

export function useReviewSession(options: UseReviewSessionOptions = {}) {
  const initialLimit = options.initialLimit ?? 20
  const queryClient = React.useContext(QueryClientContext)

  const [queue, setQueue] = React.useState<VocabularyItemDto[]>([])
  const [totalCards, setTotalCards] = React.useState(0)
  const [completedUniqueIds, setCompletedUniqueIds] = React.useState<Set<string>>(
    () => new Set()
  )
  const [dueRemaining, setDueRemaining] = React.useState(0)
  const [newRemaining, setNewRemaining] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<unknown>(null)
  const [isRating, setIsRating] = React.useState(false)
  const [pendingOfflineCount, setPendingOfflineCount] = React.useState(0)

  const [reviewedActions, setReviewedActions] = React.useState(0)
  const [rememberedCount, setRememberedCount] = React.useState(0)
  const [forgotCount, setForgotCount] = React.useState(0)
  const [forgotHits, setForgotHits] = React.useState<Record<string, number>>(
    {}
  )
  const [cardById, setCardById] = React.useState<
    Record<string, VocabularyItemDto>
  >({})
  const forgotLastPostedAtRef = React.useRef<Map<string, number>>(new Map())
  const isRatingRef = React.useRef(false)
  const ratedStepRef = React.useRef<{ cardId: string; step: number; clientReviewId: string } | null>(null)
  const flushingRef = React.useRef(false)

  const invalidateVocabularyQueries = React.useCallback(() => {
    if (!queryClient) return
    void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.stats() })
    void queryClient.invalidateQueries({ queryKey: ["vocabulary", "list"] })
  }, [queryClient])

  const flushOfflineQueue = React.useCallback(async () => {
    if (flushingRef.current) return
    if (typeof navigator !== "undefined" && navigator.onLine === false) return

    flushingRef.current = true
    try {
      const existing = await readOfflineQueue()
      if (existing.length === 0) {
        setPendingOfflineCount(0)
        return
      }

      const sorted = existing
        .slice()
        .sort(
          (a, b) =>
            new Date(a.reviewedAt).getTime() - new Date(b.reviewedAt).getTime()
        )

      const remaining: OfflineReviewEntry[] = []
      let flushedAny = false

      for (let i = 0; i < sorted.length; i += 1) {
        const entry = sorted[i]!
        try {
          await reviewVocabularyApi(entry.id, {
            quality: entry.quality,
            reviewedAt: entry.reviewedAt,
            clientReviewId: entry.clientReviewId,
          })
          flushedAny = true
        } catch (err) {
          if (isOfflineOrNetworkError(err)) {
            remaining.push(...sorted.slice(i))
            break
          }
          // Non-network server validation error: drop stuck entry so queue doesn't wedge
        }
      }

      await writeOfflineQueue(remaining)
      setPendingOfflineCount(remaining.length)
      if (flushedAny) {
        invalidateVocabularyQueries()
      }
    } finally {
      flushingRef.current = false
    }
  }, [invalidateVocabularyQueries])

  const applyQueueResponse = React.useCallback(
    (res: {
      items: VocabularyItemDto[]
      dueRemaining: number
      newRemaining: number
    }) => {
      setQueue(res.items)
      setTotalCards(res.items.length)
      setCompletedUniqueIds(new Set())
      setDueRemaining(res.dueRemaining)
      setNewRemaining(res.newRemaining)
      setReviewedActions(0)
      setRememberedCount(0)
      setForgotCount(0)
      setForgotHits({})
      forgotLastPostedAtRef.current = new Map()
      ratedStepRef.current = null
      const record: Record<string, VocabularyItemDto> = {}
      for (const item of res.items) {
        record[item.id] = item
      }
      setCardById(record)
    },
    []
  )

  const loadQueue = React.useCallback(
    async (limit: number) => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await getVocabularyReviewQueueApi(limit)
        applyQueueResponse(res)
      } catch (err) {
        setError(err)
      } finally {
        setIsLoading(false)
      }
    },
    [applyQueueResponse]
  )

  React.useEffect(() => {
    let cancelled = false
    getVocabularyReviewQueueApi(initialLimit)
      .then((res) => {
        if (!cancelled) applyQueueResponse(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    void readOfflineQueue().then((items) => {
      if (!cancelled) setPendingOfflineCount(items.length)
    })
    void flushOfflineQueue()
    return () => {
      cancelled = true
    }
  }, [applyQueueResponse, initialLimit, flushOfflineQueue])

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const onOnline = () => {
      void flushOfflineQueue()
    }
    window.addEventListener("online", onOnline)
    return () => window.removeEventListener("online", onOnline)
  }, [flushOfflineQueue])

  const currentItem = queue[0] ?? null
  const isFinished = !isLoading && !error && totalCards > 0 && queue.length === 0
  const isEmptyQueue = !isLoading && !error && totalCards === 0

  const rate = React.useCallback(
    async (quality: SrsRatingQuality) => {
      const card = queue[0]
      if (!card || isRatingRef.current) return
      const previousStep = ratedStepRef.current
      if (previousStep?.cardId === card.id && previousStep.step === reviewedActions) return

      isRatingRef.current = true
      const clientReviewId = generateClientReviewId()
      ratedStepRef.current = { cardId: card.id, step: reviewedActions, clientReviewId }

      setIsRating(true)
      const nowMs = Date.now()
      const reviewedAt = new Date(nowMs).toISOString()

      setReviewedActions((c) => c + 1)
      if (quality === 1) {
        setForgotCount((c) => c + 1)
        setForgotHits((prev) => ({
          ...prev,
          [card.id]: (prev[card.id] ?? 0) + 1,
        }))
        // Re-queue card to the end of the session
        setQueue((prev) => [...prev.slice(1), card])
      } else {
        setRememberedCount((c) => c + 1)
        setCompletedUniqueIds((prev) => {
          const next = new Set(prev)
          next.add(card.id)
          return next
        })
        setQueue((prev) => prev.slice(1))
      }

      // Skip posting a second "Quên" review within 10 minutes for the same card
      const lastForgotAt = forgotLastPostedAtRef.current.get(card.id)
      const skipServerPost =
        quality === 1 &&
        lastForgotAt !== undefined &&
        nowMs - lastForgotAt < FORGOT_REPOST_WINDOW_MS

      if (quality === 1 && !skipServerPost) {
        forgotLastPostedAtRef.current.set(card.id, nowMs)
      }

      try {
        if (!skipServerPost) {
          const enqueueOffline = async () => {
            const existing = await readOfflineQueue()
            const nextQueue = [
              ...existing,
              {
                id: card.id,
                quality,
                reviewedAt,
                clientReviewId,
              },
            ]
            await writeOfflineQueue(nextQueue)
            setPendingOfflineCount(nextQueue.length)
          }

          if (typeof navigator !== "undefined" && navigator.onLine === false) {
            await enqueueOffline()
          } else {
            try {
              const res = await reviewVocabularyApi(card.id, {
                quality,
                reviewedAt,
                clientReviewId,
              })
              setCardById((prev) => ({ ...prev, [card.id]: res.item }))
              if (quality === 1) {
                setQueue((prev) =>
                  prev.map((item) => (item.id === card.id ? res.item : item))
                )
              }
              invalidateVocabularyQueries()
            } catch (err) {
              if (isOfflineOrNetworkError(err)) {
                await enqueueOffline()
              } else {
                setError(err)
              }
            }
          }
        }
      } finally {
        isRatingRef.current = false
        setIsRating(false)
      }
    },
    [queue, reviewedActions, invalidateVocabularyQueries]
  )

  const hardestCard = React.useMemo<VocabularyItemDto | null>(() => {
    let bestId: string | null = null
    let bestHits = 0
    for (const [id, hits] of Object.entries(forgotHits)) {
      if (hits > bestHits) {
        bestHits = hits
        bestId = id
      }
    }
    if (bestId) return cardById[bestId] ?? null
    return null
  }, [forgotHits, cardById])

  return {
    currentItem,
    queue,
    totalCards,
    completedCount: completedUniqueIds.size,
    dueRemaining,
    newRemaining,
    isLoading,
    isRating,
    error,
    isFinished,
    isEmptyQueue,
    pendingOfflineCount,
    summary: {
      reviewedActions,
      rememberedCount,
      forgotCount,
      hardestCard,
    } satisfies ReviewSessionSummaryStats,
    rate,
    reload: () => loadQueue(initialLimit),
    loadMoreNew: (limit = 10) => loadQueue(limit),
    flushOfflineQueue,
  }
}
