"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconPencil,
  IconPhone,
  IconReceipt2,
  IconTargetArrow,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { StudentTrackingSummary } from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  computeExamAlertDisplay,
  computeMilestoneSkillDelta,
  formatShortExamDate,
  MILESTONE_DEFINITIONS,
  MILESTONE_SKILL_DEFINITIONS,
  type MilestoneSkillKey,
  normalizeMilestoneList,
} from "../lib/milestone-helpers"
import { StudentTrackingEditDialog } from "./student-tracking-edit-dialog"

export interface StudentMilestoneCardProps {
  student: {
    id: string
    fullName: string
    email?: string
  }
  tracking: StudentTrackingSummary
  canEdit?: boolean
  hideSensitiveFields?: boolean
  compact?: boolean
}

export function StudentMilestoneCard({
  student,
  tracking,
  canEdit = true,
  hideSensitiveFields = false,
  compact = false,
}: StudentMilestoneCardProps) {
  const [editOpen, setEditOpen] = React.useState(false)

  const normalized = React.useMemo(
    () => normalizeMilestoneList(tracking.milestoneTests),
    [tracking.milestoneTests]
  )
  const alert = React.useMemo(
    () => computeExamAlertDisplay(tracking.examDate, tracking.daysToExam),
    [tracking.examDate, tracking.daysToExam]
  )

  return (
    <section
      aria-label="Hồ sơ nền tảng và cột mốc điểm"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-base font-bold tracking-tight text-foreground">
            Bảng điểm các cột mốc
          </h2>
          {tracking.classLevelLabel && (
            <Badge variant="outline" className="text-xs font-medium">
              {tracking.classLevelLabel}
            </Badge>
          )}
          {alert.isUpcoming && alert.badgeText && (
            <Badge
              variant={alert.isUrgent ? "overdue" : "warning"}
              withDot
              className="gap-1 text-xs font-semibold tabular-nums"
            >
              <IconAlertTriangle size={12} aria-hidden />
              <span>Sắp thi · {alert.badgeText}</span>
            </Badge>
          )}
        </div>

        {canEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            className="gap-1.5 text-xs"
          >
            <IconPencil size={13} aria-hidden />
            <span>Cập nhật</span>
          </Button>
        )}
      </div>

      <div
        className={cn(
          "grid gap-3 rounded-md border border-border bg-subtle/60 p-3 text-xs",
          compact || hideSensitiveFields
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        )}
      >
        <div className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <IconTargetArrow size={12} aria-hidden />
            Mục tiêu
          </span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {tracking.targetBand != null ? `Band ${formatBand(tracking.targetBand)}` : "—"}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <IconCalendarEvent size={12} aria-hidden />
            Ngày thi
          </span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {formatShortExamDate(tracking.examDate)}
          </span>
        </div>

        {!hideSensitiveFields && (
          <>
            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <IconPhone size={12} aria-hidden />
                SĐT học viên
              </span>
              <span className="font-mono text-foreground tabular-nums">
                {tracking.phone || "—"}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <IconPhone size={12} aria-hidden />
                SĐT phụ huynh
              </span>
              <span className="font-mono text-foreground tabular-nums">
                {tracking.parentPhone || "—"}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <IconReceipt2 size={12} aria-hidden />
                Học phí
              </span>
              <span className="truncate font-medium text-foreground" title={tracking.tuitionFee ?? undefined}>
                {tracking.tuitionFee || "—"}
              </span>
            </div>
          </>
        )}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Bảng điểm các cột mốc kiểm tra"
        className="overflow-x-auto rounded-lg border border-border"
      >
        <table className="w-full min-w-[540px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-[11px] text-muted-foreground">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-muted/95 px-3 py-2 text-left font-semibold"
              >
                Cột mốc kiểm tra
              </th>
              <th scope="col" className="px-2.5 py-2 text-left font-semibold whitespace-nowrap">
                Ngày test
              </th>
              {MILESTONE_SKILL_DEFINITIONS.map((sk) => (
                <th
                  key={sk.key}
                  scope="col"
                  className="px-2.5 py-2 text-center font-semibold whitespace-nowrap"
                >
                  {sk.shortLabel} · {sk.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface">
            {MILESTONE_DEFINITIONS.map((def) => {
              const entry = normalized[def.key]
              return (
                <tr key={def.key}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface px-3 py-2.5 text-left font-semibold text-foreground whitespace-nowrap"
                  >
                    {def.label}
                  </th>
                  <td className="px-2.5 py-2.5 font-mono text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatShortExamDate(entry.testDate)}
                  </td>
                  {MILESTONE_SKILL_DEFINITIONS.map((sk) => {
                    const delta = computeMilestoneSkillDelta(
                      normalized,
                      def.key,
                      sk.key as MilestoneSkillKey
                    )
                    return (
                      <td key={sk.key} className="px-2.5 py-2 text-center tabular-nums">
                        {delta.current === null ? (
                          <span className="text-muted-foreground/60">—</span>
                        ) : (
                          <div className="inline-flex items-center justify-center gap-1">
                            <span
                              className={cn(
                                "inline-flex min-w-[3.25rem] items-center justify-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                                delta.toneClassName
                              )}
                              aria-label={delta.ariaLabel}
                              title={delta.ariaLabel}
                            >
                              <span>{delta.current.toFixed(1)}</span>
                              {delta.symbol && (
                                <span aria-hidden className="text-[10px]">
                                  {delta.symbol}
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {!hideSensitiveFields && tracking.academicNotes && (
        <div className="rounded-md border border-border bg-subtle/50 px-3 py-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Ghi chú: </span>
          <span className="whitespace-pre-line">{tracking.academicNotes}</span>
        </div>
      )}

      {canEdit && editOpen && (
        <StudentTrackingEditDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          student={{
            id: student.id,
            fullName: student.fullName,
            email: student.email,
            phone: tracking.phone,
            parentPhone: tracking.parentPhone,
            classLevelLabel: tracking.classLevelLabel,
            targetBand: tracking.targetBand,
            examDate: tracking.examDate,
            tuitionFee: tracking.tuitionFee,
            academicNotes: tracking.academicNotes,
            milestoneTests: tracking.milestoneTests,
          }}
        />
      )}
    </section>
  )
}
