import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  BAND_OPTIONS,
  clearGradingDraft,
  computeCriterionBand,
  computePreviewOverall,
  getCriteriaCommentsPayload,
  getGradingDraftStorageKey,
  getNextPendingAttempt,
  GRADING_QUICK_SAVE_STORAGE_KEY,
  loadGradingDraft,
  loadQuickSavePreference,
  roundIeltsBand,
  saveGradingDraft,
  saveQuickSavePreference,
  writingReviewToDraft,
  type GradingDraft,
} from "./grading-helpers"
import type { PendingWritingSubmission, WritingReview } from "@/lib/api/types"

describe("grading-helpers", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("exposes BAND_OPTIONS from 0.0 to 9.0 in 0.5 increments", () => {
    expect(BAND_OPTIONS).toHaveLength(19)
    expect(BAND_OPTIONS[0]).toBe("0.0")
    expect(BAND_OPTIONS[18]).toBe("9.0")
  })

  it("roundIeltsBand rounds on IELTS 0.25 and 0.75 boundaries", () => {
    expect(roundIeltsBand(6.24)).toBe(6.0)
    expect(roundIeltsBand(6.25)).toBe(6.5)
    expect(roundIeltsBand(6.74)).toBe(6.5)
    expect(roundIeltsBand(6.75)).toBe(7.0)
    expect(roundIeltsBand(0)).toBe(0)
    expect(roundIeltsBand(9)).toBe(9)
  })

  it("computePreviewOverall handles weighted two-task, single-task, null, and invalid inputs", () => {
    expect(computePreviewOverall("6.0", "6.5")).toBe("6.5")
    expect(computePreviewOverall("6.5", "7.5")).toBe("7.0")
    expect(computePreviewOverall("6.0", null)).toBe("6.0")
    expect(computePreviewOverall(null, "7.0")).toBe("7.0")
    expect(computePreviewOverall(null, null)).toBeNull()
    expect(computePreviewOverall("abc", null)).toBeNull()
    expect(computePreviewOverall(" ", "abc")).toBeNull()
  })

  it("saves, loads, and clears draft under grading-draft:<attemptId>", () => {
    const draft: GradingDraft = {
      task1Score: "6.5",
      task1Comment: "Clear overview",
      task2Score: "7.0",
      task2Comment: "Well developed",
      generalFeedback: "Good work",
    }

    expect(getGradingDraftStorageKey("att-123")).toBe("grading-draft:att-123")
    expect(loadGradingDraft("att-123")).toBeNull()

    saveGradingDraft("att-123", draft)
    expect(loadGradingDraft("att-123")).toEqual(draft)

    clearGradingDraft("att-123")
    expect(loadGradingDraft("att-123")).toBeNull()
  })

  it("warns and returns null on corrupt JSON without throwing", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    localStorage.setItem(getGradingDraftStorageKey("att-bad"), "{invalid-json")

    expect(loadGradingDraft("att-bad")).toBeNull()
    expect(warnSpy).toHaveBeenCalledWith("Failed to load grading draft:", expect.any(SyntaxError))
  })

  it("returns null when localStorage contains a JSON array or non-object primitive", () => {
    localStorage.setItem(getGradingDraftStorageKey("att-arr"), "[]")
    expect(loadGradingDraft("att-arr")).toBeNull()

    localStorage.setItem(getGradingDraftStorageKey("att-null"), "null")
    expect(loadGradingDraft("att-null")).toBeNull()

    localStorage.setItem(getGradingDraftStorageKey("att-num"), "123")
    expect(loadGradingDraft("att-num")).toBeNull()
  })

  it("warns gracefully when localStorage.setItem or removeItem throws", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError")
    })
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError")
    })

    expect(() =>
      saveGradingDraft("att-err", {
        task1Score: "6.0",
        task1Comment: "",
        task2Score: null,
        task2Comment: "",
        generalFeedback: "",
      })
    ).not.toThrow()
    expect(() => clearGradingDraft("att-err")).not.toThrow()
    expect(warnSpy).toHaveBeenCalledTimes(2)
  })

  it("getNextPendingAttempt supports sequential, wrap-around, unqueued, single-item, and empty queues", () => {
    const makeItem = (attemptId: string): PendingWritingSubmission => ({
      attemptId,
      studentName: `Student ${attemptId}`,
      studentEmail: `${attemptId}@example.com`,
      examTitle: "Test",
      submittedAt: "2026-11-25T10:00:00Z",
      hasSuspiciousActivity: false,
    })

    const queue = [makeItem("att-1"), makeItem("att-2"), makeItem("att-3")]

    expect(getNextPendingAttempt(queue, "att-1")?.attemptId).toBe("att-2")
    expect(getNextPendingAttempt(queue, "att-3")?.attemptId).toBe("att-1")
    expect(getNextPendingAttempt(queue, "att-99")?.attemptId).toBe("att-1")
    expect(getNextPendingAttempt([makeItem("att-1")], "att-1")).toBeNull()
    expect(getNextPendingAttempt([], "att-1")).toBeNull()

    const duplicateQueue = [makeItem("att-1"), makeItem("att-1"), makeItem("att-2")]
    expect(getNextPendingAttempt(duplicateQueue, "att-1")?.attemptId).toBe("att-2")
    expect(
      getNextPendingAttempt([makeItem("att-1"), makeItem("att-1")], "att-1")
    ).toBeNull()
  })

  it("writingReviewToDraft converts full, partial, zero-score, and null reviews cleanly", () => {
    expect(writingReviewToDraft(null)).toBeNull()
    expect(writingReviewToDraft(undefined)).toBeNull()

    const fullReview: WritingReview = {
      id: "rev-1",
      attemptId: "att-1",
      task1: { score: 6, comment: "Clear overview" },
      task2: { score: 7.5, comment: null },
      overallWritingScore: 7,
      generalFeedback: "Good progress",
      createdAt: "2026-11-25T10:00:00Z",
      updatedAt: "2026-11-25T10:00:00Z",
    }
    expect(writingReviewToDraft(fullReview)).toEqual({
      task1Score: "6.0",
      task1Comment: "Clear overview",
      task2Score: "7.5",
      task2Comment: "",
      generalFeedback: "Good progress",
    })

    const task2OnlyZero: WritingReview = {
      id: "rev-2",
      attemptId: "att-2",
      task2: { score: 0 },
      overallWritingScore: 0,
      generalFeedback: null,
      createdAt: "2026-11-25T10:00:00Z",
      updatedAt: "2026-11-25T10:00:00Z",
    }
    expect(writingReviewToDraft(task2OnlyZero)).toEqual({
      task1Score: null,
      task1Comment: "",
      task2Score: "0.0",
      task2Comment: "",
      generalFeedback: "",
    })

    expect(
      writingReviewToDraft({
        task1: { score: 6.5, comment: "Nice chart" },
        generalFeedback: "Well done",
      })
    ).toEqual({
      task1Score: "6.5",
      task1Comment: "Nice chart",
      task2Score: null,
      task2Comment: "",
      generalFeedback: "Well done",
    })
  })

  it("computeCriterionBand averages 4 criteria with IELTS 0.5 rounding and returns null when incomplete", () => {
    expect(
      computeCriterionBand({
        taskAchievement: "6.0",
        coherence: "6.5",
        lexical: "7.0",
        grammar: "6.5",
      })
    ).toBe("6.5")

    expect(
      computeCriterionBand({
        taskAchievement: "6.0",
        coherence: "7.0",
        lexical: "7.0",
        grammar: "7.0",
      })
    ).toBe("7.0") // 6.75 -> 7.0

    expect(
      computeCriterionBand({
        taskAchievement: "6.0",
        coherence: "6.5",
        lexical: "",
        grammar: "6.5",
      })
    ).toBeNull()
  })

  it("persists and loads quick-save preference defaulting to false", () => {
    expect(loadQuickSavePreference()).toBe(false)
    saveQuickSavePreference(true)
    expect(localStorage.getItem(GRADING_QUICK_SAVE_STORAGE_KEY)).toBe("true")
    expect(loadQuickSavePreference()).toBe(true)
    saveQuickSavePreference(false)
    expect(loadQuickSavePreference()).toBe(false)
  })

  it("saves and restores task1CriteriaComments and task2CriteriaComments in draft", () => {
    const draft: GradingDraft = {
      task1Score: "6.5",
      task1Comment: "",
      task2Score: "7.0",
      task2Comment: "",
      generalFeedback: "",
      task1CriteriaComments: {
        taskAchievement: "Good overview",
        coherence: "Clear progression",
        lexical: "",
        grammar: "Few slips",
      },
      task2CriteriaComments: {
        taskAchievement: "Relevant ideas",
        coherence: "",
        lexical: "Precise collocations",
        grammar: "",
      },
    }

    saveGradingDraft("att-cc", draft)
    expect(loadGradingDraft("att-cc")).toEqual(draft)
  })

  it("hydrates task1 and task2 criteriaComments in writingReviewToDraft", () => {
    const hydrated = writingReviewToDraft({
      task1: {
        score: 6.5,
        criteriaComments: {
          ta: "Clear trend comparison",
          cc: "Good linking",
          lr: "Varied verbs",
          gra: "Accurate passive",
        },
      },
      task2: {
        score: 7.0,
        criteriaComments: {
          tr: "Balanced stance",
          cc: "Cohesive paragraphs",
        },
      },
    })

    expect(hydrated?.task1CriteriaComments).toEqual({
      taskAchievement: "Clear trend comparison",
      coherence: "Good linking",
      lexical: "Varied verbs",
      grammar: "Accurate passive",
    })
    expect(hydrated?.task2CriteriaComments).toEqual({
      taskAchievement: "Balanced stance",
      coherence: "Cohesive paragraphs",
      lexical: "",
      grammar: "",
    })
  })

  it("getCriteriaCommentsPayload trims values, omits empty unless previously set, and maps ta/tr", () => {
    expect(getCriteriaCommentsPayload(1, undefined)).toBeUndefined()
    expect(
      getCriteriaCommentsPayload(1, {
        taskAchievement: "   ",
        coherence: "",
        lexical: "",
        grammar: "",
      })
    ).toBeUndefined()

    expect(
      getCriteriaCommentsPayload(1, {
        taskAchievement: "  Overview clear  ",
        coherence: "",
        lexical: "Good range",
        grammar: " ",
      })
    ).toEqual({
      ta: "Overview clear",
      cc: "",
      lr: "Good range",
      gra: "",
    })

    expect(
      getCriteriaCommentsPayload(2, {
        taskAchievement: "Clear position",
        coherence: "Logical",
        lexical: "Natural",
        grammar: "Complex",
      })
    ).toEqual({
      tr: "Clear position",
      cc: "Logical",
      lr: "Natural",
      gra: "Complex",
    })

    expect(
      getCriteriaCommentsPayload(
        2,
        {
          taskAchievement: "",
          coherence: "",
          lexical: "",
          grammar: "",
        },
        true
      )
    ).toEqual({
      tr: "",
      cc: "",
      lr: "",
      gra: "",
    })
  })
})
