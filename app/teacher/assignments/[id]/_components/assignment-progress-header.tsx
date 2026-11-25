"use client"

import Link from "next/link"
import { IconDownload } from "@tabler/icons-react"
import { PageHeader } from "@/components/shared/page-header"
import { AssignmentStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AssignmentProgress } from "@/lib/api/types"

export interface AssignmentProgressHeaderProps {
  progress: AssignmentProgress
  exporting: boolean
  onExportCsv: () => void
  onOpenExtend: () => void
  onOpenArchive: () => void
  onOpenDelete: () => void
}

export function AssignmentProgressHeader({
  progress,
  exporting,
  onExportCsv,
  onOpenExtend,
  onOpenArchive,
  onOpenDelete,
}: AssignmentProgressHeaderProps) {
  return (
    <PageHeader
      breadcrumbs={[
        { label: "Tổng quan", href: "/teacher" },
        { label: "Đợt giao bài", href: "/teacher/assignments" },
        { label: progress.examTitle },
      ]}
      title={progress.examTitle}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-normal">
            {progress.className ?? "Học sinh cụ thể"}
          </Badge>
          <span className="text-xs text-muted-foreground">
            Số lượt làm tối đa: {progress.maxAttempts}
          </span>
          <AssignmentStatusBadge status={progress.status} />
          {progress.examId && (
            <>
              <Link
                href={`/teacher/exams/${progress.examId}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                Xem đề thi
              </Link>
              <span aria-hidden className="text-muted-foreground">·</span>
              <Link
                href={`/teacher/submissions?examId=${progress.examId}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                Xem bài nộp của đề này
              </Link>
            </>
          )}
        </span>
      }
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={onExportCsv}
            disabled={exporting}
          >
            <IconDownload size={15} />
            {exporting ? "Đang xuất..." : "Xuất CSV"}
          </Button>
          <Button variant="outline" size="sm" onClick={onOpenExtend}>
            Gia hạn
          </Button>
          {progress.status === "active" ? (
            <Button variant="outline" size="sm" onClick={onOpenArchive}>
              Lưu trữ
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={onOpenDelete}
          >
            Xoá
          </Button>
        </>
      }
    />
  )
}
