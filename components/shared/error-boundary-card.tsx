"use client"

import * as React from "react"
import { IconAlertTriangle, IconHome, IconRefresh } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatApiError } from "@/lib/api/error-messages"
import { cn } from "@/lib/utils"

interface ErrorBoundaryCardProps {
  error: unknown
  onRetry: () => void
  title?: string
  description?: string
  homeHref?: string
  homeLabel?: string
  className?: string
}

function extractDigest(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "digest" in error) {
    const digest = (error as { digest?: unknown }).digest
    if (typeof digest === "string" && digest.trim().length > 0) {
      return digest.trim()
    }
  }
  return null
}

export function ErrorBoundaryCard({
  error,
  onRetry,
  title = "Đã xảy ra sự cố khi tải trang",
  description = "Không thể hiển thị nội dung lúc này. Vui lòng thử tải lại hoặc quay về trang chính.",
  homeHref = "/",
  homeLabel = "Về trang chủ",
  className,
}: ErrorBoundaryCardProps) {
  React.useEffect(() => {
    console.error(error)
  }, [error])

  const message = formatApiError(error, description)
  const digest = extractDigest(error)

  return (
    <Card className={cn("w-full max-w-md border-border bg-surface", className)}>
      <CardHeader className="mb-0 flex-col items-start gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg border border-[var(--error-border)] bg-[var(--danger-bg)] text-[var(--danger)]">
          <IconAlertTriangle size={20} aria-hidden />
        </div>
        <div className="flex flex-col gap-1.5">
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription className="leading-relaxed text-foreground/80">
            {message}
          </CardDescription>
          {digest && (
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              Mã lỗi: {digest}
            </p>
          )}
        </div>
      </CardHeader>
      <CardFooter className="mt-5 justify-start">
        <Button type="button" variant="default" onClick={onRetry}>
          <IconRefresh data-icon="inline-start" aria-hidden />
          Thử lại
        </Button>
        <Button variant="outline" asChild>
          <a href={homeHref}>
            <IconHome data-icon="inline-start" aria-hidden />
            {homeLabel}
          </a>
        </Button>
      </CardFooter>
    </Card>
  )
}
