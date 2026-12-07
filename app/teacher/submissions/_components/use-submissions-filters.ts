"use client"

import * as React from "react"
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs"
import type { SubmissionsTabValue } from "./submissions-filter-bar"

export const SUBMISSIONS_TABS = [
  "all",
  "pending_writing",
  "pending_speaking",
  "graded",
  "suspicious",
  "pending",
  "recent",
] as const
export type RawSubmissionsTabValue = (typeof SUBMISSIONS_TABS)[number]

function normalizeTab(tab: RawSubmissionsTabValue): SubmissionsTabValue {
  if (tab === "recent") return "all"
  if (tab === "pending") return "pending_writing"
  return tab
}

export function useSubmissionsFilters() {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringLiteral(SUBMISSIONS_TABS).withDefault("all")
  )
  const effectiveTab = normalizeTab(tab)

  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""))
  const [classId, setClassId] = useQueryState("classId", parseAsString.withDefault("all"))
  const [examKind, setExamKind] = useQueryState("examKind", parseAsString.withDefault("all"))
  const [skill, setSkill] = useQueryState("skill", parseAsString.withDefault("all"))
  const [examId, setExamId] = useQueryState("examId", parseAsString.withDefault(""))
  const [studentId, setStudentId] = useQueryState("studentId", parseAsString.withDefault(""))
  const [suspiciousOnly, setSuspiciousOnly] = useQueryState(
    "suspicious",
    parseAsString.withDefault("")
  )
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const safePage = Math.max(1, page)
  const [searchInput, setSearchInput] = React.useState(search)
  const [prevSearch, setPrevSearch] = React.useState(search)

  if (prevSearch !== search) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  React.useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim()
      const normalizedSearch = search.trim()
      if (trimmed !== search) {
        void setSearch(trimmed || null)
        if (trimmed !== normalizedSearch) {
          void setPage(null)
        }
      }
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput, search, setSearch, setPage])

  const hasFilters = Boolean(
    search ||
      searchInput.trim() ||
      classId !== "all" ||
      examKind !== "all" ||
      skill !== "all" ||
      examId ||
      studentId ||
      suspiciousOnly === "true"
  )

  const handleResetFilters = () => {
    setSearchInput("")
    void setSearch(null)
    void setClassId(null)
    void setExamKind(null)
    void setSkill(null)
    void setExamId(null)
    void setStudentId(null)
    void setSuspiciousOnly(null)
    void setPage(null)
  }

  const updateFilter = React.useCallback(
    (setter: (val: string | null) => Promise<URLSearchParams>, value: string | null) => {
      void setter(value)
      void setPage(null)
    },
    [setPage]
  )

  return {
    effectiveTab,
    setTab,
    search,
    searchInput,
    setSearchInput,
    classId,
    setClassId: (v: string) => updateFilter(setClassId, v === "all" ? null : v),
    examKind,
    setExamKind: (v: string) => updateFilter(setExamKind, v === "all" ? null : v),
    skill,
    setSkill: (v: string) => updateFilter(setSkill, v === "all" ? null : v),
    examId,
    clearExamId: () => updateFilter(setExamId, null),
    studentId,
    clearStudentId: () => updateFilter(setStudentId, null),
    suspiciousOnly,
    setSuspiciousOnly: (checked: boolean) => updateFilter(setSuspiciousOnly, checked ? "true" : null),
    safePage,
    setPage,
    hasFilters,
    handleResetFilters,
  }
}
