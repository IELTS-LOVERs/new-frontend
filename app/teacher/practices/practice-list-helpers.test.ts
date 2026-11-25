import { describe, expect, it } from "vitest"
import type { ExamListItem } from "@/lib/api/types"
import {
  KNOWN_BOOK_GROUPS,
  buildPracticeGroupOptions,
  orderPracticeCatalogItems,
  toPracticeSortMode,
} from "./practice-list-helpers"

const makePracticeItem = (
  id: string,
  title: string,
  createdAt: string,
  curriculum?: ExamListItem["curriculum"]
): ExamListItem => ({
  id,
  title,
  durationMinutes: 20,
  status: "published",
  createdAt,
  kind: "practice",
  skills: ["reading"],
  curriculum,
})

describe("toPracticeSortMode", () => {
  it("maps collection_asc to curriculum and preserves supported modes", () => {
    expect(toPracticeSortMode("collection_asc")).toBe("curriculum")
    expect(toPracticeSortMode("date_asc")).toBe("date_asc")
    expect(toPracticeSortMode("title_asc")).toBe("title_asc")
    expect(toPracticeSortMode("title_desc")).toBe("title_desc")
    expect(toPracticeSortMode("date_desc")).toBe("date_desc")
    expect(toPracticeSortMode("unknown")).toBe("date_desc")
  })
})

describe("orderPracticeCatalogItems", () => {
  it("preserves server order when sort is collection_asc and not grouped", () => {
    const serverOrdered = [
      makePracticeItem("1", "Zebra", "2026-01-01T00:00:00Z", {
        collectionName: "Actual Test",
        testNumber: 2,
      }),
      makePracticeItem("2", "Alpha", "2026-03-01T00:00:00Z", {
        collectionName: "Cambridge",
        testNumber: 1,
      }),
      makePracticeItem("3", "Middle", "2026-02-01T00:00:00Z", {
        collectionName: "Vol 1",
        testNumber: 3,
      }),
    ]

    const result = orderPracticeCatalogItems(
      serverOrdered,
      "collection_asc",
      false
    )
    expect(result.map((item) => item.id)).toEqual(["1", "2", "3"])
    expect(result).not.toBe(serverOrdered)
  })

  it("sorts by curriculum when sort is collection_asc and grouped is true", () => {
    const items = [
      makePracticeItem("1", "Test 2", "2026-01-01T00:00:00Z", {
        collectionName: "Cam 8",
        testNumber: 2,
        part: 1,
      }),
      makePracticeItem("2", "Test 1", "2026-03-01T00:00:00Z", {
        collectionName: "Cam 8",
        testNumber: 1,
        part: 1,
      }),
    ]

    const result = orderPracticeCatalogItems(items, "collection_asc", true)
    expect(result.map((item) => item.id)).toEqual(["2", "1"])
  })

  it("sorts by date_desc, date_asc, title_asc, title_desc", () => {
    const items = [
      makePracticeItem("old", "B Title", "2026-01-01T00:00:00Z"),
      makePracticeItem("new", "A Title", "2026-03-01T00:00:00Z"),
    ]

    expect(
      orderPracticeCatalogItems(items, "date_desc", false).map((i) => i.id)
    ).toEqual(["new", "old"])
    expect(
      orderPracticeCatalogItems(items, "date_asc", false).map((i) => i.id)
    ).toEqual(["old", "new"])
    expect(
      orderPracticeCatalogItems(items, "title_asc", false).map((i) => i.id)
    ).toEqual(["new", "old"])
    expect(
      orderPracticeCatalogItems(items, "title_desc", false).map((i) => i.id)
    ).toEqual(["old", "new"])
  })
})

describe("buildPracticeGroupOptions", () => {
  it("always includes KNOWN_BOOK_GROUPS and appends deduplicated custom collection names", () => {
    const items = [
      makePracticeItem("1", "Custom 1", "2026-01-01T00:00:00Z", {
        collectionName: "Actual Test",
      }),
      makePracticeItem("2", "Custom 2", "2026-01-01T00:00:00Z", {
        collectionName: "Collins Reading",
      }),
      makePracticeItem("3", "Cam 8", "2026-01-01T00:00:00Z", {
        collectionName: "Cam 8",
      }),
    ]

    const options = buildPracticeGroupOptions(items)
    for (const known of KNOWN_BOOK_GROUPS) {
      expect(options).toContain(known)
    }
    expect(options).toContain("Collins Reading")
    expect(options.filter((opt) => opt === "Actual Test")).toHaveLength(1)
  })
})
