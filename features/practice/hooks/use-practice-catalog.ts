"use client"

import * as React from "react"
import { usePracticeCatalogQuery } from "@/hooks/use-practice"
import { useCollectionTreeQuery } from "@/hooks/use-collections"
import {
  buildCollectionLookup,
  buildPracticeBookFacets,
  groupPracticeItemsByBook,
  resolvePracticeBookGroup,
  sortPracticeItems,
  type PracticeBookFacet,
  type PracticeBookSection,
  type PracticeSortMode,
} from "@/features/practice/lib/practice-grouping"
import {
  DEFAULT_PRACTICE_SKILL,
  getServerPracticeSkill,
  readStoredPracticeSkill,
  subscribePracticeSkill,
  writeStoredPracticeSkill,
  type PracticeSkill,
} from "@/features/practice/lib/practice-skill"
import { getExamPartInfo } from "@/features/practice/lib/practice-card-helpers"
import { formatApiError } from "@/lib/api/error-messages"
import type { PracticeCatalogItem } from "@/lib/api/types"

export type PracticeStatusTab = "uncompleted" | "completed"
export type PracticeCatalogSortMode = PracticeSortMode | "group"

export interface UsePracticeCatalogOptions {
  initialSubPart?: number
  initialStatusTab?: PracticeStatusTab
  initialSortMode?: PracticeCatalogSortMode
}

export interface UsePracticeCatalogReturn {
  activeSkill: PracticeSkill
  speakingTabActive: boolean
  selectSkill: (skill: PracticeSkill) => void
  activateSpeakingTab: () => void
  statusTab: PracticeStatusTab
  setStatusTab: React.Dispatch<React.SetStateAction<PracticeStatusTab>>
  subPart: number
  setSubPart: React.Dispatch<React.SetStateAction<number>>
  searchInput: string
  setSearchInput: React.Dispatch<React.SetStateAction<string>>
  searchQuery: string
  submitSearch: (e: React.FormEvent) => void
  sortMode: PracticeCatalogSortMode
  setSortMode: React.Dispatch<React.SetStateAction<PracticeCatalogSortMode>>
  effectiveSortMode: PracticeCatalogSortMode
  bookGroupKey: string
  selectBookGroup: (groupKey: string) => void
  bookLabel: string
  setBookLabel: React.Dispatch<React.SetStateAction<string>>
  resetFilters: () => void
  isLoading: boolean
  catalogError: string | null
  refetch: () => void
  skillItems: PracticeCatalogItem[]
  uncompletedCount: number
  completedCount: number
  bookFacets: PracticeBookFacet[]
  selectedFacet: PracticeBookFacet | undefined
  displayItems: PracticeCatalogItem[]
  bookSections: Array<PracticeBookSection<PracticeCatalogItem>> | null
  sortedDisplayItems: PracticeCatalogItem[]
}

