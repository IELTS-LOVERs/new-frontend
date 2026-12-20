import { describe, expect, it } from "vitest"
import type { ExamImportWarning } from "@/lib/api/types"
import {
  countGroupWarnings,
  countSectionWarnings,
  getWarningCodeMeta,
  parseWarningPath,
} from "./import-warnings"

describe("parseWarningPath", () => {
  it("extracts sectionIndex, groupIndex, and questionIndex from nested paths", () => {
    expect(parseWarningPath("sections.0.questionGroups.2.questions.4")).toEqual({
      sectionIndex: 0,
      groupIndex: 2,
      questionIndex: 4,
    })
    expect(parseWarningPath("sections.1.questionGroups.0")).toEqual({
      sectionIndex: 1,
      groupIndex: 0,
    })
    expect(parseWarningPath("sections.2")).toEqual({
      sectionIndex: 2,
    })
  })

  it("handles source or empty paths gracefully", () => {
    expect(parseWarningPath("source")).toEqual({})
    expect(parseWarningPath("")).toEqual({})
    expect(parseWarningPath("invalid.path")).toEqual({})
  })
})

describe("warning counting helpers", () => {
  const warnings: ExamImportWarning[] = [
    { path: "sections.0", code: "needs_audio", message: "Thiếu audio" },
    {
      path: "sections.0.questionGroups.0",
      code: "needs_image",
      message: "Thiếu ảnh",
    },
    {
      path: "sections.0.questionGroups.1.questions.0",
      code: "missing_answer",
      message: "Thiếu đáp án câu 1",
    },
    {
      path: "sections.1.questionGroups.0",
      code: "low_confidence_type",
      message: "Kiểm tra dạng câu",
    },
    {
      path: "source",
      code: "unsupported_block",
      message: "Vượt quá 20 trang scan",
    },
  ]

  it("counts warnings per section and per group accurately", () => {
    expect(countSectionWarnings(warnings, 0)).toBe(3)
    expect(countSectionWarnings(warnings, 1)).toBe(1)
    expect(countSectionWarnings(warnings, 2)).toBe(0)

    expect(countGroupWarnings(warnings, 0, 0)).toBe(1)
    expect(countGroupWarnings(warnings, 0, 1)).toBe(1)
    expect(countGroupWarnings(warnings, 1, 0)).toBe(1)
    expect(countGroupWarnings(warnings, 1, 1)).toBe(0)
  })
})

describe("getWarningCodeMeta", () => {
  it("returns Vietnamese labels for every supported warning code", () => {
    const codes = [
      "missing_answer",
      "needs_image",
      "needs_audio",
      "low_confidence_type",
      "count_mismatch",
      "points_over_40",
      "unsupported_block",
    ] as const

    for (const code of codes) {
      const meta = getWarningCodeMeta(code)
      expect(meta.label.length).toBeGreaterThan(0)
      expect(meta.variant).toBeTruthy()
    }
  })
})
