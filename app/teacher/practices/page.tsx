"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { useQueryClient } from "@tanstack/react-query"
import { IconBook, IconPlus, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { DeleteExamDialog } from "@/components/shared/delete-exam-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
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
      status:
        status !== "all"
          ? (status as "draft" | "published" | "closed")
          : undefined,
      kind: "practice" as const,
      skill: skill !== "all" ? (skill as SkillType) : undefined,
      collectionName: group !== "all" ? group : undefined,
      search: search.trim() || undefined,
      sort: sort as ExamListSort,
      page,
      limit: PRACTICE_PAGE_SIZE,
    }),
    [status, skill, group, search, sort, page]
  )

  const examsQuery = useExamsQuery(queryParams, true)
  const cloneMutation = useCloneExamMutation()

  const items = React.useMemo(
    () => examsQuery.data?.items ?? [],
    [examsQuery.data]
  )
  const meta = examsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const practiceSortMode = toPracticeSortMode(sort)

  const sortedItems = React.useMemo(
    () => orderPracticeCatalogItems(items, sort, grouped),
    [items, sort, grouped]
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

  const clearFilters = () => {
    setSkill(null)
    setGroup(null)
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
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài luyện tập" },
        ]}
        title="Quản lý bài luyện tập (Practice)"
        description="Tạo và quản lý các bài luyện tập IELTS theo từng kỹ năng và nhóm bộ đề."
        actions={
          <Button asChild size="sm" className="gap-1.5 text-xs font-semibold">
            <Link href="/teacher/exams/new?kind=practice">
              <IconPlus size={15} />
              <span>Tạo bài luyện tập mới</span>
            </Link>
          </Button>
        }
      />

      <PracticeFilterToolbar
        skill={skill}
        onSkillChange={handleSkillChange}
        status={status}
        onStatusChange={(val) => {
          setStatus(val === "all" ? null : val)
          setPage(null)
        }}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={handleSearchSubmit}
        group={group}
        groupOptions={groupOptions}
        onGroupChange={handleGroupChange}
        sort={sort}
        onSortChange={handleSortChange}
        grouped={grouped}
        onToggleGrouped={() => setGrouped((value) => !value)}
        hasActiveFilters={Boolean(search || group !== "all" || skill !== "reading")}
        onClearFilters={clearFilters}
      />

      {examsQuery.isLoading ? (
        <Card className="border-border">
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      ) : examsQuery.isError ? (
        <Card className="border-border">
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-foreground">
              Không tải được danh sách bài luyện tập
            </p>
            <p className="text-xs text-muted-foreground">
              {examsQuery.error instanceof ApiError
                ? examsQuery.error.message
                : "Đã xảy ra lỗi khi kết nối server."}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => examsQuery.refetch()}
              className="gap-1.5 text-xs font-medium"
            >
              <IconRefresh size={14} />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={IconBook}
          title="Chưa có bài luyện tập nào"
          description="Bắt đầu tạo bài luyện tập Listening, Reading hoặc Writing theo lộ trình để học sinh tự do ôn luyện."
          action={
            <Button size="sm" asChild>
              <Link href="/teacher/exams/new?kind=practice">
                <IconPlus size={15} />
                <span>Tạo bài luyện tập ngay</span>
              </Link>
            </Button>
          }
        />
      ) : (
        <PracticeTable
          grouped={grouped}
          sortedItems={sortedItems}
          groupedSections={groupedSections}
          isAdmin={isAdmin}
          page={page}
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
        curriculum={curriculumTarget?.curriculum}
        onSuccess={() => setCurriculumTarget(null)}
      />
    </div>
  )
}
