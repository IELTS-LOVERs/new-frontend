"use client"

import * as React from "react"
import { useExamAudioPlayer } from "@/features/exam-engine/hooks/use-audio-player"
import { useLessonUiStore } from "@/features/lesson-flow/stores/lesson-ui.store"

export interface UseSegmentPlayerOptions {
  src: string | null
  scope?: string
}

export function useSegmentPlayer({ src, scope }: UseSegmentPlayerOptions) {
  const player = useExamAudioPlayer(src, {
    mode: "practice",
    autoplay: false,
    scope,
  })
  const activeSegmentId = useLessonUiStore((s) => s.activeSegmentId)
  const setActiveSegment = useLessonUiStore((s) => s.setActiveSegment)

  const lastPlayedRef = React.useRef<{
    id: string
    startSec: number
    endSec: number
  } | null>(null)

  const playSegment = React.useCallback(
    (segmentId: string, startSec: number, endSec: number) => {
      const safeMax = player.duration > 0 ? player.duration : Math.max(endSec, startSec, 0)
      const clampedStart = Math.min(Math.max(0, startSec), safeMax)
      const clampedEnd = Math.min(Math.max(clampedStart, endSec), safeMax)
      lastPlayedRef.current = {
        id: segmentId,
        startSec: clampedStart,
        endSec: clampedEnd,
      }
      setActiveSegment(segmentId)
      player.playRange(clampedStart, clampedEnd)
    },
    [player, setActiveSegment]
  )

  const replayActiveSegment = React.useCallback(() => {
    const last = lastPlayedRef.current
    if (!last) return
    playSegment(last.id, last.startSec, last.endSec)
  }, [playSegment])

  const stopSegment = React.useCallback(() => {
    player.stopRange()
    setActiveSegment(null)
  }, [player, setActiveSegment])

  return {
    ...player,
    activeSegmentId,
    playSegment,
    replayActiveSegment,
    stopSegment,
  }
}
