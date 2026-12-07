"use client"

import Link from "next/link"
import {
  IconCalendar,
  IconChecklist,
  IconCopy,
  IconFileDownload,
  IconLink,
  IconUserPlus,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import type { ClassDetail } from "@/lib/api/types"

export interface ClassDetailHeaderProps {
  klass: ClassDetail
  readOnly?: boolean
  onCopyCode: () => void
  onExportCsv: () => void
  onCopyInvite: () => void
  onOpenAddStudents: () => void
  onOpenAssignClass: () => void
}

export function ClassDetailHeader({
  klass,
  readOnly = false,
  onCopyCode,
  onExportCsv,
  onCopyInvite,
  onOpenAddStudents,
  onOpenAssignClass,
}: ClassDetailHeaderProps) {
  return (
    <WorkspaceHeader
      breadcrumbs={[
        { label: "Lớp học", href: "/teacher/classes" },
        { label: klass.name },
      ]}
      title={
        <span className="inline-flex flex-wrap items-center gap-2.5">
          <span className="truncate">{klass.name}</span>
          <button
            type="button"
            onClick={onCopyCode}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-subtle px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums transition-colors hover:bg-muted"
            title="Bấm để sao chép mã lớp"
          >
            <span>{klass.code}</span>
            <IconCopy size={13} className="text-muted-foreground" aria-hidden />
          </button>
        </span>
      }
      description={klass.description}
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          {!readOnly && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/classes/${klass.id}/reports`}>
                <IconCalendar data-icon="inline-start" aria-hidden />
                <span>Báo cáo tuần</span>
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onExportCsv}
            title="Tải bảng điểm của lớp học định dạng CSV"
          >
            <IconFileDownload data-icon="inline-start" aria-hidden />
            <span>Xuất bảng điểm CSV</span>
          </Button>
          {!readOnly && (
            <>
              <Button variant="outline" size="sm" onClick={onCopyInvite}>
                <IconLink data-icon="inline-start" aria-hidden />
                <span>Sao chép lời mời</span>
              </Button>
              <Button variant="outline" size="sm" onClick={onOpenAddStudents}>
                <IconUserPlus data-icon="inline-start" aria-hidden />
                <span>Thêm học sinh</span>
              </Button>
              <Button
                variant="default"
                size="sm"
                className="font-semibold"
                onClick={onOpenAssignClass}
              >
                <IconChecklist data-icon="inline-start" aria-hidden />
                <span>Giao bài cho lớp</span>
              </Button>
            </>
          )}
        </div>
      }
    />
  )
}
