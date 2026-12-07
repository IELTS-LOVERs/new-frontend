"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconAlertTriangle,
  IconArrowRight,
  IconExternalLink,
  IconFileText,
  IconPhoto,
  IconTrash,
} from "@tabler/icons-react"
import { FileText as KubaiFileText } from "kubai-icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ImportDropzone } from "@/features/exam-importer/components/import-dropzone"
import { ImportStatusBadge } from "@/features/exam-importer/components/import-job-status"
import {
  useDeleteImportJobMutation,
  useImportJobsList,
} from "@/features/exam-importer/hooks/use-import-job"
import { IMPORT_SKILL_BADGE_VARIANT } from "@/features/exam-importer/lib/import-warnings"
import { formatApiError } from "@/lib/api/error-messages"
import type { ExamImportListItem } from "@/lib/api/types"
import { SKILL_LABEL, formatRelative } from "@/lib/format"
import { formatSize } from "@/lib/media-file"

export default function TeacherExamImportPage() {
  const [deleteTarget, setDeleteTarget] = React.useState<ExamImportListItem | null>(
    null
  )
  const jobsQuery = useImportJobsList({ page: 1, limit: 20 })
  const deleteMutation = useDeleteImportJobMutation()

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      { label: "Đề thi & Bộ đề", href: "/teacher/materials/exams" },
      { label: "Nhập đề từ file (AI)" },
    ],
    []
  )

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success("Đã xóa lượt nhập đề")
      setDeleteTarget(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xóa lượt nhập đề."))
    }
  }

  const items = jobsQuery.data?.items ?? []

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title="Nhập đề từ file (AI)"
        description="Tải lên tệp PDF/DOCX, dán văn bản hoặc ảnh chụp để AI bóc tách cấu trúc đề thi IELTS, đáp án và giải thích chi tiết."
      />

      <ImportDropzone onCreated={() => void jobsQuery.refetch()} />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Lịch sử nhập đề gần đây
          </h2>
          {items.length > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {items.length} lượt gần nhất
            </span>
          )}
        </div>

        {jobsQuery.isLoading ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : jobsQuery.isError ? (
          <ErrorBoundaryCard
            error={jobsQuery.error}
            onRetry={() => void jobsQuery.refetch()}
            title="Không tải được danh sách nhập đề"
            homeHref="/teacher/materials/exams"
            homeLabel="Về Đề thi & Bộ đề"
            className="max-w-none"
          />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <KubaiFileText size={26} variant="soft" color="#1749B8" aria-hidden />
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-heading text-base font-semibold text-foreground">
                Chưa có lượt nhập đề nào
              </p>
              <p className="text-xs text-muted-foreground">
                Hãy tải lên tệp .pdf/.docx hoặc dán nội dung đề ở khung phía trên để bắt đầu.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--elevation-card)]">
            {items.map((item) => {
              const SourceIcon =
                item.sourceType === "images" ? IconPhoto : IconFileText
              const isReady = item.status === "ready"
              const isCommitted = item.status === "committed" && Boolean(item.examId)

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-subtle text-muted-foreground">
                      <SourceIcon size={17} aria-hidden />
                    </span>

                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/teacher/materials/import/${item.id}`}
                          className="truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {item.hints.title || item.source.originalName}
                        </Link>
                        <ImportStatusBadge status={item.status} />
                        {item.hints.skill && (
                          <Badge
                            variant={IMPORT_SKILL_BADGE_VARIANT[item.hints.skill]}
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {SKILL_LABEL[item.hints.skill]}
                          </Badge>
                        )}
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                          {item.hints.kind === "mock" ? "Thi thử" : "Luyện tập"}
                        </Badge>
                        {item.warningsCount > 0 && (
                          <Badge
                            variant="warning"
                            className="px-1.5 py-0 text-[10px] tabular-nums"
                          >
                            <IconAlertTriangle size={11} aria-hidden />
                            {item.warningsCount} cảnh báo
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="truncate">{item.source.originalName}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {formatSize(item.source.size)}
                        </span>
                        <span>·</span>
                        <span>{formatRelative(item.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {isCommitted && item.examId && (
                      <Button asChild variant="outline" size="sm" className="text-xs">
                        <Link href={`/teacher/exams/${item.examId}/edit`}>
                          <span>Mở đề thi</span>
                          <IconExternalLink data-icon="inline-end" aria-hidden />
                        </Link>
                      </Button>
                    )}

                    <Button
                      asChild
                      variant={isReady ? "default" : "outline"}
                      size="sm"
                      className="text-xs"
                    >
                      <Link href={`/teacher/materials/import/${item.id}`}>
                        <span>{isReady ? "Kiểm tra & Tạo đề" : "Xem chi tiết"}</span>
                        <IconArrowRight data-icon="inline-end" aria-hidden />
                      </Link>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Xóa lượt nhập ${item.source.originalName}`}
                      onClick={() => setDeleteTarget(item)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <IconTrash size={15} aria-hidden />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa lượt nhập đề này?</AlertDialogTitle>
            <AlertDialogDescription>
              Lượt nhập đề “{deleteTarget?.source.originalName}” và bản nháp trích xuất sẽ bị xóa vĩnh viễn.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
