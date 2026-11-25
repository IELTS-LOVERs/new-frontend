import { describe, expect, it } from "vitest"
import {
  formatGroupQuestionRange,
  isTemplateCompletionGroupType,
  toRoman,
} from "./group-config-types"
import {
  appendLabelItem,
  appendLetteredPoolItem,
  appendParagraphLabel,
  appendRomanPoolItem,
  removeLabelItem,
  removeLetteredPoolItem,
  removeLetteredPoolItemById,
  removeParagraphLabel,
  removeRomanPoolItem,
  updateLabelText,
  updatePoolItemText,
} from "./pool-helpers"

describe("group-config-types & pool-helpers", () => {
  it("toRoman converts 1..15 accurately", () => {
    const expected = [
      "i",
      "ii",
      "iii",
      "iv",
      "v",
      "vi",
      "vii",
      "viii",
      "ix",
      "x",
      "xi",
      "xii",
      "xiii",
      "xiv",
      "xv",
    ]
    expected.forEach((roman, idx) => {
      expect(toRoman(idx + 1)).toBe(roman)
    })
  })

  it("identifies template completion group types and formats question range", () => {
    expect(isTemplateCompletionGroupType("summary_completion")).toBe(true)
    expect(isTemplateCompletionGroupType("summary_completion_options")).toBe(
      true
    )
    expect(isTemplateCompletionGroupType("table_completion")).toBe(true)
    expect(isTemplateCompletionGroupType("multiple_choice_single")).toBe(false)

    const numbering = new Map([
      ["q1", 10],
      ["q2", 11],
      ["q3", 12],
    ])
    expect(
      formatGroupQuestionRange(
        [
          { id: "q1", questionNumber: 1 },
          { id: "q3", questionNumber: 3 },
        ],
        numbering
      )
    ).toBe("Câu 10–12")
    expect(
      formatGroupQuestionRange([{ id: "q1", questionNumber: 1 }], numbering)
    ).toBe("Câu 10")
    expect(formatGroupQuestionRange([], numbering)).toBe("Chưa có câu hỏi")
  })

  it("appendRomanPoolItem and removeRomanPoolItem re-index with Roman numerals", () => {
    let pool = appendRomanPoolItem([])
    pool = appendRomanPoolItem(pool)
    pool = appendRomanPoolItem(pool)
    expect(pool.map((h) => h.id)).toEqual(["i", "ii", "iii"])

    pool = updatePoolItemText(pool, 0, "First heading")
    pool = updatePoolItemText(pool, 2, "Third heading")
    const afterRemove = removeRomanPoolItem(pool, 1)
    expect(afterRemove).toEqual([
      { id: "i", text: "First heading" },
      { id: "ii", text: "Third heading" },
    ])
  })

  it("appendLetteredPoolItem and removeLetteredPoolItem re-index A, B, C", () => {
    let pool = appendLetteredPoolItem([])
    pool = appendLetteredPoolItem(pool)
    pool = appendLetteredPoolItem(pool)
    pool = updatePoolItemText(pool, 0, "Alpha")
    pool = updatePoolItemText(pool, 2, "Gamma")
    expect(pool.map((item) => item.id)).toEqual(["A", "B", "C"])

    const afterRemove = removeLetteredPoolItem(pool, 1)
    expect(afterRemove).toEqual([
      { id: "A", text: "Alpha" },
      { id: "B", text: "Gamma" },
    ])
  })

  it("removeLetteredPoolItemById enforces minCount guard and re-letters", () => {
    const two = [
      { id: "A", text: "One" },
      { id: "B", text: "Two" },
    ]
    const blocked = removeLetteredPoolItemById(two, "A", 2)
    expect(blocked.removed).toBe(false)
    expect(blocked.items).toEqual(two)

    const three = [...two, { id: "C", text: "Three" }]
    const removed = removeLetteredPoolItemById(three, "B", 2)
    expect(removed.removed).toBe(true)
    expect(removed.items).toEqual([
      { id: "A", text: "One" },
      { id: "B", text: "Three" },
    ])
  })

  it("appendLabelItem, updateLabelText, and removeLabelItem manage map labels", () => {
    let labels = appendLabelItem([])
    labels = appendLabelItem(labels)
    labels = appendLabelItem(labels)
    labels = updateLabelText(labels, 0, "Library")
    labels = updateLabelText(labels, 2, "Cafeteria")

    const afterRemove = removeLabelItem(labels, 1)
    expect(afterRemove).toEqual([
      { id: "A", label: "Library" },
      { id: "B", label: "Cafeteria" },
    ])
  })

  it("appendParagraphLabel and removeParagraphLabel update paragraph labels immutably", () => {
    const initial = ["A", "B"]
    const added = appendParagraphLabel(initial)
    expect(added).toEqual(["A", "B", "C"])
    expect(initial).toEqual(["A", "B"])

    const removed = removeParagraphLabel(added, 1)
    expect(removed).toEqual(["A", "C"])
  })
})
