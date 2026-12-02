import { describe, expect, it } from "vitest"
import {
  computeExamAlertDisplay,
  computeMilestoneSkillDelta,
  formatShortExamDate,
  normalizeMilestoneList,
  toDateInputValue,
  UPCOMING_EXAM_ALERT_DAYS,
} from "./milestone-helpers"

describe("milestone-helpers", () => {
  it("normalizes all 5 milestones in canonical order", () => {
    const normalized = normalizeMilestoneList([
      { milestoneKey: "final_1", listening: 6.5 },
      { milestoneKey: "entrance", listening: 5.5 },
    ])

    expect(Object.keys(normalized)).toEqual([
      "entrance",
      "midterm_1",
      "final_1",
      "midterm_2",
      "final_course",
    ])
    expect(normalized.entrance.listening).toBe(5.5)
    expect(normalized.midterm_1.listening).toBeNull()
    expect(normalized.final_1.listening).toBe(6.5)
  })

  it("computes up (Green), same (Orange), down (Red), and skips missing intermediate tests", () => {
    const map = normalizeMilestoneList([
      { milestoneKey: "entrance", listening: 5.5, reading: 6.0, writing: 5.5 },
      // midterm_1 omitted intentionally for listening & writing
      { milestoneKey: "final_1", listening: 6.0, reading: 6.0, writing: 5.0 },
      { milestoneKey: "midterm_2", reading: 5.5, writing: 5.5 },
    ])

    const entranceL = computeMilestoneSkillDelta(map, "entrance", "listening")
    expect(entranceL.direction).toBe("baseline")
    expect(entranceL.formattedDelta).toBeNull()

    const final1L = computeMilestoneSkillDelta(map, "final_1", "listening")
    expect(final1L.direction).toBe("up")
    expect(final1L.symbol).toBe("↑")
    expect(final1L.previous).toBe(5.5)
    expect(final1L.formattedDelta).toBe("+0.5")

    const final1R = computeMilestoneSkillDelta(map, "final_1", "reading")
    expect(final1R.direction).toBe("same")
    expect(final1R.symbol).toBe("=")
    expect(final1R.formattedDelta).toBe("0.0")

    const final1W = computeMilestoneSkillDelta(map, "final_1", "writing")
    expect(final1W.direction).toBe("down")
    expect(final1W.symbol).toBe("↓")
    expect(final1W.formattedDelta).toBe("-0.5")

    const midterm2W = computeMilestoneSkillDelta(map, "midterm_2", "writing")
    expect(midterm2W.direction).toBe("up")
    expect(midterm2W.previous).toBe(5.0)
    expect(midterm2W.formattedDelta).toBe("+0.5")
  })

  it("flags upcoming exams strictly within 0..60 days", () => {
    const now = new Date("2026-12-01T00:00:00Z")

    expect(UPCOMING_EXAM_ALERT_DAYS).toBe(60)
    expect(computeExamAlertDisplay("2026-12-01T00:00:00Z", null, now)).toEqual({
      isUpcoming: true,
      daysToExam: 0,
      badgeText: "Thi hôm nay",
      isUrgent: true,
    })
    expect(computeExamAlertDisplay("2027-01-30T00:00:00Z", null, now)).toEqual({
      isUpcoming: true,
      daysToExam: 60,
      badgeText: "Còn 60 ngày",
      isUrgent: false,
    })
    expect(computeExamAlertDisplay("2027-01-31T00:00:00Z", null, now)).toEqual({
      isUpcoming: false,
      daysToExam: 61,
      badgeText: null,
      isUrgent: false,
    })
    expect(computeExamAlertDisplay("2026-11-29T00:00:00Z", null, now)).toEqual({
      isUpcoming: false,
      daysToExam: -2,
      badgeText: null,
      isUrgent: false,
    })
  })

  it("preserves calendar date strings without timezone shift", () => {
    expect(toDateInputValue("2027-01-30")).toBe("2027-01-30")
    expect(formatShortExamDate("2027-01-30T00:00:00.000Z")).toBe("30/01/2027")
  })
})
