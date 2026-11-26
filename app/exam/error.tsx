"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function ExamError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  retry?: () => void
}) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-6">
      <ErrorBoundaryCard
        error={error}
        onRetry={() => (retry ?? reset)()}
        title="Phòng thi gặp sự cố tạm thời"
        description="Câu trả lời đã lưu trên thiết bị vẫn được giữ nguyên. Vui lòng thử tải lại hoặc quay lại danh sách bài thi."
        homeHref="/student/exams"
        homeLabel="Về danh sách bài thi"
      />
    </div>
  )
}
