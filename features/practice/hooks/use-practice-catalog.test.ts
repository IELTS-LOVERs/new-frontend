import * as React from "react"
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { ERROR_CODE_VI_MAP } from "@/lib/api/error-messages"
import type { CollectionTreeNode, PracticeCatalogItem } from "@/lib/api/types"
import { PRACTICE_SKILL_STORAGE_KEY } from "@/features/practice/lib/practice-skill"
import { usePracticeCatalog } from "./use-practice-catalog"

const mockUsePracticeCatalogQuery = vi.fn()
const mockUsePracticeTopicsQuery = vi.fn()
const mockUseCollectionTreeQuery = vi.fn()
let mockUrlState: Record<string, string | number | null> = {}
const mockSetters: Record<string, ReturnType<typeof vi.fn>> = {}

vi.mock("nuqs", () => ({
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  parseAsString: Object.assign(
    {
      withDefault: (def: string) => ({ defaultValue: def }),
    },
    { defaultValue: null }
  ),
  useQueryState: (key: string, parser?: { defaultValue?: string | number | null }) => {
    const [tick, setTick] = React.useState(0)
    if (!mockSetters[key]) {
      mockSetters[key] = vi.fn((next: string | number | null) => {
        if (next === null) {
          delete mockUrlState[key]
        } else {
          mockUrlState[key] = next
        }
        setTick((t) => t + 1)
      })
    }
    void tick
    const value =
      key in mockUrlState ? mockUrlState[key] : (parser?.defaultValue ?? null)
    return [value, mockSetters[key]]
  },
}))

