import { describe, expect, it } from "vitest"
import {
  MIC_CHECK_MIN_DBFS,
  MIC_CHECK_REQUIRED_MS,
  VadTracker,
  calculateRmsDbFS,
  mergeSpeechActivity,
} from "./vad"

describe("vad.ts", () => {
  it("calculates RMS dBFS accurately for silence and full-scale signals", () => {
    const silence = new Float32Array(128).fill(0)
    expect(calculateRmsDbFS(silence)).toBeLessThanOrEqual(-100)

    const loud = new Float32Array(128).fill(0.5)
    // 20 * log10(0.5) ≈ -6.02 dBFS
    expect(calculateRmsDbFS(loud)).toBeCloseTo(-6.02, 1)

    const byteMid = new Uint8Array(128).fill(128)
    expect(calculateRmsDbFS(byteMid)).toBeLessThanOrEqual(-100)
  })

  it("merges speech segments separated by gaps shorter than 250ms", () => {
    const merged = mergeSpeechActivity(
      [
        { start: 0.2, end: 1.0 },
        { start: 1.15, end: 2.0 }, // 150ms gap -> merge
        { start: 2.6, end: 3.4 }, // 600ms gap -> keep separate
      ],
      0.25
    )

    expect(merged).toEqual([
      { start: 0.2, end: 2.0 },
      { start: 2.6, end: 3.4 },
    ])
  })

  it("tracks live speech activity and mic check threshold (>= -45 dBFS for >= 1s)", () => {
    expect(MIC_CHECK_MIN_DBFS).toBe(-45)
    expect(MIC_CHECK_REQUIRED_MS).toBe(1000)

    const tracker = new VadTracker({ speechThresholdDb: -45, mergeGapMs: 250 })

    // Silent frame
    tracker.pushSample(-70, 0)
    // Active speech for 600ms
    tracker.pushSample(-30, 500)
    tracker.pushSample(-28, 1100)
    expect(tracker.hasPassedMicCheck()).toBe(false)

    // Brief 100ms dip (< 250ms merge gap) then another 500ms speech
    tracker.pushSample(-65, 1150)
    tracker.pushSample(-25, 1200)
    tracker.pushSample(-25, 1750)
    tracker.pushSample(-70, 1800)

    expect(tracker.hasPassedMicCheck()).toBe(true)
    const segments = tracker.finalize(2000)
    expect(segments).toEqual([{ start: 0.5, end: 1.8 }])
  })
})
