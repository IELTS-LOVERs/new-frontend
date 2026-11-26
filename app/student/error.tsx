"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function StudentError({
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
        title="Không gian học tập gặp sự cố"
        homeHref="/student"
        homeLabel="Về trang học viên"
      />
    </div>
  )
}
