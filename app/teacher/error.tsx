"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function TeacherError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  retry?: () => void
}) {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center p-6">
      <ErrorBoundaryCard
        error={error}
        onRetry={() => (retry ?? reset)()}
        title="Không gian giảng viên gặp sự cố"
        homeHref="/teacher"
        homeLabel="Về tổng quan giáo viên"
      />
    </div>
  )
}
