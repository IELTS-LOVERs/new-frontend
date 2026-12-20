"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { IconArrowLeft } from "@tabler/icons-react"
import { FileText as KubaiFileText } from "kubai-icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import { Button } from "@/components/ui/button"
import {
  ImportPreviewLayout,
  ImportPreviewSkeleton,
} from "@/features/exam-importer/components/import-preview-layout"
import { useImportJob } from "@/features/exam-importer/hooks/use-import-job"

export default function TeacherExamImportDetailPage() {
  const params = useParams<{ jobId: string }>()
  const jobId = typeof params?.jobId === "string" ? params.jobId : ""
  const jobQuery = useImportJob(jobId)

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      { label: "Đề thi & Bộ đề", href: "/teacher/materials/exams" },
      { label: "Nhập đề (AI)", href: "/teacher/materials/import" },
      { label: jobQuery.data?.source.originalName ?? "Chi tiết lượt nhập" },
    ],
    [jobQuery.data?.source.originalName]
  )

  const headerActions = React.useMemo(
    () => (
      <Button asChild variant="outline" size="sm" className="text-xs">
        <Link href="/teacher/materials/import">
          <IconArrowLeft data-icon="inline-start" aria-hidden />
          <span>Danh sách nhập đề</span>
        </Link>
      </Button>
    ),
    []
  )

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title={jobQuery.data?.draft?.title || jobQuery.data?.source.originalName || "Kiểm tra bản nháp đề thi"}
        description="Rà soát cấu trúc phần thi, dạng câu hỏi, đáp án và giải thích trước khi tạo đề nháp chính thức."
        actions={headerActions}
      />

      {jobQuery.isLoading ? (
        <ImportPreviewSkeleton />
      ) : jobQuery.isError ? (
        <ErrorBoundaryCard
          error={jobQuery.error}
          onRetry={() => void jobQuery.refetch()}
          title="Không tải được lượt nhập đề"
          homeHref="/teacher/materials/import"
          homeLabel="Quay lại danh sách nhập đề"
          className="max-w-none"
        />
      ) : !jobQuery.data ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <KubaiFileText size={26} variant="soft" color="#1749B8" aria-hidden />
          </span>
          <p className="font-heading text-base font-semibold text-foreground">
            Không tìm thấy lượt nhập đề
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/teacher/materials/import">Quay lại danh sách nhập đề</Link>
          </Button>
        </div>
      ) : (
        <ImportPreviewLayout
          job={jobQuery.data}
          onJobUpdated={() => void jobQuery.refetch()}
        />
      )}
    </div>
  )
}
