"use client"

import { IconRefresh } from "@tabler/icons-react"
import type { ExamContentUpdateEvent } from "@/features/exam-engine/hooks/use-exam-content-sync"

export function ExamContentUpdateBanner({
  contentUpdate,
  onDismiss,
}: {
  contentUpdate: ExamContentUpdateEvent
  onDismiss: () => void
}) {
  return (
    <div className="flex items-start gap-2 border-b border-primary/20 bg-primary/5 px-3 py-2 sm:px-6">
      <IconRefresh size={16} className="mt-0.5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1 text-xs">
        <p className="font-medium text-foreground">
          Giáo viên vừa cập nhật đề lúc{" "}
          {new Date(contentUpdate.at).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
          . Nội dung mới đã được áp dụng.
        </p>
        {(contentUpdate.addedQuestions > 0 ||
          contentUpdate.removedQuestions > 0) && (
          <p className="text-muted-foreground">
            {contentUpdate.addedQuestions > 0 &&
              `Thêm ${contentUpdate.addedQuestions} câu. `}
            {contentUpdate.removedQuestions > 0 &&
              `Xoá ${contentUpdate.removedQuestions} câu. `}
            Đồng hồ và các câu trả lời còn lại không thay đổi.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        Đóng
      </button>
    </div>
  )
}
