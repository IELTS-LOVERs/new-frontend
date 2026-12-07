"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { useCollectionTreeQuery } from "@/hooks/use-collections"
import {
  usePracticeCatalogQuery,
  usePracticeTopicsQuery,
} from "@/hooks/use-practice"
import { getExamPartInfo } from "@/features/practice/lib/practice-card-helpers"
import {
  buildCollectionLookup,
  groupPracticeItemsByBook,
  sortPracticeItems,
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
import { formatApiError } from "@/lib/api/error-messages"
import {
  QUESTION_GROUP_TYPE_LABEL,
  WRITING_TASK_1_TYPES,
  WRITING_TASK_2_TYPES,
  WRITING_TASK_TYPE_LABEL,
} from "@/lib/format"
import type {
  CollectionTreeNode,
  PracticeCatalogItem,
  PracticeProgressStatus,
  PracticeTopicItem,
  QuestionGroupType,
  WritingTaskType,
} from "@/lib/api/types"

export type PracticeStatusFilter = "all" | PracticeProgressStatus
export type PracticeCatalogSortMode = PracticeSortMode | "group"

export interface PracticeCollectionOption {
  value: string
  label: string
}

export interface PracticeQuestionTypeOption {
  value: QuestionGroupType | WritingTaskType
  label: string
}

const SKILL_QUESTION_TYPES: Record<PracticeSkill, QuestionGroupType[]> = {
  reading: [
    "true_false_not_given",
    "yes_no_not_given",
    "matching_headings",
    "matching_information",
    "matching_features",
    "matching_sentence_endings",
    "multiple_choice_single",
    "multiple_choice_multiple",
    "summary_completion",
    "summary_completion_options",
    "sentence_completion",
    "note_completion",
    "table_completion",
    "flow_chart_completion",
    "diagram_labelling",
    "short_answer",
  ],
  listening: [
    "form_completion",
    "note_completion",
    "table_completion",
    "sentence_completion",
    "summary_completion",
    "flow_chart_completion",
    "multiple_choice_single",
    "multiple_choice_multiple",
    "map_labelling",
    "diagram_labelling",
    "matching_features",
    "short_answer",
  ],
  writing: ["writing_task_1", "writing_task_2"],
  speaking: ["speaking_part_1", "speaking_part_2", "speaking_part_3"],
}

function isPracticeSkillValue(value: string | null | undefined): value is PracticeSkill {
  return (
    value === "reading" ||
    value === "listening" ||
    value === "writing" ||
    value === "speaking"
  )
}

function isStatusFilterValue(value: string | null | undefined): value is PracticeStatusFilter {
  return (
    value === "all" ||
    value === "not_started" ||
    value === "in_progress" ||
    value === "completed"
  )
}

function isSortModeValue(value: string | null | undefined): value is PracticeCatalogSortMode {
  return (
    value === "group" ||
    value === "curriculum" ||
    value === "date_desc" ||
    value === "date_asc" ||
    value === "title_asc" ||
    value === "title_desc" ||
    value === "newest" ||
    value === "popular"
  )
}

function parseTypesCsv(raw: string | null | undefined): string[] {
  if (!raw) return []
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    )
  )
}

export interface UsePracticeCatalogOptions {
  initialSubPart?: number
  initialStatusFilter?: PracticeStatusFilter
  initialSortMode?: PracticeCatalogSortMode
}

export interface UsePracticeCatalogReturn {
  activeSkill: PracticeSkill
  speakingTabActive: boolean
  selectSkill: (skill: PracticeSkill) => void
  activateSpeakingTab: () => void
  subPart: number
  setSubPart: (part: number) => void
  questionType: string
  setQuestionType: (type: string) => void
  questionTypes: string[]
  setQuestionTypes: (types: string[]) => void
  topic: string
  setTopic: (topic: string) => void
  topicOptions: PracticeTopicItem[]
  collectionName: string
  setCollectionName: (collection: string) => void
  statusFilter: PracticeStatusFilter
  setStatusFilter: (status: PracticeStatusFilter) => void
  searchInput: string
  setSearchInput: (value: string) => void
  searchQuery: string
  submitSearch: (e?: React.FormEvent) => void
  clearSearch: () => void
  sortMode: PracticeCatalogSortMode
  setSortMode: (mode: PracticeCatalogSortMode) => void
  effectiveSortMode: PracticeCatalogSortMode
  activeFilterCount: number
  resetFilters: () => void
  isLoading: boolean
  isFetching: boolean
  catalogError: string | null
  refetch: () => void
  collectionOptions: PracticeCollectionOption[]
  collectionTree: CollectionTreeNode[]
  questionTypeOptions: PracticeQuestionTypeOption[]
  displayItems: PracticeCatalogItem[]
  bookSections: Array<PracticeBookSection<PracticeCatalogItem>> | null
  sortedDisplayItems: PracticeCatalogItem[]
}

