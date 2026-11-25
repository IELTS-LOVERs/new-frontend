import { describe, expect, it } from "vitest"
import {
  computeDeadlineCountdown,
  deadlineLabel,
  formatDefaultExtendDeadline,
  isDeadlineOverdue,
  isDeadlineSoon,
  parseExtendDeadlineIso,
} from "./assignment-helpers"

const NOW = new Date("2026-11-25T12:00:00.000Z").getTime()

describe("assignment-helpers", () => {
  describe("parseExtendDeadlineIso", () => {
    it("returns ISO string for valid datetime-local and ISO timestamp inputs", () => {
      expect(parseExtendDeadlineIso("2026-12-02T14:30")).toBe(
        new Date("2026-12-02T14:30").toISOString()
      )
      expect(parseExtendDeadlineIso("2026-05-10T14:30:00")).toBe(
        new Date("2026-05-10T14:30:00").toISOString()
      )
      expect(parseExtendDeadlineIso("2026-05-10T14:30:00.000Z")).toBe(
        "2026-05-10T14:30:00.000Z"
      )
      expect(parseExtendDeadlineIso("2024-02-29T10:00")).toBe(
        new Date("2024-02-29T10:00").toISOString()
      )
    })

    it("returns null for empty, whitespace, bare numbers, or invalid/rollover date strings", () => {
      expect(parseExtendDeadlineIso("")).toBeNull()
      expect(parseExtendDeadlineIso("   ")).toBeNull()
      expect(parseExtendDeadlineIso("not-a-date")).toBeNull()
      expect(parseExtendDeadlineIso("12345")).toBeNull()
      expect(parseExtendDeadlineIso("2026")).toBeNull()
      expect(parseExtendDeadlineIso("2026-13-01T00:00")).toBeNull()
      expect(parseExtendDeadlineIso("2026-13-45T99:99")).toBeNull()
      expect(parseExtendDeadlineIso("2026-02-30T10:00")).toBeNull()
      expect(parseExtendDeadlineIso("2026-02-29T10:00")).toBeNull()
      expect(parseExtendDeadlineIso("2026-04-31T10:00")).toBeNull()
      expect(parseExtendDeadlineIso("2026-05-10T24:00")).toBeNull()
    })
  })

  describe("formatDefaultExtendDeadline", () => {
    it("adds 7 days to a valid current deadline and formats as YYYY-MM-DDTHH:mm", () => {
      const result = formatDefaultExtendDeadline("2026-11-25T10:15:00.000Z", NOW)
      const expected = new Date("2026-11-25T10:15:00.000Z")
      expected.setDate(expected.getDate() + 7)
      const pad = (n: number) => String(n).padStart(2, "0")
      const expectedStr = `${expected.getFullYear()}-${pad(expected.getMonth() + 1)}-${pad(expected.getDate())}T${pad(expected.getHours())}:${pad(expected.getMinutes())}`
      expect(result).toBe(expectedStr)
    })

    it("falls back to fallbackNow + 7 days when currentDeadline is null or invalid", () => {
      const expected = new Date(NOW)
      expected.setDate(expected.getDate() + 7)
      const pad = (n: number) => String(n).padStart(2, "0")
      const expectedStr = `${expected.getFullYear()}-${pad(expected.getMonth() + 1)}-${pad(expected.getDate())}T${pad(expected.getHours())}:${pad(expected.getMinutes())}`

      expect(formatDefaultExtendDeadline(null, NOW)).toBe(expectedStr)
      expect(formatDefaultExtendDeadline("invalid", NOW)).toBe(expectedStr)
    })
  })

  describe("isDeadlineSoon", () => {
    it("returns false when now === 0 (pre-hydration)", () => {
      expect(isDeadlineSoon("2026-11-25T13:00:00.000Z", 0)).toBe(false)
    })

    it("returns true only when deadline is within [0, 24h) ahead of now", () => {
      expect(isDeadlineSoon("2026-11-25T12:00:00.000Z", NOW)).toBe(true)
      expect(isDeadlineSoon("2026-11-25T23:00:00.000Z", NOW)).toBe(true)
      expect(isDeadlineSoon("2026-11-26T12:00:00.000Z", NOW)).toBe(false)
      expect(isDeadlineSoon("2026-11-25T11:59:59.000Z", NOW)).toBe(false)
      expect(isDeadlineSoon(null, NOW)).toBe(false)
    })
  })

  describe("isDeadlineOverdue", () => {
    it("returns false when now === 0 and checks strictly < now after hydration", () => {
      expect(isDeadlineOverdue("2026-11-25T11:00:00.000Z", 0)).toBe(false)
      expect(isDeadlineOverdue("2026-11-25T11:59:59.000Z", NOW)).toBe(true)
      expect(isDeadlineOverdue("2026-11-25T12:00:00.000Z", NOW)).toBe(false)
      expect(isDeadlineOverdue(null, NOW)).toBe(false)
    })
  })

  describe("deadlineLabel", () => {
    it("returns 'Không giới hạn' for nullish or invalid deadline", () => {
      expect(deadlineLabel(null, NOW)).toBe("Không giới hạn")
      expect(deadlineLabel(undefined, 0)).toBe("Không giới hạn")
    })

    it("returns '—' when now === 0 (pre-hydration) and deadline is valid", () => {
      expect(deadlineLabel("2026-11-25T13:00:00.000Z", 0)).toBe("—")
    })

    it("formats overdue, under-1-day, and multi-day deadlines relative to now", () => {
      expect(deadlineLabel("2026-11-25T10:00:00.000Z", NOW)).toMatch(/^Quá hạn /)
      expect(deadlineLabel("2026-11-25T18:00:00.000Z", NOW)).toBe("Còn dưới 1 ngày")
      expect(deadlineLabel("2026-11-28T12:00:00.000Z", NOW)).toBe("Còn 3 ngày")
    })
  })

  describe("computeDeadlineCountdown", () => {
    it("returns null remainingSeconds and overdue=false when now === 0 or deadline invalid", () => {
      expect(computeDeadlineCountdown("2026-11-25T13:00:00.000Z", 0)).toEqual({
        deadlineMs: new Date("2026-11-25T13:00:00.000Z").getTime(),
        remainingSeconds: null,
        overdue: false,
      })
      expect(computeDeadlineCountdown("invalid-date", NOW)).toEqual({
        deadlineMs: null,
        remainingSeconds: null,
        overdue: false,
      })
    })

    it("computes remainingSeconds and overdue accurately", () => {
      expect(computeDeadlineCountdown("2026-11-25T13:05:00.000Z", NOW)).toEqual({
        deadlineMs: new Date("2026-11-25T13:05:00.000Z").getTime(),
        remainingSeconds: 3900,
        overdue: false,
      })
      expect(computeDeadlineCountdown("2026-11-25T11:00:00.000Z", NOW)).toEqual({
        deadlineMs: new Date("2026-11-25T11:00:00.000Z").getTime(),
        remainingSeconds: 0,
        overdue: true,
      })
    })
  })
})
