import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  BAND_OPTIONS,
  clearGradingDraft,
  computePreviewOverall,
  getGradingDraftStorageKey,
  loadGradingDraft,
  roundIeltsBand,
  saveGradingDraft,
  type GradingDraft,
} from "./grading-helpers"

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
})
