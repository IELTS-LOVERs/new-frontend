"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function AdminError({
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
        title="Trang quản trị gặp sự cố"
        homeHref="/admin"
        homeLabel="Về tổng quan quản trị"
      />
    </div>
  )
}
