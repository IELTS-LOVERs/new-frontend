"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function AdminAiError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center p-6">
      <ErrorBoundaryCard
        error={error}
        onRetry={reset}
        title="Không thể tải trang cấu hình AI"
        homeHref="/admin"
        homeLabel="Về tổng quan quản trị"
      />
    </div>
  )
}