export function usePracticeCatalog(
  options: UsePracticeCatalogOptions = {}
): UsePracticeCatalogReturn {
  const {
    initialSubPart = 0,
    initialStatusFilter = "all",
    initialSortMode = "group",
  } = options

  const storedSkill = React.useSyncExternalStore(
    subscribePracticeSkill,
    readStoredPracticeSkill,
    getServerPracticeSkill
  )

  const [urlSkill, setUrlSkill] = useQueryState("skill", parseAsString)
  const [urlPart, setUrlPart] = useQueryState(
    "part",
    parseAsInteger.withDefault(initialSubPart)
  )
  const [urlTypes, setUrlTypes] = useQueryState(
    "types",
    parseAsString.withDefault("")
  )
  const [urlQuestionType, setUrlQuestionType] = useQueryState(
    "questionType",
    parseAsString.withDefault("")
  )
  const [urlTopic, setUrlTopic] = useQueryState(
    "topic",
    parseAsString.withDefault("")
  )
  const [urlCollection, setUrlCollection] = useQueryState(
    "collection",
    parseAsString.withDefault("")
  )
  const [urlStatus, setUrlStatus] = useQueryState(
    "status",
    parseAsString.withDefault(initialStatusFilter)
  )
  const [urlSearch, setUrlSearch] = useQueryState(
    "q",
    parseAsString.withDefault("")
  )
  const [urlSort, setUrlSort] = useQueryState(
    "sort",
    parseAsString.withDefault(initialSortMode)
  )

  const [searchDraft, setSearchDraft] = React.useState<string | null>(null)
  const searchDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current)
      }
    }
  }, [])

  const speakingTabActive = urlSkill === "speaking"
  const activeSkill: PracticeSkill = isPracticeSkillValue(urlSkill)
    ? urlSkill
    : (storedSkill ?? DEFAULT_PRACTICE_SKILL)
  const effectiveQuerySkill = speakingTabActive ? "speaking" : activeSkill

  const subPart = urlPart ?? initialSubPart
  const parsedMultiTypes = React.useMemo(() => parseTypesCsv(urlTypes), [urlTypes])
  const legacyQuestionType = (urlQuestionType ?? "").trim()
  const questionTypes = React.useMemo(
    () =>
      parsedMultiTypes.length > 0
        ? parsedMultiTypes
        : legacyQuestionType
          ? [legacyQuestionType]
          : [],
    [parsedMultiTypes, legacyQuestionType]
  )
  const questionType = questionTypes[0] ?? ""
  const topic = (urlTopic ?? "").trim()
  const collectionName = urlCollection ?? ""
  const statusFilter: PracticeStatusFilter = isStatusFilterValue(urlStatus)
    ? urlStatus
    : "all"
  const searchQuery = urlSearch ?? ""
  const searchInput = searchDraft ?? searchQuery
  const sortMode: PracticeCatalogSortMode = isSortModeValue(urlSort)
    ? urlSort
    : initialSortMode

  const catalogQuery = usePracticeCatalogQuery({
    skill: effectiveQuerySkill,
    ...(subPart === -1 || subPart > 0 ? { part: subPart } : {}),
    ...(parsedMultiTypes.length > 0
      ? { questionTypes: parsedMultiTypes }
      : legacyQuestionType
        ? { questionType: legacyQuestionType as QuestionGroupType }
        : {}),
    ...(topic ? { topic } : {}),
    ...(sortMode === "newest" || sortMode === "popular" ? { sort: sortMode } : {}),
    ...(collectionName ? { collectionName } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
  })

  const topicsQuery = usePracticeTopicsQuery(effectiveQuerySkill)
  const topicOptions = React.useMemo<PracticeTopicItem[]>(
    () => topicsQuery.data?.items ?? [],
    [topicsQuery.data]
  )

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

  const collectionOptions = React.useMemo<PracticeCollectionOption[]>(() => {
    const seen = new Set<string>()
    const opts: PracticeCollectionOption[] = []

    const pushOpt = (name: string | null | undefined) => {
      const trimmed = name?.trim()
      if (!trimmed) return
      const key = trimmed.toLowerCase()
      if (seen.has(key)) return
      seen.add(key)
      opts.push({ value: trimmed, label: trimmed })
    }

    for (const root of tree) {
      const rootMatchesSkill =
        !root.skills ||
        root.skills.length === 0 ||
        root.skills.includes(activeSkill)
      if (root.children && root.children.length > 0) {
        for (const child of root.children) {
          const childMatches =
            !child.skills || child.skills.length === 0
              ? rootMatchesSkill
              : child.skills.includes(activeSkill)
          if (childMatches) pushOpt(child.name)
        }
      } else if (rootMatchesSkill) {
        pushOpt(root.name)
      }
    }

    for (const item of rawDbItems) {
      pushOpt(item.curriculum?.collectionName)
    }

    return opts
  }, [tree, rawDbItems, activeSkill])

  const questionTypeOptions = React.useMemo<PracticeQuestionTypeOption[]>(() => {
    if (activeSkill === "writing") {
      const list: PracticeQuestionTypeOption[] = []
      if (subPart !== 2) {
        list.push({ value: "writing_task_1", label: "Task 1 (Tổng quát)" })
        for (const t of WRITING_TASK_1_TYPES) {
          list.push({ value: t.value, label: `Task 1 · ${t.label}` })
        }
      }
      if (subPart !== 1) {
        list.push({ value: "writing_task_2", label: "Task 2 (Tổng quát)" })
        for (const t of WRITING_TASK_2_TYPES) {
          list.push({ value: t.value, label: `Task 2 · ${t.label}` })
        }
      }
      return list
    }

    const baseTypes = SKILL_QUESTION_TYPES[activeSkill]
    const seen = new Set<string>(baseTypes)
    const result: PracticeQuestionTypeOption[] = baseTypes.map((type) => ({
      value: type,
      label: QUESTION_GROUP_TYPE_LABEL[type],
    }))

    for (const item of rawDbItems) {
      for (const rawType of item.questionTypes ?? []) {
        if (!seen.has(rawType)) {
          if (rawType in WRITING_TASK_TYPE_LABEL) {
            seen.add(rawType)
            const typed = rawType as WritingTaskType
            result.push({ value: typed, label: WRITING_TASK_TYPE_LABEL[typed] })
          } else if (rawType in QUESTION_GROUP_TYPE_LABEL) {
            seen.add(rawType)
            const typed = rawType as QuestionGroupType
            result.push({
              value: typed,
              label: QUESTION_GROUP_TYPE_LABEL[typed],
            })
          }
        }
      }
    }

    return result
  }, [activeSkill, subPart, rawDbItems])

  const displayItems = React.useMemo(() => {
    const trimmedSearch = searchQuery.trim().toLowerCase()
    const trimmedCollection = collectionName.trim().toLowerCase()
    const trimmedTopic = topic.trim().toLowerCase()

    return rawDbItems.filter((item) => {
      if (!item.skills.includes(effectiveQuerySkill)) return false

      if (subPart > 0) {
        const { parts } = getExamPartInfo(item, effectiveQuerySkill)
        if (!parts.includes(subPart)) return false
      } else if (subPart === -1 && effectiveQuerySkill !== "writing") {
        const { isMultiPart, isFull } = getExamPartInfo(item, effectiveQuerySkill)
        if (!isMultiPart && !isFull) return false
      }

      if (questionTypes.length > 0) {
        const itemTypes = item.questionTypes ?? []
        if (!questionTypes.some((t) => itemTypes.includes(t))) return false
      }

      if (trimmedTopic) {
        const tags = (item.topicTags ?? []).map((t) => t.toLowerCase())
        if (!tags.includes(trimmedTopic)) return false
      }

      if (trimmedCollection) {
        const itemCollection = (item.curriculum?.collectionName ?? "").toLowerCase()
        if (!itemCollection.includes(trimmedCollection)) return false
      }

      if (statusFilter !== "all" && item.progress.status !== statusFilter) {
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
        const matchTopics = (item.topicTags ?? []).some((t) =>
          t.toLowerCase().includes(trimmedSearch)
        )
        if (!matchTitle && !matchCollection && !matchTags && !matchTopics) {
          return false
        }
      }

      return true
    })
  }, [
    rawDbItems,
    effectiveQuerySkill,
    subPart,
    questionTypes,
    topic,
    collectionName,
    statusFilter,
    searchQuery,
  ])

  const effectiveSortMode: PracticeCatalogSortMode =
    collectionName && sortMode === "group" ? "curriculum" : sortMode

  const bookSections = React.useMemo(() => {
    if (effectiveSortMode !== "group") return null
    return groupPracticeItemsByBook(displayItems, "title_asc", collectionLookup)
  }, [displayItems, effectiveSortMode, collectionLookup])

  const sortedDisplayItems = React.useMemo(() => {
    const mode = effectiveSortMode === "group" ? "title_asc" : effectiveSortMode
    return sortPracticeItems(displayItems, mode)
  }, [displayItems, effectiveSortMode])

  const activeFilterCount =
    (subPart !== 0 ? 1 : 0) +
    (questionTypes.length > 0 ? 1 : 0) +
    (topic ? 1 : 0) +
    (collectionName ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0)

  const selectSkill = React.useCallback(
    (skill: PracticeSkill) => {
      writeStoredPracticeSkill(skill)
      void setUrlSkill(skill)
      void setUrlPart(null)
      void setUrlTypes(null)
      void setUrlQuestionType(null)
      void setUrlTopic(null)
      void setUrlCollection(null)
    },
    [setUrlSkill, setUrlPart, setUrlTypes, setUrlQuestionType, setUrlTopic, setUrlCollection]
  )

  const activateSpeakingTab = React.useCallback(() => {
    writeStoredPracticeSkill("speaking")
    void setUrlSkill("speaking")
    void setUrlPart(null)
    void setUrlTypes(null)
    void setUrlQuestionType(null)
    void setUrlTopic(null)
    void setUrlCollection(null)
  }, [setUrlSkill, setUrlPart, setUrlTypes, setUrlQuestionType, setUrlTopic, setUrlCollection])

  const setSubPart = React.useCallback(
    (part: number) => {
      void setUrlPart(part === 0 ? null : part)
    },
    [setUrlPart]
  )

  const setQuestionType = React.useCallback(
    (type: string) => {
      void setUrlTypes(null)
      void setUrlQuestionType(type && type !== "all" ? type : null)
    },
    [setUrlTypes, setUrlQuestionType]
  )

  const setQuestionTypes = React.useCallback(
    (types: string[]) => {
      const cleaned = Array.from(
        new Set(types.map((t) => t.trim()).filter(Boolean))
      )
      void setUrlQuestionType(null)
      void setUrlTypes(cleaned.length > 0 ? cleaned.join(",") : null)
    },
    [setUrlTypes, setUrlQuestionType]
  )

  const setTopic = React.useCallback(
    (nextTopic: string) => {
      const cleaned = nextTopic.trim()
      void setUrlTopic(cleaned ? cleaned : null)
    },
    [setUrlTopic]
  )

  const setCollectionName = React.useCallback(
    (collection: string) => {
      void setUrlCollection(collection && collection !== "all" ? collection : null)
    },
    [setUrlCollection]
  )

  const setStatusFilter = React.useCallback(
    (status: PracticeStatusFilter) => {
      void setUrlStatus(status === "all" ? null : status)
    },
    [setUrlStatus]
  )

  const setSearchInput = React.useCallback(
    (value: string) => {
      setSearchDraft(value)
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current)
      }
      searchDebounceRef.current = setTimeout(() => {
        void setUrlSearch(value.trim() ? value : null)
        setSearchDraft(null)
      }, 250)
    },
    [setUrlSearch]
  )

  const submitSearch = React.useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault()
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current)
      }
      const next = (searchDraft ?? searchQuery).trim()
      void setUrlSearch(next || null)
      setSearchDraft(null)
    },
    [searchDraft, searchQuery, setUrlSearch]
  )

  const clearSearch = React.useCallback(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current)
    }
    setSearchDraft(null)
    void setUrlSearch(null)
  }, [setUrlSearch])

  const setSortMode = React.useCallback(
    (mode: PracticeCatalogSortMode) => {
      void setUrlSort(mode === "group" ? null : mode)
    },
    [setUrlSort]
  )

  const resetFilters = React.useCallback(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current)
    }
    setSearchDraft(null)
    void setUrlPart(null)
    void setUrlTypes(null)
    void setUrlQuestionType(null)
    void setUrlTopic(null)
    void setUrlCollection(null)
    void setUrlStatus(null)
    void setUrlSearch(null)
  }, [
    setUrlPart,
    setUrlTypes,
    setUrlQuestionType,
    setUrlTopic,
    setUrlCollection,
    setUrlStatus,
    setUrlSearch,
  ])

  const refetch = React.useCallback(() => {
    void catalogQuery.refetch()
  }, [catalogQuery])

  return {
    activeSkill,
    speakingTabActive,
    selectSkill,
    activateSpeakingTab,
    subPart,
    setSubPart,
    questionType,
    setQuestionType,
    questionTypes,
    setQuestionTypes,
    topic,
    setTopic,
    topicOptions,
    collectionName,
    setCollectionName,
    statusFilter,
    setStatusFilter,
    searchInput,
    setSearchInput,
    searchQuery,
    submitSearch,
    clearSearch,
    sortMode,
    setSortMode,
    effectiveSortMode,
    activeFilterCount,
    resetFilters,
    isLoading: catalogQuery.isLoading,
    isFetching: catalogQuery.isFetching,
    catalogError,
    refetch,
    collectionOptions,
    collectionTree: tree,
    questionTypeOptions,
    displayItems,
    bookSections,
    sortedDisplayItems,
  }
}
