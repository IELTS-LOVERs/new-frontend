import { ApiError } from "@/lib/api/client"
import type { DeleteExamResult } from "@/lib/api/exams"
import type { ExamListItem } from "@/lib/api/types"

export const STATUS_TABS = [
  { value: "all", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "published", label: "Đã xuất bản" },
  { value: "closed", label: "Đã đóng" },
] as const

export const EXAM_LIST_PAGE_SIZE = 20

export interface SelectedExamsPartition {
  selectedItems: ExamListItem[]
  selectedDeletable: ExamListItem[]
  selectedPublished: ExamListItem[]
  selectedAssignedCount: number
  keptPublishedCount: number
  keptAttemptsCount: number
}

export function partitionSelectedExams(
  items: readonly ExamListItem[],
  selectedIds: ReadonlySet<string>
): SelectedExamsPartition {
  const selectedItems = items.filter((item) => selectedIds.has(item.id))
  const selectedDeletable = selectedItems.filter(
    (item) =>
      (item.status === "draft" || item.status === "closed") && !item.hasAttempts
  )
  const selectedPublished = selectedItems.filter(
    (item) => item.status === "published"
  )
  const selectedAssignedCount = selectedDeletable.filter(
    (item) => item.hasAssignments
  ).length
  const keptPublishedCount = selectedItems.filter(
    (item) => item.status === "published" && !item.hasAttempts
  ).length
  const keptAttemptsCount = selectedItems.filter(
    (item) => item.hasAttempts
  ).length

  return {
    selectedItems,
    selectedDeletable,
    selectedPublished,
    selectedAssignedCount,
    keptPublishedCount,
    keptAttemptsCount,
  }
}

export interface BulkDeleteSummary {
  successCount: number
  deletedIds: Set<string>
  toastKind: "info" | "success" | "error"
  title: string
  description?: string
}

export function summarizeBulkDeleteResults(
  selectedDeletable: readonly ExamListItem[],
  results: readonly PromiseSettledResult<DeleteExamResult>[],
  keptPublishedCount: number,
  keptAttemptsCount: number
): BulkDeleteSummary {
  const fulfilled = results.filter(
    (r): r is PromiseFulfilledResult<DeleteExamResult> =>
      r.status === "fulfilled"
  )
  const successCount = fulfilled.length
  const deletedAssignments = fulfilled.reduce(
    (sum, r) => sum + (r.value.deletedAssignments ?? 0),
    0
  )
  const failures = results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r) => r.reason)
  const attemptsCount = failures.filter(
    (e) => e instanceof ApiError && e.code === "EXAM_HAS_ATTEMPTS"
  ).length
  const otherFailCount = failures.length - attemptsCount

  const failReasons = [
    attemptsCount > 0 ? `${attemptsCount} đề đã có học sinh làm bài` : null,
    otherFailCount > 0 ? `${otherFailCount} đề gặp lỗi` : null,
  ].filter(Boolean) as string[]

  const deletedIds = new Set(
    selectedDeletable
      .filter((_, idx) => results[idx]?.status === "fulfilled")
      .map((d) => d.id)
  )

  const keptNotes: string[] = []
  if (keptPublishedCount > 0) {
    keptNotes.push(`${keptPublishedCount} đề đã xuất bản được giữ lại`)
  }
  if (keptAttemptsCount > 0) {
    keptNotes.push(
      `${keptAttemptsCount} đề đã có học sinh làm bài được giữ lại`
    )
  }
  if (failReasons.length > 0) {
    keptNotes.push(`không xoá được ${failReasons.join(", ")}`)
  }

  const description = [
    deletedAssignments > 0
      ? `Đã xoá kèm ${deletedAssignments} bài tập đã giao.`
      : null,
    keptNotes.length > 0 ? `${keptNotes.join("; ")}.` : null,
  ]
    .filter(Boolean)
    .join(" ")

  if (successCount > 0) {
    if (description) {
      return {
        successCount,
        deletedIds,
        toastKind: "info",
        title: `Đã xoá ${successCount} đề.`,
        description,
      }
    }
    return {
      successCount,
      deletedIds,
      toastKind: "success",
      title: `Đã xoá thành công ${successCount} đề thi.`,
    }
  }

  return {
    successCount: 0,
    deletedIds,
    toastKind: "error",
    title:
      failReasons.length > 0
        ? `Không thể xoá đề đã chọn: ${failReasons.join(", ")}.`
        : "Không thể xoá các đề thi đã chọn.",
  }
}

export interface BulkSettledSummary {
  successCount: number
  failCount: number
  toastKind: "success" | "error"
  title: string
  description?: string
}

export function summarizeBulkSettledResult(
  results: readonly PromiseSettledResult<unknown>[],
  verbLabel: string
): BulkSettledSummary {
  const successCount = results.filter((r) => r.status === "fulfilled").length
  const failCount = results.length - successCount

  if (successCount > 0) {
    return {
      successCount,
      failCount,
      toastKind: "success",
      title: `Đã ${verbLabel} ${successCount} đề thi thành công.`,
      description:
        failCount > 0 ? `${failCount} đề không thể ${verbLabel}.` : undefined,
    }
  }

  return {
    successCount: 0,
    failCount,
    toastKind: "error",
    title: `Không thể ${verbLabel} các đề thi đã chọn.`,
  }
}
