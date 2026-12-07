import { describe, expect, it } from "vitest"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import type { PracticeCatalogItem, QuestionGroupType } from "@/lib/api/types"
import {
  formatPracticeQuestionTypeLabel,
  getExamPartInfo,
  getPracticeQuestionTypeTags,
} from "./practice-card-helpers"

function makeItem(
  overrides: Partial<PracticeCatalogItem> = {}
): PracticeCatalogItem {
  return {
    examId: "exam-1",
    title: "Practice Item",
    durationMinutes: 20,
    questionCount: 13,
    kind: "practice",
    skills: ["reading"],
    progress: { status: "not_started" },
    ...overrides,
  }
}

describe("practice-card-helpers", () => {
  describe("getExamPartInfo", () => {
    it("formats Writing single task, full writing, and empty practice", () => {
      expect(
        getExamPartInfo(
          makeItem({
            skills: ["writing"],
            sections: [{ skill: "writing", part: 1 }],
          }),
          "writing"
        )
      ).toEqual({
        parts: [1],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Task 1",
      })

      expect(
        getExamPartInfo(
          makeItem({
            skills: ["writing"],
            sections: [
              { skill: "writing", part: 2 },
              { skill: "writing", part: 1 },
            ],
          }),
          "writing"
        )
      ).toEqual({
        parts: [1, 2],
        isMultiPart: true,
        isFull: true,
        badgeLabel: "Đề Writing đầy đủ (Task 1 + 2)",
      })

      expect(
        getExamPartInfo(makeItem({ skills: ["writing"], sections: [] }), "writing")
      ).toEqual({
        parts: [],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Luyện tập Writing",
      })
    })

    it("formats Reading single passage, full test (3 passages), and title fallback", () => {
      expect(
        getExamPartInfo(
          makeItem({ curriculum: { collectionName: "Cam 18", part: 2 } }),
          "reading"
        )
      ).toEqual({
        parts: [2],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Passage 2",
      })

      expect(
        getExamPartInfo(makeItem({ parts: [1, 2, 3] }), "reading")
      ).toEqual({
        parts: [1, 2, 3],
        isMultiPart: true,
        isFull: true,
        badgeLabel: "Đề đầy đủ (3 Passage)",
      })

      expect(
        getExamPartInfo(
          makeItem({ title: "Cambridge 16 - Passage 3: The Future" }),
          "reading"
        )
      ).toEqual({
        parts: [3],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Passage 3",
      })
    })

    it("formats Listening parts, full test (4 parts), title fallback, and default fallback", () => {
      expect(
        getExamPartInfo(
          makeItem({ skills: ["listening"], parts: [1, 2, 3, 4] }),
          "listening"
        )
      ).toEqual({
        parts: [1, 2, 3, 4],
        isMultiPart: true,
        isFull: true,
        badgeLabel: "Đề đầy đủ (4 Part)",
      })

      expect(
        getExamPartInfo(
          makeItem({ skills: ["listening"], title: "Vol 3 Section 2 Audio" }),
          "listening"
        )
      ).toEqual({
        parts: [2],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Part 2",
      })

      expect(
        getExamPartInfo(
          makeItem({ skills: ["listening"], title: "General Drill" }),
          "listening"
        ).badgeLabel
      ).toBe("Luyện tập Listening")
    })

    it("formats Speaking single part, multi-part, full test (3 parts), title fallback, and default fallback", () => {
      expect(
        getExamPartInfo(
          makeItem({
            skills: ["speaking"],
            sections: [{ skill: "speaking", part: 2 }],
          }),
          "speaking"
        )
      ).toEqual({
        parts: [2],
        isMultiPart: false,
        isFull: false,
        badgeLabel: "Part 2",
      })

      expect(
        getExamPartInfo(
          makeItem({
            skills: ["speaking"],
            sections: [
              { skill: "speaking", part: 2 },
              { skill: "speaking", part: 3 },
            ],
          }),
          "speaking"
        )
      ).toEqual({
        parts: [2, 3],
        isMultiPart: true,
        isFull: false,
        badgeLabel: "Part 2, 3",
      })

      expect(
        getExamPartInfo(
          makeItem({
            skills: ["speaking"],
            parts: [1, 2, 3],
          }),
          "speaking"
        )
      ).toEqual({
        parts: [1, 2, 3],
        isMultiPart: true,
        isFull: true,
        badgeLabel: "Đề đầy đủ (3 Part)",
      })

      expect(
        getExamPartInfo(
          makeItem({ skills: ["speaking"], title: "Speaking Practice" }),
          "speaking"
        ).badgeLabel
      ).toBe("Luyện tập Speaking")
    })
  })

  describe("formatPracticeQuestionTypeLabel & getPracticeQuestionTypeTags", () => {
    it("delegates every QuestionGroupType to QUESTION_GROUP_TYPE_LABEL", () => {
      const entries = Object.entries(QUESTION_GROUP_TYPE_LABEL) as Array<
        [QuestionGroupType, string]
      >
      for (const [key, expected] of entries) {
        expect(formatPracticeQuestionTypeLabel(key)).toBe(expected)
      }
    })

    it("falls back to Title Case for unknown types", () => {
      expect(formatPracticeQuestionTypeLabel("custom_gap_type")).toBe(
        "Custom Gap Type"
      )
    })

    it("deduplicates tags and enforces the limit", () => {
      expect(
        getPracticeQuestionTypeTags(
          [
            "true_false_not_given",
            "true_false_not_given",
            "sentence_completion",
            "note_completion",
            "short_answer",
          ],
          3
        )
      ).toEqual([
        "True / False / Not Given",
        "Sentence completion",
        "Note completion",
      ])

      expect(getPracticeQuestionTypeTags(undefined)).toEqual([])
    })
  })
})
