import { describe, expect, it } from "vitest"
import cases from "./sm2.cases.json"
import {
  createInitialSrsState,
  deriveVocabStatus,
  formatIntervalLabelVi,
  normalizeLexeme,
  previewNextIntervals,
  sm2Next,
  type SrsQuality,
  type SrsState,
} from "./sm2"

describe("SM-2 frontend parity with backend sm2.cases.json", () => {
  for (const tc of cases.sm2Cases) {
    it(tc.name, () => {
      const input: SrsState = {
        repetitions: tc.state.repetitions,
        interval: tc.state.interval,
        easeFactor: tc.state.easeFactor,
        nextReviewAt: new Date(tc.state.nextReviewAt),
        lastReviewedAt: tc.state.lastReviewedAt ? new Date(tc.state.lastReviewedAt) : null,
        lapses: tc.state.lapses,
      }
      const result = sm2Next(input, tc.quality as SrsQuality, new Date(tc.now))
      expect(result.repetitions).toBe(tc.expected.repetitions)
      expect(result.interval).toBe(tc.expected.interval)
      expect(result.easeFactor).toBe(tc.expected.easeFactor)
      expect(result.lapses).toBe(tc.expected.lapses)
      expect(result.nextReviewAt.toISOString()).toBe(tc.expected.nextReviewAt)
      expect(result.lastReviewedAt?.toISOString()).toBe(tc.expected.lastReviewedAt)
    })
  }

  for (const sc of cases.statusCases) {
    it(sc.name, () => {
      const status = deriveVocabStatus(
        {
          interval: sc.srs.interval,
          lastReviewedAt: sc.srs.lastReviewedAt ? new Date(sc.srs.lastReviewedAt) : null,
        },
        sc.archivedAt ? new Date(sc.archivedAt) : null
      )
      expect(status).toBe(sc.expected)
    })
  }

  it("previews next intervals for qualities 1, 3, 4, 5 and formats Vietnamese labels", () => {
    const now = new Date("2026-12-07T03:00:00.000Z")
    const initial = createInitialSrsState(now)
    const preview = previewNextIntervals(initial, now)

    expect(preview[1].minutes).toBe(10)
    expect(preview[3].interval).toBe(1)
    expect(preview[4].interval).toBe(1)
    expect(preview[5].interval).toBe(1)

    expect(formatIntervalLabelVi(preview[1])).toBe("10 phút")
    expect(formatIntervalLabelVi(preview[4])).toBe("1 ngày")
    expect(formatIntervalLabelVi({ interval: 6, minutes: 6 * 1440 })).toBe("6 ngày")
    expect(formatIntervalLabelVi({ interval: 30, minutes: 30 * 1440 })).toBe("1 tháng")
    expect(formatIntervalLabelVi({ interval: 365, minutes: 365 * 1440 })).toBe("1 năm")
  })

  it("normalizes lexemes consistently with backend", () => {
    expect(normalizeLexeme("  “Technology”  ")).toBe("technology")
    expect(normalizeLexeme("Take-off!")).toBe("take-off")
    expect(normalizeLexeme("  multiple   spaces  ")).toBe("multiple spaces")
  })
})
