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
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import type { ClassDetail } from "@/lib/api/types"

export interface ClassDetailHeaderProps {
  klass: ClassDetail
  onCopyCode: () => void
  onExportCsv: () => void
  onCopyInvite: () => void
  onOpenAddStudents: () => void
  onOpenAssignClass: () => void
}

export function ClassDetailHeader({
  klass,
  onCopyCode,
  onExportCsv,
  onCopyInvite,
  onOpenAddStudents,
  onOpenAssignClass,
}: ClassDetailHeaderProps) {
  return (
    <PageHeader
      breadcrumbs={[
        { label: "Lớp học", href: "/teacher/classes" },
        { label: klass.name },
      ]}
      title={
        <span className="flex flex-wrap items-center gap-3">
          {klass.name}
          <button
            type="button"
            onClick={onCopyCode}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs font-semibold text-foreground transition-colors hover:bg-muted"
            title="Bấm để sao chép mã lớp"
          >
            {klass.code}
            <IconCopy size={13} className="text-muted-foreground" />
          </button>
        </span>
      }
      description={klass.description}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            asChild
          >
            <Link href={`/teacher/classes/${klass.id}/reports`}>
              <IconCalendar size={14} /> Báo cáo tuần
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            onClick={onExportCsv}
            title="Tải bảng điểm của lớp học định dạng CSV"
          >
            <IconFileDownload size={14} /> Xuất bảng điểm CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            onClick={onCopyInvite}
          >
            <IconLink size={14} /> Sao chép lời mời
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            onClick={onOpenAddStudents}
          >
            <IconUserPlus size={14} /> Thêm học sinh
          </Button>
          <Button
            variant="default"
            size="sm"
            className="gap-1.5 font-semibold text-xs"
            onClick={onOpenAssignClass}
          >
            <IconChecklist size={14} /> Giao bài cho lớp
          </Button>
        </>
      }
    />
  )
}
