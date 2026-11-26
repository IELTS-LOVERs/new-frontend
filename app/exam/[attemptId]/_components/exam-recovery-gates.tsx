"use client"

import Link from "next/link"
import { IconAlertTriangle, IconPlayerPlay, IconRefresh } from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatApiError } from "@/lib/api/error-messages"
import type { CandidateExam } from "@/lib/api/types"

export function ExamLoadingState() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background p-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-6 w-96" />
      <Skeleton className="h-6 w-80" />
      <p className="text-xs text-muted-foreground">Đang khôi phục bài làm…</p>
    </div>
  )
}

export function ExamErrorState({
  error,
  examKind,
  onRetry,
}: {
  error: string | null
  examKind?: CandidateExam["kind"]
  onRetry?: () => void
}) {
  const message = formatApiError(
    error,
    "Không thể khôi phục bài làm. Vui lòng thử lại."
  )
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background p-6">
      <IconAlertTriangle size={40} className="text-destructive" />
      <h1 className="font-heading text-lg font-semibold">
        Không thể mở bài thi
      </h1>
      <p className="text-sm text-muted-foreground text-center max-w-md">{message}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="default"
          onClick={onRetry ?? (() => window.location.reload())}
          className="gap-1.5"
        >
          <IconRefresh size={16} aria-hidden />
          <span>Thử lại</span>
        </Button>
        <Button asChild variant="outline">
          <Link href={examKind === "practice" ? "/student/practice" : "/student/exams"}>
            {examKind === "practice" ? "Về danh mục luyện tập" : "Về danh sách đề thi"}
          </Link>
        </Button>
      </div>
    </div>
  )
}

export function ExamFinishedRedirectState() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-background p-6">
      <p className="text-sm text-muted-foreground">
        Bài thi đã kết thúc. Đang chuyển hướng sang trang kết quả…
      </p>
    </div>
  )
}

export function ExamResumeGateState({
  onConfirmResume,
}: {
  onConfirmResume: () => void
}) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background p-6">
      <BrandLogo href="/student" />
      <h1 className="font-heading text-lg font-semibold">Tiếp tục làm bài</h1>
      <p className="text-sm text-muted-foreground">
        Bấm nút bên dưới để vào lại chế độ toàn màn hình và tiếp tục bài thi.
      </p>
      <Button size="lg" onClick={onConfirmResume} className="gap-2">
        <IconPlayerPlay size={16} />
        Tiếp tục làm bài
      </Button>
    </div>
  )
}

export function ExamEmptyState() {
  return (
    <div className="flex h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">
        Không có dữ liệu đề thi.
      </p>
    </div>
  )
}
