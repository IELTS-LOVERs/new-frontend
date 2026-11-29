"use client"

import Link from "next/link"
import { IconDownload } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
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
    <div className="flex flex-col gap-3">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Đợt giao bài", href: "/teacher/assignments" },
          { label: progress.examTitle },
        ]}
        title={progress.examTitle}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={onExportCsv}
              disabled={exporting}
            >
              <IconDownload data-icon="inline-start" aria-hidden />
              <span>{exporting ? "Đang xuất..." : "Xuất CSV"}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onOpenExtend}>
              Gia hạn
            </Button>
            {progress.status === "active" && (
              <Button variant="outline" size="sm" onClick={onOpenArchive}>
                Lưu trữ
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={onOpenDelete}
            >
              Xoá
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="outline" className="font-normal">
          {progress.className ?? "Học sinh cụ thể"}
        </Badge>
        <span className="text-muted-foreground tabular-nums">
          Số lượt làm tối đa: {progress.maxAttempts}
        </span>
        <AssignmentStatusBadge status={progress.status} />
        {progress.examId && (
          <>
            <span aria-hidden className="text-muted-foreground">·</span>
            <Link
              href={`/teacher/exams/${progress.examId}`}
              className="font-medium text-primary hover:underline"
            >
              Xem đề thi
            </Link>
            <span aria-hidden className="text-muted-foreground">·</span>
            <Link
              href={`/teacher/submissions?examId=${progress.examId}`}
              className="font-medium text-primary hover:underline"
            >
              Xem bài nộp của đề này
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
