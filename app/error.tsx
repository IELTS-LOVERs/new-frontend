"use client"

import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"

export default function RootSegmentError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  retry?: () => void
}) {
  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center bg-background p-6">
      <ErrorBoundaryCard
        error={error}
        onRetry={() => (retry ?? reset)()}
        homeHref="/"
        homeLabel="Về trang chủ"
      />
    </div>
  )
}
