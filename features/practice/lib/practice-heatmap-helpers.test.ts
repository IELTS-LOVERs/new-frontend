import { describe, expect, it } from "vitest"
import { computeHeatmapGrid } from "./practice-heatmap-helpers"

describe("computeHeatmapGrid", () => {
  it("returns empty metrics for empty days", () => {
    expect(computeHeatmapGrid([])).toEqual({
      weeks: [],
      monthLabels: [],
      totalPractices: 0,
      activeDays: 0,
    })
  })

  it("calculates active days, total practices, and week columns accurately", () => {
    const result = computeHeatmapGrid([
      { date: "2026-11-01", status: "none", listening: 0, reading: 0, writing: 0 },
      { date: "2026-11-02", status: "reading_only", listening: 0, reading: 2, writing: 0 },
      { date: "2026-11-03", status: "both", listening: 1, reading: 1, writing: 1 },
    ])

    expect(result.activeDays).toBe(2)
    expect(result.totalPractices).toBe(5)
    expect(result.weeks).toHaveLength(1)
    expect(result.monthLabels[0]?.label).toBe("Th 11")
  })
})