export function usePracticeCatalog(
  options: UsePracticeCatalogOptions = {}
): UsePracticeCatalogReturn {
  const {
    initialSubPart = 0,
    initialStatusTab = "uncompleted",
    initialSortMode = "group",
  } = options

  // Tab kỹ năng: ưu tiên lựa chọn trong phiên này, rồi tới lựa chọn đã lưu.
  // Nhờ vậy làm bài xong quay lại /student/practice vẫn ở đúng tab Listening
  // thay vì bị đẩy về Reading.
  const storedSkill = React.useSyncExternalStore(
    subscribePracticeSkill,
    readStoredPracticeSkill,
    getServerPracticeSkill
  )
  const [pickedSkill, setPickedSkill] = React.useState<PracticeSkill | null>(null)
  const activeSkill: PracticeSkill =
    pickedSkill ?? storedSkill ?? DEFAULT_PRACTICE_SKILL

  const changeSkill = React.useCallback((skill: PracticeSkill) => {
    setPickedSkill(skill)
    writeStoredPracticeSkill(skill)
  }, [])

  const [speakingTabActive, setSpeakingTabActive] = React.useState(false)
  const [subPart, setSubPart] = React.useState<number>(initialSubPart)
  const [statusTab, setStatusTab] = React.useState<PracticeStatusTab>(initialStatusTab)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [searchInput, setSearchInput] = React.useState("")
  const [sortMode, setSortMode] = React.useState<PracticeCatalogSortMode>(initialSortMode)
  const [bookGroupKey, setBookGroupKey] = React.useState<string>("all")
  const [bookLabel, setBookLabel] = React.useState<string>("all")

  const catalogQuery = usePracticeCatalogQuery({
    skill: activeSkill,
    search: searchQuery.trim() || undefined,
  })
  const { data: tree = [] } = useCollectionTreeQuery()

  const collectionLookup = React.useMemo(
    () => buildCollectionLookup(tree),
    [tree]
  )

  const rawDbItems = React.useMemo<PracticeCatalogItem[]>(
    () => catalogQuery.data?.items ?? [],
    [catalogQuery.data]
  )

  const catalogError = catalogQuery.isError
    ? formatApiError(
        catalogQuery.error,
        "Không tải được danh mục luyện tập."
      )
    : null

  const baseFilteredItems = React.useMemo(() => {
    const trimmedSearch = searchQuery.trim().toLowerCase()

    return rawDbItems.filter((item) => {
      if (!item.skills.includes(activeSkill)) return false

      if (activeSkill !== "writing") {
        if (subPart > 0) {
          const { parts } = getExamPartInfo(item, activeSkill)
          if (!parts.includes(subPart)) return false
        } else if (subPart === -1) {
          const { isMultiPart, isFull } = getExamPartInfo(item, activeSkill)
          if (!isMultiPart && !isFull) return false
        }
      }

      if (statusTab === "uncompleted") {
        if (item.progress.status === "completed") return false
      } else if (item.progress.status !== "completed") {
        return false
      }

      if (trimmedSearch) {
        const matchTitle = item.title.toLowerCase().includes(trimmedSearch)
        const matchCollection = (item.curriculum?.collectionName ?? "")
          .toLowerCase()
          .includes(trimmedSearch)
        const matchTags = (item.questionTypes ?? []).some((t) =>
          t.toLowerCase().includes(trimmedSearch)
        )
        if (!matchTitle && !matchCollection && !matchTags) return false
      }

      return true
    })
  }, [rawDbItems, activeSkill, subPart, statusTab, searchQuery])

  // Nhóm bộ đề + số lượng bài của kỹ năng đang chọn (không phụ thuộc
  // trạng thái/part đang lọc, để nhóm không biến mất khi đổi tab).
  const skillItems = React.useMemo(
    () => rawDbItems.filter((item) => item.skills.includes(activeSkill)),
    [rawDbItems, activeSkill]
  )

  const bookFacets = React.useMemo(
    () => buildPracticeBookFacets(skillItems, collectionLookup),
    [skillItems, collectionLookup]
  )

  const selectedFacet = bookFacets.find(
    (facet) => facet.group.key === bookGroupKey
  )

  const displayItems = React.useMemo(() => {
    if (bookGroupKey === "all") return baseFilteredItems

    return baseFilteredItems.filter((item) => {
      const group = resolvePracticeBookGroup(item, collectionLookup)
      if (group.key !== bookGroupKey) return false
      if (bookLabel !== "all" && group.bookLabel !== bookLabel) return false
      return true
    })
  }, [baseFilteredItems, bookGroupKey, bookLabel, collectionLookup])

  // Writing không chia nhóm bộ đề; luôn sắp xếp alphabet.
  // Khi chọn một quyển con cụ thể, mặc định sắp xếp "curriculum" (theo vị trí thật trong sách).
  const effectiveSortMode: PracticeCatalogSortMode =
    activeSkill === "writing" && sortMode === "group"
      ? "title_asc"
      : bookLabel !== "all" && sortMode === "group"
        ? "curriculum"
        : sortMode

  // Khi lọc "Tất cả nhóm" ở Reading/Listening và chế độ là "group", gom theo nhóm bộ đề.
  const bookSections = React.useMemo(() => {
    if (activeSkill === "writing" || effectiveSortMode !== "group") return null
    return groupPracticeItemsByBook(displayItems, "title_asc", collectionLookup)
  }, [displayItems, activeSkill, effectiveSortMode, collectionLookup])

  const sortedDisplayItems = React.useMemo(() => {
    const mode = effectiveSortMode === "group" ? "title_asc" : effectiveSortMode
    return sortPracticeItems(displayItems, mode)
  }, [displayItems, effectiveSortMode])

  const uncompletedCount = React.useMemo(
    () =>
      skillItems.filter((item) => item.progress.status !== "completed").length,
    [skillItems]
  )

  const completedCount = React.useMemo(
    () =>
      skillItems.filter((item) => item.progress.status === "completed").length,
    [skillItems]
  )

  const selectSkill = React.useCallback(
    (skill: PracticeSkill) => {
      setSpeakingTabActive(false)
      changeSkill(skill)
      setSubPart(0)
      setBookGroupKey("all")
      setBookLabel("all")
    },
    [changeSkill]
  )

  const activateSpeakingTab = React.useCallback(() => {
    setSpeakingTabActive(true)
  }, [])

  const selectBookGroup = React.useCallback((groupKey: string) => {
    setBookGroupKey(groupKey)
    setBookLabel("all")
  }, [])

  const submitSearch = React.useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      setSearchQuery(searchInput)
    },
    [searchInput]
  )

  const resetFilters = React.useCallback(() => {
    setSubPart(0)
    setSearchQuery("")
    setSearchInput("")
    setStatusTab("uncompleted")
    setBookGroupKey("all")
    setBookLabel("all")
  }, [])

  const refetch = React.useCallback(() => {
    void catalogQuery.refetch()
  }, [catalogQuery])

  return {
    activeSkill,
    speakingTabActive,
    selectSkill,
    activateSpeakingTab,
    statusTab,
    setStatusTab,
    subPart,
    setSubPart,
    searchInput,
    setSearchInput,
    searchQuery,
    submitSearch,
    sortMode,
    setSortMode,
    effectiveSortMode,
    bookGroupKey,
    selectBookGroup,
    bookLabel,
    setBookLabel,
    resetFilters,
    isLoading: catalogQuery.isLoading,
    catalogError,
    refetch,
    skillItems,
    uncompletedCount,
    completedCount,
    bookFacets,
    selectedFacet,
    displayItems,
    bookSections,
    sortedDisplayItems,
  }
}
