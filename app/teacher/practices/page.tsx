"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { useQueryClient } from "@tanstack/react-query"
import { IconBook, IconFolders, IconPlus, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { DeleteExamDialog } from "@/components/shared/delete-exam-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import { TeacherAuthoringNav } from "@/features/exams/components/teacher-authoring-nav"
import { groupPracticeItemsByBook } from "@/features/practice/lib/practice-grouping"
import { useCloneExamMutation, useExamsQuery } from "@/hooks/use-exams"
import { ApiError } from "@/lib/api/client"
import {
  closeExamApi,
  publishExamApi,
  reopenExamApi,
  type ExamListSort,
} from "@/lib/api/exams"
import { queryKeys } from "@/lib/api/query-keys"
import type { ExamListItem, SkillType } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { PracticeCloseDialog } from "./_components/practice-close-dialog"
import { PracticeFilterToolbar } from "./_components/practice-filter-toolbar"
import { PracticeTable } from "./_components/practice-table"
import {
  PRACTICE_PAGE_SIZE,
  buildPracticeGroupOptions,
  orderPracticeCatalogItems,
  toPracticeSortMode,
} from "./practice-list-helpers"

export default function TeacherPracticesPage() {
  const queryClient = useQueryClient()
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
  const normalizedPage = Math.max(
    1,
    Number.isFinite(page) ? Math.trunc(page) : 1
  )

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
  const [deleteTarget, setDeleteTarget] = React.useState<ExamListItem | null>(
    null
  )
  const [closeTarget, setCloseTarget] = React.useState<ExamListItem | null>(
    null
  )
  const [isClosing, setIsClosing] = React.useState(false)
  const [curriculumTarget, setCurriculumTarget] =
    React.useState<ExamListItem | null>(null)

  const queryParams = React.useMemo(
    () => ({
      status: normalizedStatus !== "all" ? normalizedStatus : undefined,
      kind: "practice" as const,
      skill: normalizedSkill !== "all" ? normalizedSkill : undefined,
      collectionName:
        normalizedGroup !== "all" ? normalizedGroup : undefined,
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
  const cloneMutation = useCloneExamMutation()

  const items = React.useMemo(
    () => examsQuery.data?.items ?? [],
    [examsQuery.data]
  )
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

  const groupOptions = React.useMemo(
    () => buildPracticeGroupOptions(items),
    [items]
  )

  const invalidatePracticeLifecycleCaches = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
  }

  const handleSkillChange = (value: string) => {
    setSkill(value === "reading" ? null : value)
    setGroup(null)
    setPage(null)
  }

  const handleGroupChange = (value: string) => {
    setGroup(value === "all" ? null : value)
    setPage(null)
  }

  const handleSortChange = (value: string) => {
    setSort(value === "date_desc" ? null : value)
    setPage(null)
  }

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setSearch(searchInput.trim() || null)
    setPage(null)
  }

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

  const handlePublish = async (item: ExamListItem) => {
    try {
      await publishExamApi(item.id)
      toast.success("Xuất bản bài luyện tập thành công!", {
        description: "Học sinh hiện có thể tự luyện tập bài này trên hệ thống.",
      })
      invalidatePracticeLifecycleCaches()
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error("Không thể xuất bản", { description: err.message })
      } else {
        toast.error("Không thể xuất bản bài luyện tập.")
      }
    }
  }

  const handleReopen = async (item: ExamListItem) => {
    try {
      const result = await reopenExamApi(item.id)
      toast.success("Đã mở lại bài luyện tập")
      if (result.clearedCloseAt) {
        toast.info(
          "Thời gian đóng đã qua nên đã được xoá. Bài hiện đang mở."
        )
      }
      invalidatePracticeLifecycleCaches()
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Không thể mở lại bài luyện tập."
      )
    }
  }

  const handleClose = async () => {
    if (!closeTarget) return
    setIsClosing(true)
    try {
      await closeExamApi(closeTarget.id)
      toast.success("Đã đóng bài luyện tập")
      setCloseTarget(null)
      invalidatePracticeLifecycleCaches()
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Không thể đóng bài luyện tập."
      )
    } finally {
      setIsClosing(false)
    }
  }

  const handleClone = async (item: ExamListItem) => {
    try {
      await cloneMutation.mutateAsync(item.id)
      toast.success("Đã nhân bản bài luyện tập")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Nhân bản thất bại.")
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài luyện tập" },
        ]}
        title="Quản lý bài luyện tập (Practice)"
        description="Tạo và quản lý bài luyện tập IELTS tự do (không giao qua đợt giao bài). Dùng Quản lý cây bộ đề để tổ chức sách và chuyên đề."
        actions={
          <>
            <Button variant="outline" size="sm" asChild className="text-xs font-medium">
              <Link href="/teacher/collections">
                <IconFolders data-icon="inline-start" aria-hidden />
                <span>Quản lý cây bộ đề</span>
              </Link>
            </Button>
            <Button asChild size="sm" className="text-xs font-semibold">
              <Link href="/teacher/exams/new?kind=practice">
                <IconPlus data-icon="inline-start" aria-hidden />
                <span>Tạo bài luyện tập mới</span>
              </Link>
            </Button>
          </>
        }
      />

      <TeacherAuthoringNav activeSection="practices" />

      <PracticeFilterToolbar
        skill={normalizedSkill}
        onSkillChange={handleSkillChange}
        status={normalizedStatus}
        onStatusChange={(val) => {
          setStatus(val === "all" ? null : val)
          setPage(null)
        }}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={handleSearchSubmit}
        group={normalizedGroup}
        groupOptions={groupOptions}
        onGroupChange={handleGroupChange}
        sort={normalizedSort}
        onSortChange={handleSortChange}
        grouped={grouped}
        onToggleGrouped={() => setGrouped((value) => !value)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {examsQuery.isLoading ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col gap-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      ) : examsQuery.isError ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              Không tải được danh sách bài luyện tập
            </p>
            <p className="text-xs text-muted-foreground">
              {examsQuery.error instanceof ApiError
                ? examsQuery.error.message
                : "Đã xảy ra lỗi khi kết nối server."}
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
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={IconBook}
            title="Không tìm thấy bài luyện tập phù hợp"
            description="Thử thay đổi từ khoá tìm kiếm, kỹ năng hoặc xoá bộ lọc đang áp dụng."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
              >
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
          onClone={handleClone}
          onEditCurriculum={setCurriculumTarget}
          onPublish={handlePublish}
          onRequestClose={setCloseTarget}
          onReopen={handleReopen}
          onRequestDelete={setDeleteTarget}
        />
      )}

      <DeleteExamDialog
        exam={deleteTarget}
        open={!!deleteTarget}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
        entityLabel="bài luyện tập"
      />

      <PracticeCloseDialog
        target={closeTarget}
        onClose={() => setCloseTarget(null)}
        isPending={isClosing}
        onConfirm={handleClose}
      />

      <ExamCurriculumDialog
        open={!!curriculumTarget}
        onOpenChange={(open) => !open && setCurriculumTarget(null)}
        examId={curriculumTarget?.id ?? ""}
        examTitle={curriculumTarget?.title}
        curriculum={curriculumTarget?.curriculum}
        onSuccess={() => setCurriculumTarget(null)}
      />
    </div>
  )
}
