import type { SpeechActivitySegment } from "@/lib/api/types"

export const MIC_CHECK_MIN_DBFS = -45
export const MIC_CHECK_REQUIRED_MS = 1000
export const DEFAULT_VAD_MERGE_GAP_MS = 250

const MIN_DBFS = -100

/**
 * Compute RMS amplitude in dBFS from either Float32Array ([-1, 1])
 * or Uint8Array ([0, 255] centered at 128).
 */
export function calculateRmsDbFS(samples: Float32Array | Uint8Array): number {
  if (samples.length === 0) return MIN_DBFS

  let sumSq = 0
  if (samples instanceof Float32Array) {
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i]
      sumSq += s * s
    }
  } else {
    for (let i = 0; i < samples.length; i += 1) {
      const normalized = (samples[i] - 128) / 128
      sumSq += normalized * normalized
    }
  }

  const rms = Math.sqrt(sumSq / samples.length)
  if (rms <= 1e-5) return MIN_DBFS
  const db = 20 * Math.log10(rms)
  return Math.max(MIN_DBFS, Math.min(0, db))
}

/** Convert dBFS (-100..0) into a normalized [0..1] UI meter level. */
export function dbFSToMeterLevel(dbFS: number): number {
  if (!Number.isFinite(dbFS) || dbFS <= -60) return 0
  if (dbFS >= -6) return 1
  return Math.max(0, Math.min(1, (dbFS + 60) / 54))
}

/** Merge consecutive speech segments separated by gaps strictly shorter than `mergeGapSec`. */
export function mergeSpeechActivity(
  segments: ReadonlyArray<SpeechActivitySegment>,
  mergeGapSec = DEFAULT_VAD_MERGE_GAP_MS / 1000
): SpeechActivitySegment[] {
  if (segments.length === 0) return []
  const sorted = [...segments]
    .filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end >= s.start)
    .sort((a, b) => a.start - b.start)

  if (sorted.length === 0) return []

  const merged: SpeechActivitySegment[] = [{ ...sorted[0] }]
  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i]
    const last = merged[merged.length - 1]
    if (current.start - last.end < mergeGapSec) {
      last.end = Math.max(last.end, current.end)
    } else {
      merged.push({ ...current })
    }
  }
  return merged.slice(0, 500)
}

export interface VadTrackerOptions {
  speechThresholdDb?: number
  mergeGapMs?: number
  micCheckThresholdDb?: number
  micCheckRequiredMs?: number
}

export class VadTracker {
  private readonly speechThresholdDb: number
  private readonly mergeGapSec: number
  private readonly micCheckThresholdDb: number
  private readonly micCheckRequiredMs: number

  private rawSegments: SpeechActivitySegment[] = []
  private currentStartSec: number | null = null
  private pendingEndMs: number | null = null
  private lastAboveThresholdMs: number | null = null
  private peakDb = MIN_DBFS
  private totalMicPassMs = 0
  private lastMicSampleMs: number | null = null

  constructor(options: VadTrackerOptions = {}) {
    this.speechThresholdDb = options.speechThresholdDb ?? MIC_CHECK_MIN_DBFS
    this.mergeGapSec = (options.mergeGapMs ?? DEFAULT_VAD_MERGE_GAP_MS) / 1000
    this.micCheckThresholdDb = options.micCheckThresholdDb ?? MIC_CHECK_MIN_DBFS
    this.micCheckRequiredMs = options.micCheckRequiredMs ?? MIC_CHECK_REQUIRED_MS
  }

  pushSample(dbFS: number, elapsedMs: number): void {
    const clampedMs = Math.max(0, elapsedMs)
    const sec = Number((clampedMs / 1000).toFixed(3))
    if (dbFS > this.peakDb) {
      this.peakDb = dbFS
    }

    const isSpeech = dbFS >= this.speechThresholdDb
    if (isSpeech) {
      if (this.currentStartSec === null) {
        this.currentStartSec = sec
      }
      this.lastAboveThresholdMs = clampedMs
      this.pendingEndMs = null
    } else if (this.currentStartSec !== null) {
      if (this.pendingEndMs === null) {
        this.pendingEndMs = clampedMs
      }
      const silenceGapSec =
        this.lastAboveThresholdMs !== null
          ? (clampedMs - this.lastAboveThresholdMs) / 1000
          : 0
      if (silenceGapSec >= this.mergeGapSec) {
        this.rawSegments.push({
          start: this.currentStartSec,
          end: Number(((this.pendingEndMs ?? clampedMs) / 1000).toFixed(3)),
        })
        this.currentStartSec = null
        this.pendingEndMs = null
        this.lastAboveThresholdMs = null
      }
    }

    // Track cumulative duration above micCheckThresholdDb
    if (dbFS >= this.micCheckThresholdDb) {
      if (this.lastMicSampleMs !== null) {
        const dt = Math.max(0, Math.min(500, clampedMs - this.lastMicSampleMs))
        this.totalMicPassMs += dt
      }
      this.lastMicSampleMs = clampedMs
    } else {
      this.lastMicSampleMs = null
    }
  }

  getPeakDbFS(): number {
    return this.peakDb
  }

  hasPassedMicCheck(): boolean {
    return (
      this.peakDb >= this.micCheckThresholdDb &&
      this.totalMicPassMs >= this.micCheckRequiredMs
    )
  }

  finalize(totalElapsedMs: number): SpeechActivitySegment[] {
    const fallbackEndMs = Math.max(0, totalElapsedMs)
    const endSec = Number(((this.pendingEndMs ?? fallbackEndMs) / 1000).toFixed(3))
    const segments = [...this.rawSegments]
    if (this.currentStartSec !== null && endSec >= this.currentStartSec) {
      segments.push({ start: this.currentStartSec, end: endSec })
    }
    return mergeSpeechActivity(segments, this.mergeGapSec)
  }

  reset(): void {
    this.rawSegments = []
    this.currentStartSec = null
    this.pendingEndMs = null
    this.lastAboveThresholdMs = null
    this.peakDb = MIN_DBFS
    this.totalMicPassMs = 0
    this.lastMicSampleMs = null
  }
}
