import * as React from "react"
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { CollectionTreeNode, PracticeCatalogItem } from "@/lib/api/types"
import { ApiError } from "@/lib/api/client"
import { ERROR_CODE_VI_MAP } from "@/lib/api/error-messages"
import { PRACTICE_SKILL_STORAGE_KEY } from "@/features/practice/lib/practice-skill"
import { usePracticeCatalog } from "./use-practice-catalog"

const mockUsePracticeCatalogQuery = vi.fn()
const mockUseCollectionTreeQuery = vi.fn()

vi.mock("@/hooks/use-practice", () => ({
  usePracticeCatalogQuery: (...args: unknown[]) =>
    mockUsePracticeCatalogQuery(...args),
}))

vi.mock("@/hooks/use-collections", () => ({
  useCollectionTreeQuery: (...args: unknown[]) =>
    mockUseCollectionTreeQuery(...args),
}))

const sampleTree: CollectionTreeNode[] = [
  {
    _id: "root-cam",
    name: "Cambridge",
    orderIndex: 0,
    examCount: 2,
    directExamCount: 0,
    readingCount: 2,
    listeningCount: 0,
    writingCount: 0,
    children: [
      {
        _id: "cam-18",
        name: "Cambridge 18",
        parentId: "root-cam",
        orderIndex: 0,
        examCount: 1,
        readingCount: 1,
        listeningCount: 0,
        writingCount: 0,
      },
      {
        _id: "cam-19",
        name: "Cambridge 19",
        parentId: "root-cam",
        orderIndex: 1,
        examCount: 1,
        readingCount: 1,
        listeningCount: 0,
        writingCount: 0,
      },
    ],
  },
]

const sampleItems: PracticeCatalogItem[] = [
  {
    examId: "r-1",
    title: "Test 1 Passage 1",
    durationMinutes: 20,
    questionCount: 13,
    kind: "practice",
    skills: ["reading"],
    parts: [1],
    curriculum: { collectionName: "Cambridge 18", testNumber: 1, part: 1 },
    questionTypes: ["true_false_not_given", "sentence_completion"],
    progress: { status: "not_started" },
  },
  {
    examId: "r-2",
    title: "Test 1 Passage 2",
    durationMinutes: 20,
    questionCount: 13,
    kind: "practice",
    skills: ["reading"],
    parts: [2],
    curriculum: { collectionName: "Cambridge 19", testNumber: 1, part: 2 },
    questionTypes: ["matching_headings"],
    progress: { status: "completed", attemptId: "att-r2", correctCount: 10, wrongCount: 3, blankCount: 0 },
  },
  {
    examId: "r-full",
    title: "Full Reading Test",
    durationMinutes: 60,
    questionCount: 40,
    kind: "practice",
    skills: ["reading"],
    parts: [1, 2, 3],
    curriculum: { collectionName: "Cambridge 18", testNumber: 2 },
    questionTypes: ["multiple_choice_single"],
    progress: { status: "not_started" },
  },
  {
    examId: "l-1",
    title: "Listening Part 1",
    durationMinutes: 10,
    questionCount: 10,
    kind: "practice",
    skills: ["listening"],
    parts: [1],
    curriculum: { collectionName: "Vol 2", testNumber: 1, part: 1 },
    questionTypes: ["form_completion"],
    progress: { status: "not_started" },
  },
  {
    examId: "w-1",
    title: "Writing Task 2 Environment",
    durationMinutes: 40,
    questionCount: 0,
    kind: "practice",
    skills: ["writing"],
    parts: [2],
    questionTypes: ["writing_task_2"],
    progress: { status: "not_started" },
  },
]

