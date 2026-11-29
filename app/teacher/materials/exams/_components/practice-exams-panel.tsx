"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { IconBook, IconPlus, IconRefresh } from "@tabler/icons-react"
import { DeleteExamDialog } from "@/components/shared/delete-exam-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import { groupPracticeItemsByBook } from "@/features/practice/lib/practice-grouping"
import { useExamsQuery } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import type { ExamListSort } from "@/lib/api/exams"
import type { SkillType } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { PracticeCloseDialog } from "@/app/teacher/practices/_components/practice-close-dialog"
import { PracticeFilterToolbar } from "@/app/teacher/practices/_components/practice-filter-toolbar"
import { PracticeTable } from "@/app/teacher/practices/_components/practice-table"
import {
  PRACTICE_PAGE_SIZE,
  buildPracticeGroupOptions,
  orderPracticeCatalogItems,
  toPracticeSortMode,
} from "@/app/teacher/practices/practice-list-helpers"
import { usePracticeExamsActions } from "./use-practice-exams-actions"

export function PracticeExamsPanel() {
  const user = useAuthStore((state) => state.user)
  const isAdmin = user?.role === "admin"

  const [skill, setSkill] = useQueryState(
    "skill",
    parseAsString.withDefault("reading").withOptions({ shallow: true })
  )
  const [status, setStatus] = useQueryState(
    "status",
    parseAsString.withDefault("all").withOptions({ shallow: true })
  )
  const [group, setGroup] = useQueryState(
    "group",
    parseAsString.withDefault("all").withOptions({ shallow: true })
  )
  const [search, setSearch] = useQueryState(
    "search",
    parseAsString.withDefault("").withOptions({ shallow: true })
  )
  const [sort, setSort] = useQueryState(
    "sort",
    parseAsString.withDefault("date_desc").withOptions({ shallow: true })
  )
  const [page, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1).withOptions({ shallow: true })
  )

  const normalizedSkill: "all" | SkillType =
    skill === "reading" ||
    skill === "listening" ||
    skill === "writing" ||
    skill === "all"
      ? skill
      : "reading"
  const normalizedStatus: "all" | "draft" | "published" | "closed" =
    status === "draft" || status === "published" || status === "closed"
      ? status
      : "all"
  const normalizedGroup = group.trim().slice(0, 120) || "all"
  const normalizedSearch = search.trim().slice(0, 200)
  const normalizedSort: ExamListSort =
    sort === "date_desc" ||
    sort === "date_asc" ||
    sort === "title_asc" ||
    sort === "title_desc" ||
    sort === "collection_asc"
      ? sort
      : "date_desc"
  const normalizedPage = Math.max(1, Number.isFinite(page) ? Math.trunc(page) : 1)

  const [searchInput, setSearchInput] = React.useState(search)
  const [prevSearch, setPrevSearch] = React.useState(search)
  if (prevSearch !== search) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      if (trimmed !== search) {
        setSearch(trimmed || null)
        setPage(null)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput, search, setSearch, setPage])

  const [grouped, setGrouped] = React.useState(false)
  const actions = usePracticeExamsActions()

  const queryParams = React.useMemo(
    () => ({
      status: normalizedStatus !== "all" ? normalizedStatus : undefined,
      kind: "practice" as const,
      skill: normalizedSkill !== "all" ? normalizedSkill : undefined,
      collectionName: normalizedGroup !== "all" ? normalizedGroup : undefined,
      search: normalizedSearch || undefined,
      sort: normalizedSort,
      page: normalizedPage,
      limit: PRACTICE_PAGE_SIZE,
    }),
    [
      normalizedStatus,
      normalizedSkill,
      normalizedGroup,
      normalizedSearch,
      normalizedSort,
      normalizedPage,
    ]
  )

  const examsQuery = useExamsQuery(queryParams, true)
  const items = React.useMemo(() => examsQuery.data?.items ?? [], [examsQuery.data])
  const meta = examsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const practiceSortMode = toPracticeSortMode(normalizedSort)

  const sortedItems = React.useMemo(
    () => orderPracticeCatalogItems(items, normalizedSort, grouped),
    [items, normalizedSort, grouped]
  )
  const groupedSections = React.useMemo(
    () => groupPracticeItemsByBook(sortedItems, practiceSortMode),
    [sortedItems, practiceSortMode]
  )
  const groupOptions = React.useMemo(() => buildPracticeGroupOptions(items), [items])

  const hasActiveFilters = Boolean(
    normalizedSearch ||
      normalizedGroup !== "all" ||
      normalizedSkill !== "reading" ||
      normalizedStatus !== "all" ||
      normalizedSort !== "date_desc"
  )

  const clearFilters = () => {
    setSkill(null)
    setStatus(null)
    setGroup(null)
    setSort(null)
    setSearch(null)
    setSearchInput("")
    setPage(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <PracticeFilterToolbar
        skill={normalizedSkill}
        onSkillChange={(value) => {
          setSkill(value === "reading" ? null : value)
          setGroup(null)
          setPage(null)
        }}
        status={normalizedStatus}
        onStatusChange={(val) => {
          setStatus(val === "all" ? null : val)
          setPage(null)
        }}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={(event) => {
          event.preventDefault()
          setSearch(searchInput.trim() || null)
          setPage(null)
        }}
        group={normalizedGroup}
        groupOptions={groupOptions}
        onGroupChange={(val) => {
          setGroup(val === "all" ? null : val)
          setPage(null)
        }}
        sort={normalizedSort}
        onSortChange={(val) => {
          setSort(val === "date_desc" ? null : val)
          setPage(null)
        }}
        grouped={grouped}
        onToggleGrouped={() => setGrouped((v) => !v)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {examsQuery.isLoading ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : examsQuery.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            Không tải được danh sách bài luyện tập
          </p>
          <p className="text-xs text-muted-foreground">
            {formatApiError(examsQuery.error, "Đã xảy ra lỗi khi kết nối server.")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => examsQuery.refetch()}
              className="text-xs font-medium"
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Thử lại</span>
            </Button>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs font-medium"
              >
                Xoá bộ lọc
              </Button>
            )}
          </div>
        </div>
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={IconBook}
            title="Không tìm thấy bài luyện tập phù hợp"
            description="Thử thay đổi từ khoá tìm kiếm, kỹ năng hoặc xoá bộ lọc đang áp dụng."
            action={
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Xoá bộ lọc
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={IconBook}
            title="Chưa có bài luyện tập nào"
            description="Bắt đầu tạo bài luyện tập Listening, Reading hoặc Writing theo lộ trình để học sinh tự do ôn luyện."
            action={
              <Button size="sm" asChild>
                <Link href="/teacher/exams/new?kind=practice">
                  <IconPlus data-icon="inline-start" aria-hidden />
                  <span>Tạo bài luyện tập ngay</span>
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <PracticeTable
          grouped={grouped}
          sortedItems={sortedItems}
          groupedSections={groupedSections}
          isAdmin={isAdmin}
          page={normalizedPage}
          totalPages={totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          onClone={actions.handleClone}
          onEditCurriculum={actions.setCurriculumTarget}
          onPublish={actions.handlePublish}
          onRequestClose={actions.setCloseTarget}
          onReopen={actions.handleReopen}
          onRequestDelete={actions.setDeleteTarget}
        />
      )}

      <DeleteExamDialog
        exam={actions.deleteTarget}
        open={!!actions.deleteTarget}
        onOpenChange={(next) => !next && actions.setDeleteTarget(null)}
        entityLabel="bài luyện tập"
      />

      <PracticeCloseDialog
        target={actions.closeTarget}
        onClose={() => actions.setCloseTarget(null)}
        isPending={actions.isClosing}
        onConfirm={actions.handleClose}
      />

      <ExamCurriculumDialog
        open={!!actions.curriculumTarget}
        onOpenChange={(open) => !open && actions.setCurriculumTarget(null)}
        examId={actions.curriculumTarget?.id ?? ""}
        examTitle={actions.curriculumTarget?.title}
        curriculum={actions.curriculumTarget?.curriculum}
        onSuccess={() => actions.setCurriculumTarget(null)}
      />
    </div>
  )
}
