"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  partitionSelectedExams,
  summarizeBulkDeleteResults,
  summarizeBulkSettledResult,
} from "@/features/exams/lib/exam-list-helpers"
import {
  cloneExamApi,
  closeExamApi,
  deleteExamApi,
  unpublishExamApi,
} from "@/lib/api/exams"
import { queryKeys } from "@/lib/api/query-keys"
import type { ExamListItem } from "@/lib/api/types"

export function useMockExamsBulk(items: ExamListItem[], scope: string) {
  const queryClient = useQueryClient()
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = React.useState(false)
  const [isBulkBusy, setIsBulkBusy] = React.useState(false)

  const [selectionScope, setSelectionScope] = React.useState(scope)
  if (selectionScope !== scope) {
    setSelectionScope(scope)
    setSelectedIds(new Set())
  }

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
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const partitioned = React.useMemo(
    () => partitionSelectedExams(items, selectedIds),
    [items, selectedIds]
  )

  const invalidateBulkCaches = (includeAssignments = false) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
    queryClient.invalidateQueries({
      queryKey: queryKeys.dashboard.materialsSummary(),
    })
    if (includeAssignments) {
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all })
    }
  }

  const handleBulkDeleteConfirm = async () => {
    if (partitioned.selectedDeletable.length === 0) {
      toast.error(
        "Không có đề nháp hoặc đã đóng nào có thể xoá. Đề đã xuất bản hoặc đã có bài làm cần xử lý riêng."
      )
      setBulkDeleteDialogOpen(false)
      return
    }
    setIsBulkBusy(true)
    try {
      const results = await Promise.allSettled(
        partitioned.selectedDeletable.map((d) => deleteExamApi(d.id))
      )
      const summary = summarizeBulkDeleteResults(
        partitioned.selectedDeletable,
        results,
        partitioned.keptPublishedCount,
        partitioned.keptAttemptsCount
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
    if (partitioned.selectedItems.length === 0) return
    setIsBulkBusy(true)
    try {
      const results = await Promise.allSettled(
        partitioned.selectedItems.map((ex) => cloneExamApi(ex.id))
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
    if (partitioned.selectedPublished.length === 0) {
      toast.info("Không có đề đã xuất bản nào trong danh sách chọn.")
      return
    }
    setIsBulkBusy(true)
    try {
      const results = await Promise.allSettled(
        partitioned.selectedPublished.map((ex) => closeExamApi(ex.id))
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
    if (partitioned.selectedPublished.length === 0) {
      toast.info("Không có đề đã xuất bản nào trong danh sách chọn.")
      return
    }
    setIsBulkBusy(true)
    try {
      const results = await Promise.allSettled(
        partitioned.selectedPublished.map((ex) => unpublishExamApi(ex.id))
      )
      const successCount = results.filter((r) => r.status === "fulfilled").length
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

  return {
    selectedIds,
    setSelectedIds,
    allSelected,
    someSelected,
    bulkDeleteDialogOpen,
    setBulkDeleteDialogOpen,
    isBulkBusy,
    ...partitioned,
    handleToggleAll,
    handleToggleOne,
    handleBulkDeleteConfirm,
    handleBulkClone,
    handleBulkClose,
    handleBulkUnpublish,
  }
}
