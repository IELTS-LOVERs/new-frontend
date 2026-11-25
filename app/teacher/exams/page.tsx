"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { useQueryClient } from "@tanstack/react-query"
import { IconBook, IconPlus, IconRefresh, IconSearch } from "@tabler/icons-react"
import { toast } from "sonner"
import { AssignDialog } from "@/components/shared/assign-dialog"
import {
  DeleteExamDialog,
  type DeleteExamTarget,
} from "@/components/shared/delete-exam-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExamBulkActionBar } from "@/features/exams/components/exam-bulk-action-bar"
import { ExamBulkDeleteDialog } from "@/features/exams/components/exam-bulk-delete-dialog"
import { ExamListTable } from "@/features/exams/components/exam-list-table"
import { TeacherAuthoringNav } from "@/features/exams/components/teacher-authoring-nav"
import {
  EXAM_LIST_PAGE_SIZE,
  STATUS_TABS,
  partitionSelectedExams,
  summarizeBulkDeleteResults,
  summarizeBulkSettledResult,
} from "@/features/exams/lib/exam-list-helpers"
import { useCloneExamMutation, useExamsQuery } from "@/hooks/use-exams"
import { ApiError } from "@/lib/api/client"
import {
  cloneExamApi,
  closeExamApi,
  deleteExamApi,
  unpublishExamApi,
} from "@/lib/api/exams"
import { queryKeys } from "@/lib/api/query-keys"
import type { SkillType } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

