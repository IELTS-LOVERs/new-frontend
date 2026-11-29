"use client"

import { Button } from "@/components/ui/button"
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import type { ExamSaveStatus } from "@/features/exams/hooks/use-exam-builder-state"

export interface ExamLiveBannerProps {
  status: "draft" | "published" | "closed"
  attemptsCount: number
  activeAttemptsCount: number
  saveStatus: ExamSaveStatus
  isSaving: boolean
  onExplicitSave: () => void
}

export function ExamLiveBanner({
  status,
  attemptsCount,
  activeAttemptsCount,
  saveStatus,
  isSaving,
  onExplicitSave,
}: ExamLiveBannerProps) {
  if (status === "draft") return null

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3.5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <IconAlertTriangle size={18} className="mt-0.5 shrink-0 text-primary" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-foreground">
            {status === "closed"
              ? "Đề đã đóng nhưng vẫn có thể chỉnh sửa"
              : "Đề đang xuất bản — chỉnh sửa áp dụng ngay"}
          </p>
          <p className="text-xs text-muted-foreground">
            {attemptsCount > 0
              ? `${attemptsCount} lượt làm bài đã bắt đầu. Kết quả đã nộp được giữ nguyên (ảnh chụp lúc nộp), nội dung mới chỉ áp dụng cho lượt đang làm và lượt sau.`
              : "Chưa có học sinh làm bài. Nội dung mới áp dụng cho mọi lượt làm sau khi lưu."}
          </p>
          {activeAttemptsCount > 0 && (
            <p className="flex items-start gap-1.5 text-xs font-medium text-[var(--warning)]">
              <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
              <span>
                {activeAttemptsCount} học sinh đang làm bài. Thay đổi nội dung sẽ hiển thị
                ngay trên máy của họ; bấm “Lưu thay đổi” để xác nhận.
              </span>
            </p>
          )}
        </div>
      </div>
      {saveStatus === "pending" && (
        <Button
          size="sm"
          className="shrink-0"
          onClick={onExplicitSave}
          disabled={isSaving}
        >
          <IconCircleCheck data-icon="inline-start" aria-hidden />
          Lưu thay đổi
        </Button>
      )}
    </div>
  )
}