vi.mock("@/hooks/use-practice", () => ({
  usePracticeCatalogQuery: (...args: unknown[]) =>
    mockUsePracticeCatalogQuery(...args),
  usePracticeTopicsQuery: (...args: unknown[]) =>
    mockUsePracticeTopicsQuery(...args),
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
    progress: {
      status: "completed",
      attemptId: "att-r2",
      correctCount: 10,
      wrongCount: 3,
      blankCount: 0,
    },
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
    progress: { status: "in_progress", attemptId: "att-rfull" },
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
  {
    examId: "s-1",
    title: "Speaking Part 1 Hometown",
    durationMinutes: 5,
    questionCount: 4,
    kind: "practice",
    skills: ["speaking"],
    parts: [1],
    sections: [{ skill: "speaking", part: 1 }],
    progress: { status: "not_started" },
  },
  {
    examId: "s-full",
    title: "Speaking Full Mock",
    durationMinutes: 15,
    questionCount: 10,
    kind: "practice",
    skills: ["speaking"],
    parts: [1, 2, 3],
    sections: [
      { skill: "speaking", part: 1 },
      { skill: "speaking", part: 2 },
      { skill: "speaking", part: 3 },
    ],
    progress: { status: "not_started" },
  },
]

describe("usePracticeCatalog", () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockUrlState = {}
    for (const key of Object.keys(mockSetters)) {
      delete mockSetters[key]
    }
    mockUsePracticeCatalogQuery.mockReset()
    mockUsePracticeTopicsQuery.mockReset()
    mockUseCollectionTreeQuery.mockReset()

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      data: { items: sampleItems },
      refetch: vi.fn(),
    })
    mockUsePracticeTopicsQuery.mockReturnValue({
      data: { items: [{ tag: "education", count: 3 }] },
    })
    mockUseCollectionTreeQuery.mockReturnValue({
      data: sampleTree,
    })
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it("reads initial skill from URL or localStorage and falls back to reading", () => {
    const { result: defaultHook } = renderHook(() => usePracticeCatalog())
    expect(defaultHook.current.activeSkill).toBe("reading")

    window.localStorage.setItem(PRACTICE_SKILL_STORAGE_KEY, "listening")
    const { result: storedHook } = renderHook(() => usePracticeCatalog())
    expect(storedHook.current.activeSkill).toBe("listening")

    mockUrlState = { skill: "writing" }
    const { result: urlHook } = renderHook(() => usePracticeCatalog())
    expect(urlHook.current.activeSkill).toBe("writing")
  })

  it("wires skill, part, questionType, collectionName, status, and search to usePracticeCatalogQuery", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    expect(mockUsePracticeCatalogQuery).toHaveBeenCalledWith({
      skill: "reading",
    })

    act(() => {
      result.current.setSubPart(1)
      result.current.setQuestionType("true_false_not_given")
      result.current.setCollectionName("Cambridge 18")
      result.current.setStatusFilter("not_started")
    })

    expect(mockUsePracticeCatalogQuery).toHaveBeenLastCalledWith({
      skill: "reading",
      part: 1,
      questionType: "true_false_not_given",
      collectionName: "Cambridge 18",
      status: "not_started",
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-1"])
    expect(result.current.effectiveSortMode).toBe("curriculum")
    expect(result.current.activeFilterCount).toBe(4)
  })

  it("selectSkill updates activeSkill, persists to localStorage, and clears skill-specific filters", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    act(() => {
      result.current.activateSpeakingTab()
      result.current.setSubPart(2)
      result.current.setQuestionType("matching_headings")
      result.current.setCollectionName("Cambridge 19")
    })
    expect(result.current.speakingTabActive).toBe(true)

    act(() => {
      result.current.selectSkill("listening")
    })

    expect(result.current.speakingTabActive).toBe(false)
    expect(result.current.activeSkill).toBe("listening")
    expect(window.localStorage.getItem(PRACTICE_SKILL_STORAGE_KEY)).toBe("listening")
    expect(result.current.subPart).toBe(0)
    expect(result.current.questionType).toBe("")
    expect(result.current.collectionName).toBe("")
  })

  it("handles full test subPart (-1), status filters, and writing effectiveSortMode", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    act(() => {
      result.current.setSubPart(-1)
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-full"])

    act(() => {
      result.current.setSubPart(0)
      result.current.setStatusFilter("completed")
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["r-2"])

    act(() => {
      result.current.setStatusFilter("all")
      result.current.selectSkill("writing")
    })
    expect(result.current.effectiveSortMode).toBe("group")
    expect(Array.isArray(result.current.bookSections)).toBe(true)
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
    expect(result.current.subPart).toBe(0)
    expect(result.current.statusFilter).toBe("all")

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isFetching: false,
      isError: true,
      error: new Error("Network failure"),
      data: undefined,
      refetch: vi.fn(),
    })
    const { result: errHook } = renderHook(() => usePracticeCatalog())
    expect(errHook.current.catalogError).toBe("Không tải được danh mục luyện tập.")

    mockUsePracticeCatalogQuery.mockReturnValue({
      isLoading: false,
      isFetching: false,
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
      isFetching: false,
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

  it("syncs multi-select types (?types=), topic (?topic=), part=-1, and newest/popular sort modes", () => {
    mockUrlState = {
      types: "matching_headings,true_false_not_given",
      topic: "education",
      part: -1,
      sort: "popular",
    }

    const { result } = renderHook(() => usePracticeCatalog())

    expect(result.current.questionTypes).toEqual([
      "matching_headings",
      "true_false_not_given",
    ])
    expect(result.current.topic).toBe("education")
    expect(result.current.subPart).toBe(-1)
    expect(result.current.sortMode).toBe("popular")
    expect(result.current.topicOptions).toEqual([{ tag: "education", count: 3 }])

    expect(mockUsePracticeCatalogQuery).toHaveBeenLastCalledWith({
      skill: "reading",
      part: -1,
      questionTypes: ["matching_headings", "true_false_not_given"],
      topic: "education",
      sort: "popular",
    })

    act(() => {
      result.current.setQuestionTypes(["matching_headings"])
      result.current.setTopic("")
      result.current.setSortMode("newest")
    })

    expect(mockSetters.types).toHaveBeenCalledWith("matching_headings")
    expect(mockSetters.topic).toHaveBeenCalledWith(null)
    expect(mockSetters.sort).toHaveBeenCalledWith("newest")
  })

  it("filters speaking full tests when speakingTabActive and subPart === -1", () => {
    const { result } = renderHook(() => usePracticeCatalog())

    act(() => {
      result.current.activateSpeakingTab()
      result.current.setSubPart(-1)
    })

    expect(mockUsePracticeCatalogQuery).toHaveBeenLastCalledWith({
      skill: "speaking",
      part: -1,
    })
    expect(result.current.displayItems.map((i) => i.examId)).toEqual(["s-full"])
  })
})