export default function TeacherExamsPage() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const isAdmin = user?.role === "admin"
  const [status, setStatus] = useQueryState(
    "status",
    parseAsString.withDefault("all")
  )
  const [kind, setKind] = useQueryState(
    "kind",
    parseAsString.withDefault("mock")
  )
  const [skill, setSkill] = useQueryState(
    "skill",
    parseAsString.withDefault("all")
  )
  const [search, setSearch] = useQueryState(
    "search",
    parseAsString.withDefault("")
  )
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const normalizedStatus: "all" | "draft" | "published" | "closed" =
    status === "draft" || status === "published" || status === "closed"
      ? status
      : "all"
  const normalizedKind: "mock" | "practice" | "all" =
    kind === "mock" || kind === "practice" || kind === "all" ? kind : "mock"
  const normalizedSkill: "all" | SkillType =
    skill === "listening" || skill === "reading" || skill === "writing"
      ? skill
      : "all"
  const normalizedSearch = search.trim().slice(0, 200)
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

  const [assignExamId, setAssignExamId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<DeleteExamTarget | null>(null)

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = React.useState(false)
  const [isBulkBusy, setIsBulkBusy] = React.useState(false)

  // Clear selections when filters or page change — adjusted during render instead
  // of via an effect to avoid a cascading re-render.
  const scope = `${normalizedStatus}|${normalizedKind}|${normalizedSkill}|${normalizedSearch}|${normalizedPage}`
  const [selectionScope, setSelectionScope] = React.useState(scope)
  if (selectionScope !== scope) {
    setSelectionScope(scope)
    setSelectedIds(new Set())
  }

  const queryParams = React.useMemo(
    () => ({
      status: normalizedStatus !== "all" ? normalizedStatus : undefined,
      kind: normalizedKind === "all" ? undefined : normalizedKind,
      skill: normalizedSkill !== "all" ? normalizedSkill : undefined,
      search: normalizedSearch || undefined,
      page: normalizedPage,
      limit: EXAM_LIST_PAGE_SIZE,
    }),
    [
      normalizedStatus,
      normalizedKind,
      normalizedSkill,
      normalizedSearch,
      normalizedPage,
    ]
  )

  const hasActiveFilters =
    normalizedStatus !== "all" ||
    normalizedKind !== "mock" ||
    normalizedSkill !== "all" ||
    normalizedSearch !== ""

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setSearch(searchInput.trim() || null)
    setPage(null)
  }

  const handleClearFilters = () => {
    setStatus(null)
    setKind(null)
    setSkill(null)
    setSearch(null)
    setSearchInput("")
    setPage(null)
  }

  const examsQuery = useExamsQuery(queryParams)
  const cloneMutation = useCloneExamMutation()

  const items = React.useMemo(
    () => examsQuery.data?.items ?? [],
    [examsQuery.data]
  )
  const meta = examsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.has(item.id))
  const someSelected =
    items.some((item) => selectedIds.has(item.id)) && !allSelected

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(items.map((item) => item.id)))
    }
  }

  const handleToggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const {
    selectedItems,
    selectedDeletable,
    selectedPublished,
    selectedAssignedCount,
    keptPublishedCount,
    keptAttemptsCount,
  } = React.useMemo(
    () => partitionSelectedExams(items, selectedIds),
    [items, selectedIds]
  )

  const invalidateBulkCaches = (includeAssignments = false) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
    if (includeAssignments) {
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all })
    }
  }

  const handleClone = async (id: string) => {
    try {
      await cloneMutation.mutateAsync(id)
      toast.success("Đã nhân bản đề thi")
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Không thể nhân bản đề."
      )
    }
  }

  const handleBulkDeleteConfirm = async () => {
    if (selectedDeletable.length === 0) {
      toast.error(
        "Không có đề nháp hoặc đã đóng nào có thể xoá. Đề đã xuất bản hoặc đã có bài làm cần xử lý riêng."
      )
      setBulkDeleteDialogOpen(false)
      return
    }

    setIsBulkBusy(true)

    try {
      const results = await Promise.allSettled(
        selectedDeletable.map((d) => deleteExamApi(d.id))
      )
      const summary = summarizeBulkDeleteResults(
        selectedDeletable,
        results,
        keptPublishedCount,
        keptAttemptsCount
      )

      if (summary.successCount > 0) {
        invalidateBulkCaches(true)
        setSelectedIds((prev) => {
          const next = new Set(prev)
          summary.deletedIds.forEach((id) => next.delete(id))
          return next
        })
      }

      if (summary.toastKind === "info") {
        toast.info(summary.title, { description: summary.description })
      } else if (summary.toastKind === "success") {
        toast.success(summary.title)
      } else {
        toast.error(summary.title)
      }
    } finally {
      setIsBulkBusy(false)
      setBulkDeleteDialogOpen(false)
    }
  }

  const handleBulkClone = async () => {
    if (selectedItems.length === 0) return
    setIsBulkBusy(true)

    try {
      const results = await Promise.allSettled(
        selectedItems.map((ex) => cloneExamApi(ex.id))
      )
      const summary = summarizeBulkSettledResult(results, "nhân bản")

      if (summary.successCount > 0) {
        invalidateBulkCaches()
        setSelectedIds(new Set())
        toast.success(summary.title, { description: summary.description })
      } else {
        toast.error(summary.title)
      }
    } finally {
      setIsBulkBusy(false)
    }
  }

  const handleBulkClose = async () => {
    if (selectedPublished.length === 0) {
      toast.info("Không có đề đã xuất bản nào trong danh sách chọn.")
      return
    }
    setIsBulkBusy(true)

    try {
      const results = await Promise.allSettled(
        selectedPublished.map((ex) => closeExamApi(ex.id))
      )
      const summary = summarizeBulkSettledResult(results, "đóng")

      if (summary.successCount > 0) {
        invalidateBulkCaches()
        setSelectedIds(new Set())
        toast.success(summary.title, { description: summary.description })
      } else {
        toast.error(summary.title)
      }
    } finally {
      setIsBulkBusy(false)
    }
  }

  const handleBulkUnpublish = async () => {
    if (selectedPublished.length === 0) {
      toast.info("Không có đề đã xuất bản nào trong danh sách chọn.")
      return
    }
    setIsBulkBusy(true)

    try {
      const results = await Promise.allSettled(
        selectedPublished.map((ex) => unpublishExamApi(ex.id))
      )
      const successCount = results.filter(
        (r) => r.status === "fulfilled"
      ).length
      const failCount = results.length - successCount

      if (successCount > 0) {
        invalidateBulkCaches()
        setSelectedIds(new Set())
        toast.success(
          `Đã huỷ xuất bản ${successCount} đề thi, chuyển về nháp.`,
          {
            description:
              failCount > 0
                ? `${failCount} đề đã có học sinh làm bài không thể huỷ xuất bản.`
                : undefined,
          }
        )
      } else {
        toast.error("Không thể huỷ xuất bản các đề đã có học sinh nộp bài.")
      }
    } finally {
      setIsBulkBusy(false)
    }
  }

  const isLoading = examsQuery.isLoading
  const isError = examsQuery.isError

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-20">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Đề thi" },
        ]}
        title="Quản lý Đề thi"
        description="Soạn thảo đề thi mới, xuất bản và phân phối bài thi cho học sinh"
        actions={
          <Button
            variant="default"
            size="sm"
            asChild
            className="font-semibold"
          >
            <Link
              href={
                normalizedKind === "practice"
                  ? "/teacher/exams/new?kind=practice"
                  : "/teacher/exams/new"
              }
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>
                {normalizedKind === "practice"
                  ? "Tạo bài luyện tập"
                  : "Tạo đề thi mới"}
              </span>
            </Link>
          </Button>
        }
      />

      <TeacherAuthoringNav activeSection="exams" />

      <div className="flex flex-col gap-3">
        <Tabs
          value={normalizedStatus}
          onValueChange={(v) => {
            setStatus(v === "all" ? null : v)
            setPage(null)
          }}
        >
          <TabsList className="bg-muted/50 p-1">
            {STATUS_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="text-xs">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-none sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <IconSearch
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên đề hoặc bộ đề..."
              aria-label="Tìm kiếm đề thi"
              maxLength={200}
              className="h-9 pl-9 text-xs"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={normalizedKind}
              onValueChange={(v) => {
                setKind(v === "mock" ? null : v)
                setPage(null)
              }}
            >
              <SelectTrigger
                size="sm"
                className="w-44 text-xs"
                aria-label="Loại học liệu"
              >
                <SelectValue placeholder="Loại học liệu" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="mock" className="text-xs">
                    Đề thi (Mock)
                  </SelectItem>
                  <SelectItem value="practice" className="text-xs">
                    Bài luyện tập (Practice)
                  </SelectItem>
                  <SelectItem value="all" className="text-xs">
                    Tất cả loại
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={normalizedSkill}
              onValueChange={(v) => {
                setSkill(v === "all" ? null : v)
                setPage(null)
              }}
            >
              <SelectTrigger
                size="sm"
                className="w-40 text-xs"
                aria-label="Kỹ năng"
              >
                <SelectValue placeholder="Tất cả kỹ năng" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all" className="text-xs">
                    Tất cả kỹ năng
                  </SelectItem>
                  <SelectItem value="listening" className="text-xs">
                    Listening
                  </SelectItem>
                  <SelectItem value="reading" className="text-xs">
                    Reading
                  </SelectItem>
                  <SelectItem value="writing" className="text-xs">
                    Writing
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
              >
                Xoá bộ lọc
              </Button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col gap-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm font-medium text-foreground">
              Không tải được danh sách đề thi
            </p>
            <p className="text-xs text-muted-foreground">
              {examsQuery.error instanceof ApiError
                ? examsQuery.error.message
                : "Đã xảy ra lỗi. Vui lòng thử lại."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs font-medium"
                onClick={() => examsQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs font-medium"
                  onClick={handleClearFilters}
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
            title="Không tìm thấy đề phù hợp"
            description="Thử thay đổi từ khoá tìm kiếm, loại học liệu hoặc xoá bộ lọc đang áp dụng."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
              >
                Xoá bộ lọc
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={IconBook}
            title="Chưa có đề thi nào"
            description="Tạo đề thi đầu tiên để bắt đầu soạn và giao bài cho học sinh."
            action={
              <Button asChild>
                <Link href="/teacher/exams/new">
                  <IconPlus data-icon="inline-start" aria-hidden /> Tạo đề thi
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <ExamListTable
          items={items}
          meta={meta}
          page={normalizedPage}
          totalPages={totalPages}
          selectedIds={selectedIds}
          allSelected={allSelected}
          someSelected={someSelected}
          isAdmin={isAdmin}
          onToggleAll={handleToggleAll}
          onToggleOne={handleToggleOne}
          onAssign={setAssignExamId}
          onDelete={setDeleteTarget}
          onClone={handleClone}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      )}

      <ExamBulkActionBar
        selectedCount={selectedIds.size}
        selectedPublishedCount={selectedPublished.length}
        selectedDeletableCount={selectedDeletable.length}
        isBulkBusy={isBulkBusy}
        onClearSelection={() => setSelectedIds(new Set())}
        onBulkClone={handleBulkClone}
        onBulkUnpublish={handleBulkUnpublish}
        onBulkClose={handleBulkClose}
        onOpenBulkDelete={() => setBulkDeleteDialogOpen(true)}
      />

      <ExamBulkDeleteDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
        deletableCount={selectedDeletable.length}
        assignedCount={selectedAssignedCount}
        keptPublishedCount={keptPublishedCount}
        keptAttemptsCount={keptAttemptsCount}
        isBulkBusy={isBulkBusy}
        onConfirm={handleBulkDeleteConfirm}
      />

      <DeleteExamDialog
        exam={deleteTarget}
        open={!!deleteTarget}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
      />

      <AssignDialog
        open={!!assignExamId}
        onOpenChange={(v) => !v && setAssignExamId(null)}
        initialExamId={assignExamId ?? undefined}
      />
    </div>
  )
}
