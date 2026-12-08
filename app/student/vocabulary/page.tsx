"use client"

import * as React from "react"
import Link from "next/link"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { Bookshelf } from "kubai-icons-react"
import {
  IconCards,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
  IconRotate,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { AddWordDialog } from "@/features/vocabulary/components/add-word-dialog"
import { VocabularyMetricStrip } from "@/features/vocabulary/components/vocabulary-metric-strip"
import { VocabularyMobileList } from "@/features/vocabulary/components/vocabulary-mobile-list"
import { VocabularyTable } from "@/features/vocabulary/components/vocabulary-table"
import {
  useDeleteVocabularyMutation,
  useUpdateVocabularyMutation,
  useVocabularyListQuery,
  useVocabularyStatsQuery,
  useVocabularyTagsQuery,
} from "@/features/vocabulary/hooks/use-vocabulary"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  VocabSortMode,
  VocabStatusFilter,
  VocabularyItemDto,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

const STATUS_TABS: Array<{ value: "" | VocabStatusFilter; label: string }> = [
  { value: "", label: "Tất cả" },
  { value: "due", label: "Cần ôn" },
  { value: "new", label: "Mới" },
  { value: "learning", label: "Đang học" },
  { value: "mastered", label: "Đã thuộc" },
  { value: "archived", label: "Lưu trữ" },
]

function VocabularyPageSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
      <Skeleton className="h-10 w-full rounded-md" />
      <Skeleton className="h-72 w-full rounded-lg" />
    </div>
  )
}

export default function StudentVocabularyPage() {
  return (
    <React.Suspense fallback={<VocabularyPageSkeleton />}>
      <StudentVocabularyInner />
    </React.Suspense>
  )
}

