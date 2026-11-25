import { toast } from "sonner"
import type { UserStatus } from "@/lib/api/types"

export const STUDENT_PAGE_SIZE = 20

export const STUDENT_STATUS_LABEL: Record<UserStatus, string> = {
  pending: "Chờ duyệt",
  active: "Hoạt động",
  inactive: "Ngừng hoạt động",
  suspended: "Đã khoá",
  rejected: "Từ chối",
}

export interface BulkAssignResult {
  added: number
  skipped: number
  failed: number
}

export interface BulkAssignSummary {
  ok: boolean
  title: string
  description?: string
}

export function summarizeBulkAssignResult(result: BulkAssignResult): BulkAssignSummary {
  const { added, skipped, failed } = result
  if (added > 0) {
    const notes: string[] = []
    if (skipped > 0) notes.push(`${skipped} bạn đã ở trong lớp`)
    if (failed > 0) notes.push(`${failed} bạn thêm lỗi`)
    return {
      ok: true,
      title: `Đã thêm ${added} học sinh vào lớp`,
      description: notes.length > 0 ? notes.join(" · ") : undefined,
    }
  }

  return {
    ok: false,
    title: "Không thêm được học sinh nào",
    description:
      skipped > 0
        ? "Các bạn đã chọn đều đã ở trong lớp này."
        : "Vui lòng thử lại sau.",
  }
}

export function copyTextToClipboard(text: string, successMessage: string): void {
  const writeText =
    typeof navigator !== "undefined" ? navigator.clipboard?.writeText : undefined
  if (!writeText) {
    toast.error("Trình duyệt không hỗ trợ sao chép tự động.")
    return
  }

  void Promise.resolve(writeText.call(navigator.clipboard, text)).then(
    () => {
      toast.success(successMessage)
    },
    (err: unknown) => {
      console.warn("Failed to copy text to clipboard:", err)
      toast.error("Không thể sao chép. Vui lòng thử lại.")
    }
  )
}
