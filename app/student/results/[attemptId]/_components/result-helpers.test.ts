import { describe, expect, it } from "vitest"
import type { AttemptResult, CandidateExam } from "@/lib/api/types"
import {
  applyResultFilter,
  buildRowsBySkill,
  computeMistakeMatrix,
  computeResultMetrics,
  countRowsForFilter,
} from "./result-helpers"

function makeResult(overrides: Partial<AttemptResult> = {}): AttemptResult {
  return {
    attemptId: "att-1",
    examId: "exam-1",
    examTitle: "Cambridge 18 Test 1",
    examDurationMinutes: 40,
    examKind: "mock",
    status: "submitted",
    scores: { overallBand: 7.0, listeningBand: 7.0, readingBand: 7.0 },
    details: [],
    ...overrides,
  }
}

function makeExam(overrides: Partial<CandidateExam> = {}): CandidateExam {
  return {
    id: "exam-1",
    title: "Cambridge 18 Test 1",
    kind: "mock",
    durationMinutes: 40,
    sections: [],
    ...overrides,
  } as CandidateExam
}

describe("result-helpers", () => {
  describe("buildRowsBySkill", () => {
    it("maps exam sections per skill and prefers snapshot prompt over live exam prompt", () => {
      const result = makeResult({
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "listening",
            studentAnswer: "9am",
            acceptedAnswers: ["9am"],
            isCorrect: true,
            prompt: "Frozen snapshot prompt",
          },
        ],
      })
      const exam = makeExam({
        sections: [
          {
            id: "s1",
            skill: "listening",
            part: 1,
            title: "Part 1",
            questionGroups: [
              {
                id: "g1",
                groupType: "sentence_completion",
                instructions: "Write ONE WORD.",
                questions: [
                  { id: "q1", questionNumber: 1, prompt: "Live prompt" },
                  { id: "q2", questionNumber: 2, prompt: "Second question" },
                ],
              },
            ],
          },
        ],
      } as unknown as Partial<CandidateExam>)

      const rows = buildRowsBySkill(result, exam)
      expect(rows.listening).toHaveLength(2)
      expect(rows.listening[0].prompt).toBe("Frozen snapshot prompt")
      expect(rows.listening[0].groupInstructions).toBe("Write ONE WORD.")
      expect(rows.listening[1].prompt).toBe("Second question")
      expect(rows.listening[1].detail).toBeUndefined()
    })

    it("falls back to result.details when exam is undefined", () => {
      const result = makeResult({
        details: [
          {
            questionId: "q-r1",
            questionNumber: 1,
            skill: "reading",
            studentAnswer: "TRUE",
            acceptedAnswers: ["TRUE"],
            isCorrect: true,
            prompt: "Reading Q1",
          },
          {
            questionId: "q-w1",
            questionNumber: 1,
            groupType: "writing_task_1",
            studentAnswer: "Essay text",
            acceptedAnswers: [],
            isCorrect: false,
            prompt: "Write a report",
          },
        ],
      })

      const rows = buildRowsBySkill(result, undefined)
      expect(rows.reading).toHaveLength(1)
      expect(rows.reading[0].prompt).toBe("Reading Q1")
      expect(rows.writing).toHaveLength(1)
      expect(rows.writing[0].prompt).toBe("Write a report")
    })
  })

  describe("applyResultFilter & countRowsForFilter", () => {
    const result = makeResult({
      details: [
        {
          questionId: "q1",
          studentAnswer: "A",
          acceptedAnswers: ["A"],
          isCorrect: true,
        },
        {
          questionId: "q2",
          studentAnswer: "B",
          acceptedAnswers: ["A"],
          isCorrect: false,
        },
        {
          questionId: "q3",
          studentAnswer: "",
          acceptedAnswers: ["C"],
          isCorrect: false,
        },
      ],
    })
    const rows = buildRowsBySkill(result, undefined).listening

    it("filters and counts all, correct, wrong, and blank rows", () => {
      expect(countRowsForFilter(rows, "all")).toBe(3)
      expect(countRowsForFilter(rows, "correct")).toBe(1)
      expect(countRowsForFilter(rows, "wrong")).toBe(1)
      expect(countRowsForFilter(rows, "blank")).toBe(1)
      expect(countRowsForFilter(rows, "wrong_or_blank")).toBe(2)

      expect(applyResultFilter(rows, "correct").map((r) => r.questionId)).toEqual(["q1"])
      expect(applyResultFilter(rows, "wrong").map((r) => r.questionId)).toEqual(["q2"])
      expect(applyResultFilter(rows, "blank").map((r) => r.questionId)).toEqual(["q3"])
      expect(applyResultFilter(rows, "wrong_or_blank").map((r) => r.questionId)).toEqual([
        "q2",
        "q3",
      ])
      expect(applyResultFilter(rows, "all")).toHaveLength(3)
    })

    it("treats whitespace-only studentAnswer consistently as blank (never wrong) and falls back safely on unknown filters", () => {
      const whitespaceResult = makeResult({
        examKind: "practice",
        scoreMode: "raw",
        scores: {},
        details: [
          {
            questionId: "q-ws",
            skill: "reading",
            studentAnswer: "   ",
            acceptedAnswers: ["TRUE"],
            isCorrect: false,
          },
          {
            questionId: "q-wrong",
            skill: "reading",
            studentAnswer: "FALSE",
            acceptedAnswers: ["TRUE"],
            isCorrect: false,
          },
        ],
      })
      const examWithMissingDetail = makeExam({
        sections: [
          {
            id: "s-r",
            skill: "reading",
            part: 1,
            title: "Passage 1",
            questionGroups: [
              {
                id: "g-r",
                groupType: "true_false_not_given",
                questions: [
                  { id: "q-ws", questionNumber: 1, prompt: "P1" },
                  { id: "q-wrong", questionNumber: 2, prompt: "P2" },
                  { id: "q-missing", questionNumber: 3, prompt: "P3" },
                ],
              },
            ],
          },
        ],
      } as unknown as Partial<CandidateExam>)

      const readingRows = buildRowsBySkill(whitespaceResult, examWithMissingDetail).reading
      const metrics = computeResultMetrics(whitespaceResult, undefined)

      expect(metrics.blankCount).toBe(1)
      expect(metrics.wrongCount).toBe(1)
      expect(countRowsForFilter(readingRows, "blank")).toBe(2)
      expect(countRowsForFilter(readingRows, "wrong")).toBe(1)
      expect(applyResultFilter(readingRows, "blank").map((r) => r.questionId)).toEqual([
        "q-ws",
        "q-missing",
      ])
      expect(applyResultFilter(readingRows, "wrong").map((r) => r.questionId)).toEqual([
        "q-wrong",
      ])
      expect(applyResultFilter(readingRows, "unknown-filter")).toHaveLength(3)
    })
  })

  describe("computeResultMetrics", () => {
    it("respects scoreMode='band' on practice exams (does not force raw display)", () => {
      const metrics = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "band",
          scores: { readingBand: 7.5, overallBand: 7.5 },
        }),
        makeExam({ kind: "practice" })
      )

      expect(metrics.isPractice).toBe(true)
      expect(metrics.isRawDisplay).toBe(false)
      expect(metrics.backHref).toBe("/student/practice")
    })

    it("detects writing-only raw practice as isObjectiveEmpty", () => {
      const metrics = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "raw",
          scores: {},
          details: [
            {
              questionId: "w1",
              skill: "writing",
              groupType: "writing_task_2",
              studentAnswer: "Some essay",
              acceptedAnswers: [],
              isCorrect: false,
            },
          ],
        }),
        undefined
      )

      expect(metrics.isRawDisplay).toBe(true)
      expect(metrics.isObjectiveEmpty).toBe(true)
    })

    it("computes fallback correct/wrong/blank counts for raw L/R practice", () => {
      const metrics = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scores: {},
          details: [
            {
              questionId: "q1",
              skill: "reading",
              studentAnswer: "TRUE",
              acceptedAnswers: ["TRUE"],
              isCorrect: true,
            },
            {
              questionId: "q2",
              skill: "reading",
              studentAnswer: "FALSE",
              acceptedAnswers: ["TRUE"],
              isCorrect: false,
            },
            {
              questionId: "q3",
              skill: "reading",
              studentAnswer: "",
              acceptedAnswers: ["TRUE"],
              isCorrect: false,
            },
          ],
        }),
        undefined
      )

      expect(metrics.isRawDisplay).toBe(true)
      expect(metrics.isObjectiveEmpty).toBe(false)
      expect(metrics.correctCount).toBe(1)
      expect(metrics.wrongCount).toBe(1)
      expect(metrics.blankCount).toBe(1)
      expect(metrics.countTotal).toBe(3)
    })

    it("does not mark Reading-only raw attempts with empty details as isObjectiveEmpty", () => {
      const readingOnlyExam = makeExam({
        kind: "practice",
        sections: [
          {
            id: "s-read",
            skill: "reading",
            part: 1,
            title: "Passage 1",
            questionGroups: [],
          },
        ],
      } as unknown as Partial<CandidateExam>)

      const metrics = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "raw",
          status: "expired",
          scores: {},
          totalPoints: 13,
          details: [],
        }),
        readingOnlyExam
      )

      expect(metrics.isRawDisplay).toBe(true)
      expect(metrics.hasWritingSection).toBe(false)
      expect(metrics.isObjectiveEmpty).toBe(false)
    })

    it("detects hasWritingSection from writingReview or writing details when exam is undefined", () => {
      const fromReview = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "raw",
          scores: {},
          details: [],
          writingReview: {
            id: "wr-1",
            attemptId: "att-1",
            overallWritingScore: 6.5,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        }),
        undefined
      )
      expect(fromReview.hasWritingSection).toBe(true)
      expect(fromReview.isWritingGraded).toBe(true)

      const fromDetails = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "raw",
          scores: {},
          writingReview: null,
          details: [
            {
              questionId: "w-1",
              groupType: "writing_task_1",
              studentAnswer: "Chart summary",
              acceptedAnswers: [],
              isCorrect: false,
            },
          ],
        }),
        undefined
      )
      expect(fromDetails.hasWritingSection).toBe(true)
      expect(fromDetails.isObjectiveEmpty).toBe(true)
    })

    it("marks isScoreHidden=true and avoids fallbackWrong on stripped raw mock/practice when showScore=false", () => {
      const hiddenMockRaw = computeResultMetrics(
        makeResult({
          examKind: "mock",
          scoreMode: "raw",
          showScore: false,
          scores: {},
          details: [
            {
              questionId: "q1",
              skill: "reading",
              studentAnswer: "answer-1",
              acceptedAnswers: [],
              isCorrect: false,
            },
            {
              questionId: "q2",
              skill: "reading",
              studentAnswer: "",
              acceptedAnswers: [],
              isCorrect: false,
            },
          ],
        }),
        undefined
      )
      expect(hiddenMockRaw.isScoreHidden).toBe(true)
      expect(hiddenMockRaw.correctCount).toBe(0)
      expect(hiddenMockRaw.wrongCount).toBe(0)
      expect(hiddenMockRaw.blankCount).toBe(0)
      expect(hiddenMockRaw.countTotal).toBe(0)

      const hiddenPracticeRaw = computeResultMetrics(
        makeResult({
          examKind: "practice",
          scoreMode: "raw",
          showScore: false,
          scores: {},
          details: [
            {
              questionId: "q1",
              skill: "listening",
              studentAnswer: "london",
              acceptedAnswers: [],
              isCorrect: false,
            },
          ],
        }),
        undefined
      )
      expect(hiddenPracticeRaw.isScoreHidden).toBe(true)
      expect(hiddenPracticeRaw.wrongCount).toBe(0)
    })
  })

  describe("computeMistakeMatrix", () => {
    it("groups objective details by groupType, excludes writing, and tags highest error-rate type", () => {
      const matrix = computeMistakeMatrix([
        {
          questionId: "q1",
          skill: "reading",
          groupType: "true_false_not_given",
          studentAnswer: "FALSE",
          acceptedAnswers: ["TRUE"],
          isCorrect: false,
        },
        {
          questionId: "q2",
          skill: "reading",
          groupType: "true_false_not_given",
          studentAnswer: "",
          acceptedAnswers: ["TRUE"],
          isCorrect: false,
        },
        {
          questionId: "q3",
          skill: "reading",
          groupType: "matching_headings",
          studentAnswer: "ii",
          acceptedAnswers: ["ii"],
          isCorrect: true,
        },
        {
          questionId: "w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "Essay",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ])

      expect(matrix).toHaveLength(2)
      expect(matrix[0]).toMatchObject({
        groupType: "true_false_not_given",
        total: 2,
        correct: 0,
        wrong: 1,
        blank: 1,
        errorCount: 2,
        errorRate: 100,
        isHighestErrorRate: true,
      })
      expect(matrix[1]).toMatchObject({
        groupType: "matching_headings",
        total: 1,
        correct: 1,
        wrong: 0,
        blank: 0,
        errorCount: 0,
        errorRate: 0,
        isHighestErrorRate: false,
      })
    })
  })
})