describe("usePracticeCatalog", () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockUsePracticeCatalogQuery.mockReset()
    mockUseCollectionTreeQuery.mockReset()

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      data: { items: sampleItems },
      refetch: vi.fn(),
    })
    mockUseCollectionTreeQuery.mockReturnValue({
      data: sampleTree,
    })
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it("reads initial skill from localStorage and falls back to reading", () => {
    const { result: defaultHook } = renderHook(() => usePracticeCatalog())
    expect(defaultHook.current.activeSkill).toBe("reading")

    window.localStorage.setItem(PRACTICE_SKILL_STORAGE_KEY, "listening")
    const { result: storedHook } = renderHook(() => usePracticeCatalog())
    expect(storedHook.current.activeSkill).toBe("listening")
  })

  it("selectSkill updates activeSkill, persists to localStorage, and resets filters", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    act(() => {
      result.current.activateSpeakingTab()
      result.current.setSubPart(2)
      result.current.selectBookGroup("root:root-cam")
      result.current.setBookLabel("Cambridge 18")
    })
    expect(result.current.speakingTabActive).toBe(true)

    act(() => {
      result.current.selectSkill("listening")
    })

    expect(result.current.speakingTabActive).toBe(false)
    expect(result.current.activeSkill).toBe("listening")
    expect(window.localStorage.getItem(PRACTICE_SKILL_STORAGE_KEY)).toBe(
      "listening"
    )
    expect(result.current.subPart).toBe(0)
    expect(result.current.bookGroupKey).toBe("all")
    expect(result.current.bookLabel).toBe("all")
  })

  it("computes counts, subPart filtering, and book facets accurately", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    expect(result.current.uncompletedCount).toBe(2)
    expect(result.current.completedCount).toBe(1)
    expect(result.current.displayItems.map((i) => i.examId)).toEqual([
      "r-1",
      "r-full",
    ])
    expect(result.current.bookFacets).toHaveLength(1)
    expect(result.current.bookFacets[0].count).toBe(3)

    // Full test filter (subPart = -1)
    act(() => {
      result.current.setSubPart(-1)
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-full"])

    // Completed status tab
    act(() => {
      result.current.setSubPart(0)
      result.current.setStatusTab("completed")
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-2"])
  })

  it("filters by bookGroupKey + bookLabel and computes effectiveSortMode", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    expect(result.current.effectiveSortMode).toBe("group")
    expect(result.current.bookSections).not.toBeNull()

    act(() => {
      result.current.selectBookGroup("root:root-cam")
      result.current.setBookLabel("Cambridge 18")
    })
    expect(result.current.effectiveSortMode).toBe("curriculum")
    expect(result.current.displayItems.map((i) => i.examId)).toEqual([
      "r-1",
      "r-full",
    ])

    // Writing defaults effectiveSortMode from group -> title_asc
    act(() => {
      result.current.selectSkill("writing")
    })
    expect(result.current.effectiveSortMode).toBe("title_asc")
    expect(result.current.bookSections).toBeNull()
  })

  it("submits search, resets filters, and surfaces query errors", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    act(() => {
      result.current.setSearchInput("Passage 1")
    })
    act(() => {
      result.current.submitSearch({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent)
    })
    expect(result.current.searchQuery).toBe("Passage 1")
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-1"])

    act(() => {
      result.current.resetFilters()
    })
    expect(result.current.searchQuery).toBe("")
    expect(result.current.searchInput).toBe("")
    expect(result.current.subPart).toBe(0)
    expect(result.current.statusTab).toBe("uncompleted")

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Network failure"),
      data: undefined,
      refetch: vi.fn(),
    })
    const { result: errHook } = renderHook(() => usePracticeCatalog())
    expect(errHook.current.catalogError).toBe(
      "Không tải được danh mục luyện tập."
    )

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new TypeError("Failed to fetch"),
      data: undefined,
      refetch: vi.fn(),
    })
    const { result: networkErrHook } = renderHook(() => usePracticeCatalog())
    expect(networkErrHook.current.catalogError).toBe(
      ERROR_CODE_VI_MAP.NETWORK_ERROR
    )

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        "Hệ thống đang bảo trì, vui lòng thử lại sau."
      ),
      data: undefined,
      refetch: vi.fn(),
    })
    const { result: viErrHook } = renderHook(() => usePracticeCatalog())
    expect(viErrHook.current.catalogError).toBe(
      "Hệ thống đang bảo trì, vui lòng thử lại sau."
    )
  })
})
