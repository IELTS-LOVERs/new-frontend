import { describe, expect, it } from "vitest"
import type { ClassSummary } from "@/lib/api/types"
import { computeClassListStats, filterClasses } from "./class-list-helpers"

const SAMPLE_CLASSES: ClassSummary[] = [
  {
    id: "c-1",
    name: "IELTS Intensive 6.5",
    code: "INT650",
    description: "Lớp tối Thứ 2 - 4 - 6",
    studentsCount: 15,
    assignmentsCount: 4,
  },
  {
    id: "c-2",
    name: "IELTS Foundation",
    code: "FND100",
    description: null,
    studentsCount: 9,
  },
  {
    id: "c-3",
    name: "Speaking Booster",
    code: "SPK700",
    description: "Luyện đề cuối tuần",
    studentsCount: 6,
    assignmentsCount: 2,
  },
]

describe("class-list-helpers", () => {
  it("computeClassListStats sums studentsCount and assignmentsCount ?? 0 (F1-37)", () => {
    expect(computeClassListStats(SAMPLE_CLASSES)).toEqual({
      totalClasses: 3,
      totalStudents: 30,
      totalAssignments: 6,
      avgStudentsPerClass: 10,
    })
  })

  it("computeClassListStats returns zeros for empty list", () => {
    expect(computeClassListStats([])).toEqual({
      totalClasses: 0,
      totalStudents: 0,
      totalAssignments: 0,
      avgStudentsPerClass: 0,
    })
  })

  it("filterClasses returns all classes when query is empty or whitespace", () => {
    expect(filterClasses(SAMPLE_CLASSES, "")).toHaveLength(3)
    expect(filterClasses(SAMPLE_CLASSES, "   ")).toHaveLength(3)
  })

  it("filterClasses matches name, code, and description case-insensitively", () => {
    expect(filterClasses(SAMPLE_CLASSES, "intensive").map((c) => c.id)).toEqual(["c-1"])
    expect(filterClasses(SAMPLE_CLASSES, "fnd100").map((c) => c.id)).toEqual(["c-2"])
    expect(filterClasses(SAMPLE_CLASSES, "CUỐI TUẦN").map((c) => c.id)).toEqual(["c-3"])
  })
})