function StudentVocabularyInner() {
  const [statusParam, setStatusParam] = useQueryState(
    "status",
    parseAsString.withDefault("")
  )
  const [tagParam, setTagParam] = useQueryState(
    "tag",
    parseAsString.withDefault("")
  )
  const [searchParam, setSearchParam] = useQueryState(
    "search",
    parseAsString.withDefault("")
  )
  const [sortParam, setSortParam] = useQueryState(
    "sort",
    parseAsString.withDefault("created_desc")
  )
  const [pageParam, setPageParam] = useQueryState(
    "page",
    parseAsInteger.withDefault(1)
  )

  const [searchInput, setSearchInput] = React.useState(searchParam)

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== searchParam) {
        void setSearchParam(searchInput.trim() || null)
        void setPageParam(1)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput, searchParam, setPageParam, setSearchParam])

  const statusFilter = (
    ["new", "learning", "mastered", "archived", "due"].includes(statusParam)
      ? statusParam
      : undefined
  ) as VocabStatusFilter | undefined

  const sortMode = (
    ["created_desc", "next_review", "alpha"].includes(sortParam)
      ? sortParam
      : "created_desc"
  ) as VocabSortMode

  const statsQuery = useVocabularyStatsQuery()
  const tagsQuery = useVocabularyTagsQuery()
  const listQuery = useVocabularyListQuery({
    status: statusFilter,
    tag: tagParam || undefined,
    search: searchParam || undefined,
    sort: sortMode,
    page: pageParam,
    limit: 20,
  })

  const updateMutation = useUpdateVocabularyMutation()
  const deleteMutation = useDeleteVocabularyMutation()

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] =
    React.useState<VocabularyItemDto | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<VocabularyItemDto | null>(null)

  const stats = statsQuery.data
  const dueToday = stats?.dueToday ?? 0
  const items = listQuery.data?.items ?? []
  const pagination = listQuery.data?.pagination
  const hasFilters = Boolean(statusParam || tagParam || searchParam)

  const handleToggleArchive = async (item: VocabularyItemDto) => {
    const nextArchived = item.status !== "archived"
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        payload: { archived: nextArchived },
      })
      toast.success(
        nextArchived
          ? `Đã lưu trữ "${item.word}"`
          : `Đã khôi phục "${item.word}"`
      )
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật trạng thái từ vựng."))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)
    try {
      await deleteMutation.mutateAsync(target.id)
      toast.success(`Đã xóa "${target.word}" khỏi Sổ từ vựng`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xóa từ vựng."))
    }
  }

  const resetFilters = () => {
    setSearchInput("")
    void setStatusParam(null)
    void setTagParam(null)
    void setSearchParam(null)
    void setPageParam(1)
  }

  const headerActions = (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setEditingItem(null)
          setDialogOpen(true)
        }}
      >
        <IconPlus size={15} aria-hidden />
        <span>Thêm từ mới</span>
      </Button>
      <Button size="sm" asChild>
        <Link href="/student/vocabulary/review">
          <IconCards size={15} aria-hidden />
          <span>
            {dueToday > 0 ? `Ôn tập ngay (${dueToday})` : "Ôn tập Flashcard"}
          </span>
        </Link>
      </Button>
    </>
  )

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <WorkspaceHeader title="Sổ từ vựng" actions={headerActions} />

      <VocabularyMetricStrip
        stats={stats}
        isLoading={statsQuery.isLoading}
        isError={statsQuery.isError}
        error={statsQuery.error}
        onRetry={() => void statsQuery.refetch()}
      />

      {/* Flat Filter Bar */}
      <div className="flex flex-col gap-3 border-b border-border pb-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="Lọc theo trạng thái từ vựng"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusParam === tab.value
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    void setStatusParam(tab.value || null)
                    void setPageParam(1)
                  }}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-item-hover hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="h-9 min-w-[200px] flex-1 bg-surface sm:w-56 sm:flex-initial">
              <InputGroupAddon align="inline-start">
                <IconSearch aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm từ hoặc nghĩa..."
                aria-label="Tìm từ vựng"
                maxLength={60}
                className="text-xs"
              />
              {searchInput && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => {
                      setSearchInput("")
                      void setSearchParam(null)
                      void setPageParam(1)
                    }}
                  >
                    <IconX aria-hidden />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>

            <Select
              value={tagParam || "all"}
              onValueChange={(val) => {
                void setTagParam(val === "all" ? null : val)
                void setPageParam(1)
              }}
            >
              <SelectTrigger size="sm" className="w-36 bg-surface text-xs">
                <SelectValue placeholder="Tất cả nhãn" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all" className="text-xs">
                    Tất cả nhãn
                  </SelectItem>
                  {(tagsQuery.data?.items ?? []).map((t) => (
                    <SelectItem
                      key={t.tag}
                      value={t.tag}
                      className="text-xs"
                    >
                      {t.tag} ({t.count})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={sortMode}
              onValueChange={(val) => {
                void setSortParam(val)
                void setPageParam(1)
              }}
            >
              <SelectTrigger size="sm" className="w-36 bg-surface text-xs">
                <SelectValue placeholder="Sắp xếp" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="created_desc" className="text-xs">
                    Mới thêm
                  </SelectItem>
                  <SelectItem value="next_review" className="text-xs">
                    Sắp tới hạn
                  </SelectItem>
                  <SelectItem value="alpha" className="text-xs">
                    Từ A → Z
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 px-2 text-xs text-primary"
              >
                <IconRotate size={14} aria-hidden />
                <span>Xóa lọc</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {listQuery.isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : listQuery.isError ? (
        <QueryError
          error={listQuery.error}
          fallbackMessage="Không tải được danh sách từ vựng."
          onRetry={() => void listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Bookshelf size={24} variant="soft" color="#1749B8" aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="font-heading text-base font-semibold text-foreground">
              {hasFilters
                ? "Không tìm thấy từ vựng phù hợp"
                : "Sổ từ vựng còn trống — lưu từ mới ngay trong bài luyện"}
            </EmptyTitle>
            <EmptyDescription>
              {hasFilters
                ? "Thử xóa bớt bộ lọc trạng thái, nhãn hoặc từ khóa tìm kiếm."
                : "Bạn có thể lưu từ ngay trong Bước 1, bảng từ vựng sau khi nộp bài hoặc tra nghĩa inline khi làm bài Reading."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                >
                  Xóa bộ lọc
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => {
                      setEditingItem(null)
                      setDialogOpen(true)
                    }}
                  >
                    <IconPlus size={15} aria-hidden />
                    <span>Thêm từ đầu tiên</span>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/student/practice">Vào Kho Tự luyện</Link>
                  </Button>
                </>
              )}
            </div>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <VocabularyTable
            items={items}
            onEdit={(item) => {
              setEditingItem(item)
              setDialogOpen(true)
            }}
            onToggleArchive={(item) => void handleToggleArchive(item)}
            onDelete={(item) => setDeleteTarget(item)}
          />

          <VocabularyMobileList
            items={items}
            onEdit={(item) => {
              setEditingItem(item)
              setDialogOpen(true)
            }}
            onToggleArchive={(item) => void handleToggleArchive(item)}
            onDelete={(item) => setDeleteTarget(item)}
          />

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Trang {pagination.page}/{pagination.totalPages} ·{" "}
                {pagination.total.toLocaleString("vi-VN")} từ
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    void setPageParam(Math.max(1, pagination.page - 1))
                  }
                >
                  <IconChevronLeft size={14} aria-hidden />
                  <span>Trước</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    void setPageParam(
                      Math.min(pagination.totalPages, pagination.page + 1)
                    )
                  }
                >
                  <span>Sau</span>
                  <IconChevronRight size={14} aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <AddWordDialog
        open={dialogOpen}
        editingItem={editingItem}
        onOpenChange={setDialogOpen}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa từ khỏi Sổ từ vựng?</AlertDialogTitle>
            <AlertDialogDescription>
              Từ &ldquo;{deleteTarget?.word}&rdquo; và lịch sử ôn tập SM-2 của
              từ này sẽ bị xóa vĩnh viễn.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
            >
              Xóa từ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
