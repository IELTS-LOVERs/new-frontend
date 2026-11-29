"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { IconBook, IconPlus, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { AssignDialog } from "@/components/shared/assign-dialog"
import {
  DeleteExamDialog,
  type DeleteExamTarget,
} from "@/components/shared/delete-exam-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamBulkActionBar } from "@/features/exams/components/exam-bulk-action-bar"
import { ExamBulkDeleteDialog } from "@/features/exams/components/exam-bulk-delete-dialog"
import { ExamListTable } from "@/features/exams/components/exam-list-table"
import { EXAM_LIST_PAGE_SIZE } from "@/features/exams/lib/exam-list-helpers"
import { useCloneExamMutation, useExamsQuery } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import type { SkillType } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { MockExamsFilterBar } from "./mock-exams-filter-bar"
import { useMockExamsBulk } from "./use-mock-exams-bulk"

export interface MockExamsPanelProps {
  onKindChange?: (kind: "mock" | "practice" | "all") => void
}

export function MockExamsPanel({ onKindChange }: MockExamsPanelProps) {
  const user = useAuthStore((state) => state.user)
  const isAdmin = user?.role === "admin"
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const [kind, setKind] = useQueryState("kind", parseAsString.withDefault("mock"))
  const [skill, setSkill] = useQueryState("skill", parseAsString.withDefault("all"))
  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""))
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
  const normalizedPage = Math.max(1, Number.isFinite(page) ? Math.trunc(page) : 1)

  React.useEffect(() => {
    onKindChange?.(normalizedKind)
  }, [normalizedKind, onKindChange])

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
  const [deleteTarget, setDeleteTarget] = React.useState<DeleteExamTarget | null>(null)

  const queryParams = React.useMemo(
    () => ({
      status: normalizedStatus !== "all" ? normalizedStatus : undefined,
      kind: normalizedKind === "all" ? undefined : normalizedKind,
      skill: normalizedSkill !== "all" ? normalizedSkill : undefined,
      search: normalizedSearch || undefined,
      page: normalizedPage,
      limit: EXAM_LIST_PAGE_SIZE,
    }),
    [normalizedStatus, normalizedKind, normalizedSkill, normalizedSearch, normalizedPage]
  )

  const hasActiveFilters =
    normalizedStatus !== "all" ||
    normalizedKind !== "mock" ||
    normalizedSkill !== "all" ||
    normalizedSearch !== ""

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

  const items = React.useMemo(() => examsQuery.data?.items ?? [], [examsQuery.data])
  const meta = examsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const scope = `${normalizedStatus}|${normalizedKind}|${normalizedSkill}|${normalizedSearch}|${normalizedPage}`
  const bulk = useMockExamsBulk(items, scope)

  const handleClone = async (id: string) => {
    try {
      await cloneMutation.mutateAsync(id)
      toast.success("Đã nhân bản đề thi")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể nhân bản đề."))
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-16">
      <MockExamsFilterBar
        status={normalizedStatus}
        kind={normalizedKind}
        skill={normalizedSkill}
        searchInput={searchInput}
        hasActiveFilters={hasActiveFilters}
        onStatusChange={(v) => {
          setStatus(v === "all" ? null : v)
          setPage(null)
        }}
        onKindChange={(v) => {
          setKind(v === "mock" ? null : v)
          setPage(null)
        }}
        onSkillChange={(v) => {
          setSkill(v === "all" ? null : v)
          setPage(null)
        }}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={(e) => {
          e.preventDefault()
          setSearch(searchInput.trim() || null)
          setPage(null)
        }}
        onClearFilters={handleClearFilters}
      />

      {examsQuery.isLoading ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : examsQuery.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Không tải được danh sách đề thi
          </p>
          <p className="text-xs text-muted-foreground">
            {formatApiError(examsQuery.error, "Đã xảy ra lỗi. Vui lòng thử lại.")}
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
        </div>
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={IconBook}
            title="Không tìm thấy đề phù hợp"
            description="Thử thay đổi từ khoá tìm kiếm, loại học liệu hoặc xoá bộ lọc đang áp dụng."
            action={
              <Button type="button" variant="outline" onClick={handleClearFilters}>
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
          selectedIds={bulk.selectedIds}
          allSelected={bulk.allSelected}
          someSelected={bulk.someSelected}
          isAdmin={isAdmin}
          onToggleAll={bulk.handleToggleAll}
          onToggleOne={bulk.handleToggleOne}
          onAssign={setAssignExamId}
          onDelete={setDeleteTarget}
          onClone={handleClone}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      )}

      <ExamBulkActionBar
        selectedCount={bulk.selectedIds.size}
        selectedPublishedCount={bulk.selectedPublished.length}
        selectedDeletableCount={bulk.selectedDeletable.length}
        isBulkBusy={bulk.isBulkBusy}
        onClearSelection={() => bulk.setSelectedIds(new Set())}
        onBulkClone={bulk.handleBulkClone}
        onBulkUnpublish={bulk.handleBulkUnpublish}
        onBulkClose={bulk.handleBulkClose}
        onOpenBulkDelete={() => bulk.setBulkDeleteDialogOpen(true)}
      />

      <ExamBulkDeleteDialog
        open={bulk.bulkDeleteDialogOpen}
        onOpenChange={bulk.setBulkDeleteDialogOpen}
        deletableCount={bulk.selectedDeletable.length}
        assignedCount={bulk.selectedAssignedCount}
        keptPublishedCount={bulk.keptPublishedCount}
        keptAttemptsCount={bulk.keptAttemptsCount}
        isBulkBusy={bulk.isBulkBusy}
        onConfirm={bulk.handleBulkDeleteConfirm}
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
