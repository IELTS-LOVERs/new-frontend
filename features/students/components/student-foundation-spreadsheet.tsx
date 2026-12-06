"use client"

import * as React from "react"
import Link from "next/link"
import { IconAlertTriangle, IconCheck, IconPencil, IconX } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { useUpdateStudentTrackingMutation } from "@/hooks/use-students"
import { type UpdateStudentTrackingPayload } from "@/lib/api/users"
import type { MilestoneKey, StudentMilestoneEntry } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  computeExamAlertDisplay,
  computeMilestoneSkillDelta,
  MILESTONE_DEFINITIONS,
  MILESTONE_SKILL_DEFINITIONS,
  type MilestoneSkillKey,
  normalizeMilestoneList,
  toDateInputValue,
} from "../lib/milestone-helpers"
import { type EditableStudentTrackingProfile } from "./student-tracking-edit-dialog"

export interface StudentFoundationRow extends EditableStudentTrackingProfile {
  classes?: Array<{ id: string; name: string; code: string }>
  daysToExam?: number | null
  isExamWithinTwoMonths?: boolean
}

export interface StudentFoundationSpreadsheetProps {
  students: StudentFoundationRow[]
  emptyMessage?: string
}

type MilestoneScoreDraft = Record<
  MilestoneKey,
  {
    testDate: string
    listening: string
    reading: string
    writing: string
    speaking: string
    notes: string
  }
>

interface StudentRowDraft {
  classLevelLabel: string
  targetBand: string
  examDate: string
  phone: string
  parentPhone: string
  tuitionFee: string
  academicNotes: string
  milestones: MilestoneScoreDraft
}

function formatScore(val?: number | null): string {
  return typeof val === "number" && Number.isFinite(val) ? String(val) : ""
}

function formatDateBadge(iso?: string | null, shortYear = false): string | null {
  if (!iso) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim())
  if (!match) return null
  const year = shortYear ? match[1].slice(2) : match[1]
  return `${match[3]}/${match[2]}/${year}`
}

function getDeltaTextColor(direction: "up" | "same" | "down" | "baseline"): string {
  if (direction === "up") return "text-[var(--status-success-foreground)]"
  if (direction === "same") return "text-[var(--cat-orange-foreground)]"
  if (direction === "down") return "text-[var(--status-error-foreground)]"
  return "text-muted-foreground"
}

function createRowDraft(student: StudentFoundationRow): StudentRowDraft {
  const normalized = normalizeMilestoneList(
    student.milestoneTests as StudentMilestoneEntry[] | undefined
  )
  const milestones = MILESTONE_DEFINITIONS.reduce((acc, def) => {
    const entry = normalized[def.key]
    acc[def.key] = {
      testDate: toDateInputValue(entry.testDate),
      listening: formatScore(entry.listening),
      reading: formatScore(entry.reading),
      writing: formatScore(entry.writing),
      speaking: formatScore(entry.speaking),
      notes: entry.notes ?? "",
    }
    return acc
  }, {} as MilestoneScoreDraft)

  return {
    classLevelLabel: student.classLevelLabel ?? "",
    targetBand: formatScore(student.targetBand),
    examDate: toDateInputValue(student.examDate),
    phone: student.phone ?? "",
    parentPhone: student.parentPhone ?? "",
    tuitionFee: student.tuitionFee ?? "",
    academicNotes: student.academicNotes ?? "",
    milestones,
  }
}

function parseBandCell(raw: string): number | null | "invalid" {
  const trimmed = raw.trim().replace(",", ".")
  if (!trimmed) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0 || num > 9) return "invalid"
  return Math.round(num * 2) / 2
}

function draftToMilestoneRecord(
  draft: MilestoneScoreDraft
): Record<MilestoneKey, StudentMilestoneEntry> {
  return MILESTONE_DEFINITIONS.reduce((acc, def) => {
    const row = draft[def.key]
    const l = parseBandCell(row.listening)
    const r = parseBandCell(row.reading)
    const w = parseBandCell(row.writing)
    const s = parseBandCell(row.speaking)
    acc[def.key] = {
      milestoneKey: def.key,
      label: def.label,
      testDate: row.testDate || null,
      listening: l === "invalid" ? null : l,
      reading: r === "invalid" ? null : r,
      writing: w === "invalid" ? null : w,
      speaking: s === "invalid" ? null : s,
      notes: row.notes || null,
    }
    return acc
  }, {} as Record<MilestoneKey, StudentMilestoneEntry>)
}

function buildTrackingPayload(
  studentName: string,
  draft: StudentRowDraft
): { payload?: UpdateStudentTrackingPayload; error?: string } {
  const parsedTarget = parseBandCell(draft.targetBand)
  if (parsedTarget === "invalid") {
    return { error: `${studentName}: Mục tiêu phải từ 0.0 đến 9.0.` }
  }

  const milestoneTests: NonNullable<UpdateStudentTrackingPayload["milestoneTests"]> = []
  for (const def of MILESTONE_DEFINITIONS) {
    const cell = draft.milestones[def.key]
    const l = parseBandCell(cell.listening)
    const r = parseBandCell(cell.reading)
    const w = parseBandCell(cell.writing)
    const s = parseBandCell(cell.speaking)

    if ([l, r, w, s].includes("invalid")) {
      return {
        error: `${studentName} (${def.label}): Điểm kỹ năng phải từ 0.0 đến 9.0.`,
      }
    }

    const hasAnyValue =
      Boolean(cell.testDate.trim()) ||
      l !== null ||
      r !== null ||
      w !== null ||
      s !== null ||
      Boolean(cell.notes.trim())

    if (hasAnyValue) {
      milestoneTests.push({
        milestoneKey: def.key,
        label: def.label,
        testDate: cell.testDate.trim() || null,
        listening: l === "invalid" ? null : l,
        reading: r === "invalid" ? null : r,
        writing: w === "invalid" ? null : w,
        speaking: s === "invalid" ? null : s,
        notes: cell.notes.trim() || undefined,
      })
    }
  }

  return {
    payload: {
      classLevelLabel: draft.classLevelLabel.trim() || null,
      targetBand: parsedTarget,
      examDate: draft.examDate.trim() || null,
      phone: draft.phone.trim() || null,
      parentPhone: draft.parentPhone.trim() || null,
      tuitionFee: draft.tuitionFee.trim() || null,
      academicNotes: draft.academicNotes.trim() || null,
      milestoneTests,
    },
  }
}

export function StudentFoundationSpreadsheet({
  students,
  emptyMessage = "Chưa có học viên trong danh sách.",
}: StudentFoundationSpreadsheetProps) {
  const updateTracking = useUpdateStudentTrackingMutation()
  const [isEditing, setIsEditing] = React.useState(false)
  const [dirtyDrafts, setDirtyDrafts] = React.useState<Record<string, StudentRowDraft>>({})
  const [isSavingAll, setIsSavingAll] = React.useState(false)

  const getDraft = (student: StudentFoundationRow): StudentRowDraft =>
    dirtyDrafts[student.id] ?? createRowDraft(student)

  const updateRowField = (
    student: StudentFoundationRow,
    field: Exclude<keyof StudentRowDraft, "milestones">,
    value: string
  ) => {
    setDirtyDrafts((prev) => {
      const base = prev[student.id] ?? createRowDraft(student)
      return {
        ...prev,
        [student.id]: {
          ...base,
          [field]: value,
        },
      }
    })
  }

  const updateSkillCell = (
    student: StudentFoundationRow,
    milestoneKey: MilestoneKey,
    field: MilestoneSkillKey | "testDate",
    value: string
  ) => {
    setDirtyDrafts((prev) => {
      const base = prev[student.id] ?? createRowDraft(student)
      return {
        ...prev,
        [student.id]: {
          ...base,
          milestones: {
            ...base.milestones,
            [milestoneKey]: {
              ...base.milestones[milestoneKey],
              [field]: value,
            },
          },
        },
      }
    })
  }

  const applyCommonMilestoneDate = (milestoneKey: MilestoneKey, nextDate: string) => {
    setDirtyDrafts((prev) => {
      const next = { ...prev }
      for (const student of students) {
        const current = next[student.id] ?? createRowDraft(student)
        next[student.id] = {
          ...current,
          milestones: {
            ...current.milestones,
            [milestoneKey]: {
              ...current.milestones[milestoneKey],
              testDate: nextDate,
            },
          },
        }
      }
      return next
    })
  }

  const handleSaveAll = async () => {
    const targets = students.filter((s) => s.id in dirtyDrafts)
    if (targets.length === 0) {
      setIsEditing(false)
      return
    }

    const prepared: Array<{ student: StudentFoundationRow; payload: UpdateStudentTrackingPayload }> = []
    for (const student of targets) {
      const { payload, error } = buildTrackingPayload(student.fullName, getDraft(student))
      if (error || !payload) {
        toast.error(error ?? "Dữ liệu chưa hợp lệ.")
        return
      }
      prepared.push({ student, payload })
    }

    setIsSavingAll(true)
    const savedIds: string[] = []
    let failedCount = 0

    for (const item of prepared) {
      try {
        await updateTracking.mutateAsync({
          studentId: item.student.id,
          payload: item.payload,
        })
        savedIds.push(item.student.id)
      } catch {
        failedCount += 1
      }
    }

    if (savedIds.length > 0) {
      setDirtyDrafts((prev) => {
        const next = { ...prev }
        for (const id of savedIds) delete next[id]
        return next
      })
    }

    setIsSavingAll(false)

    if (failedCount === 0) {
      toast.success(`Đã lưu ${savedIds.length} học viên`)
      setIsEditing(false)
    } else if (savedIds.length > 0) {
      toast.error(`Đã lưu ${savedIds.length} học viên · ${failedCount} học viên lỗi khi lưu.`)
    } else {
      toast.error("Không thể lưu thay đổi. Vui lòng thử lại.")
    }
  }

  const handleCancelEdit = () => {
    setDirtyDrafts({})
    setIsEditing(false)
  }

  if (students.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center text-xs text-muted-foreground shadow-[var(--elevation-card)]">
        {emptyMessage}
      </div>
    )
  }

  const dirtyCount = students.filter((s) => s.id in dirtyDrafts).length

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold tracking-[-0.02em] text-foreground tabular-nums">
            {students.length} học viên
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="success" className="h-5 px-1.5 text-[10px]">
              ↑ Tăng
            </Badge>
            <Badge variant="categoryOrange" className="h-5 px-1.5 text-[10px]">
              = Giữ nguyên
            </Badge>
            <Badge variant="overdue" className="h-5 px-1.5 text-[10px]">
              ↓ Giảm
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="h-8 gap-1.5 text-xs font-medium"
            >
              <IconPencil size={14} aria-hidden />
              <span>Chỉnh sửa</span>
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingAll}
                onClick={handleCancelEdit}
                className="h-8 gap-1 text-xs"
              >
                <IconX size={13} aria-hidden />
                <span>Hủy</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={isSavingAll || dirtyCount === 0}
                onClick={() => void handleSaveAll()}
                className="h-8 gap-1.5 text-xs font-semibold tabular-nums"
              >
                <IconCheck size={14} aria-hidden />
                <span>
                  {isSavingAll
                    ? "Đang lưu..."
                    : dirtyCount > 0
                      ? `Lưu (${dirtyCount})`
                      : "Lưu"}
                </span>
              </Button>
            </>
          )}
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Bảng điểm các cột mốc của học viên"
        className="overflow-x-auto rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]"
      >
        <table className="w-full min-w-[1380px] border-separate border-spacing-0 text-xs">
          <thead>
            <tr className="bg-subtle text-left text-[11px] text-foreground">
              <th
                scope="col"
                rowSpan={2}
                className="sticky left-0 z-20 w-[220px] min-w-[220px] max-w-[220px] border-r border-b border-border bg-subtle px-3 py-2 font-semibold shadow-[4px_0_8px_-4px_rgb(17_22_31/0.08)]"
              >
                <div className="w-[196px]">Học viên</div>
              </th>
              {MILESTONE_DEFINITIONS.map((def) => {
                const firstDate = students
                  .map((s) => getDraft(s).milestones[def.key]?.testDate)
                  .find(Boolean)
                const shortDate = formatDateBadge(firstDate, true)
                return (
                  <th
                    key={def.key}
                    scope="colgroup"
                    colSpan={4}
                    className="border-r border-b border-border px-2 py-1.5 text-center font-semibold"
                  >
                    {isEditing ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="whitespace-nowrap">{def.label}</span>
                        <DatePicker
                          value={firstDate ?? ""}
                          onChange={(nextDate) => applyCommonMilestoneDate(def.key, nextDate)}
                          placeholder="Ngày test"
                          ariaLabel={`Chọn ngày kiểm tra chung cho ${def.label}`}
                          size="compact"
                          className="h-6 w-[96px] border-border/70 bg-surface px-1.5 text-[10px]"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                        <span>{def.label}</span>
                        {shortDate && (
                          <span className="font-sans text-[11px] font-normal tracking-[-0.02em] text-muted-foreground tabular-nums">
                            ({shortDate})
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                )
              })}
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[78px] border-r border-b border-border px-2 py-2 text-center font-semibold"
              >
                Lớp
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[72px] border-r border-b border-border px-2 py-2 text-center font-semibold"
              >
                Mục tiêu
              </th>
              <th
                scope="col"
                rowSpan={2}
                className={cn(
                  "border-r border-b border-border px-2 py-2 text-center font-semibold",
                  isEditing ? "min-w-[124px]" : "min-w-[96px]"
                )}
              >
                Deadline
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[84px] border-r border-b border-border px-2 py-2 text-center font-semibold"
              >
                Học phí
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[120px] border-r border-b border-border px-2 py-2 font-semibold"
              >
                SĐT
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[150px] border-b border-border px-2.5 py-2 font-semibold"
              >
                Ghi chú
              </th>
            </tr>
            <tr className="bg-muted/45 text-center text-[10px] text-muted-foreground">
              {MILESTONE_DEFINITIONS.map((def) =>
                MILESTONE_SKILL_DEFINITIONS.map((sk, skIdx) => (
                  <th
                    key={`${def.key}-${sk.key}`}
                    scope="col"
                    className={cn(
                      "w-[48px] border-r border-b border-border border-r-border/50 px-1 py-1 font-sans font-semibold tracking-[-0.03em]",
                      skIdx === MILESTONE_SKILL_DEFINITIONS.length - 1 &&
                        "border-r-border"
                    )}
                    title={`${def.label} · ${sk.label}`}
                  >
                    {sk.shortLabel}
                  </th>
                ))
              )}
            </tr>
          </thead>

          <tbody className="bg-surface">
            {students.map((student) => {
              const draft = getDraft(student)
              const milestoneRecord = draftToMilestoneRecord(draft.milestones)
              const isDirty = student.id in dirtyDrafts
              const alert = computeExamAlertDisplay(
                draft.examDate || student.examDate,
                draft.examDate ? null : student.daysToExam
              )
              const displayExamDate = formatDateBadge(draft.examDate)

              return (
                <tr
                  key={student.id}
                  className={cn(
                    "group transition-colors hover:bg-subtle/40",
                    isEditing && isDirty && "bg-primary-soft/20"
                  )}
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-[220px] min-w-[220px] max-w-[220px] border-r border-b border-border bg-surface px-3 py-2 text-left align-middle font-normal shadow-[4px_0_8px_-4px_rgb(17_22_31/0.08)] group-last:border-b-0 group-hover:bg-subtle/40"
                  >
                    <div className="w-[196px] min-w-0">
                      <Link
                        href={`/teacher/students/${student.id}/progress`}
                        title={student.fullName}
                        className="block truncate font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {student.fullName}
                      </Link>
                      {student.email && (
                        <p
                          title={student.email}
                          className="truncate text-[11px] text-muted-foreground"
                        >
                          {student.email}
                        </p>
                      )}
                      {student.classes && student.classes.length > 0 && (
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {student.classes.slice(0, 2).map((cls) => (
                            <Badge key={cls.id} variant="neutral" className="h-4 px-1 text-[10px]">
                              {cls.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </th>

                  {MILESTONE_DEFINITIONS.map((def) =>
                    MILESTONE_SKILL_DEFINITIONS.map((sk, skIdx) => {
                      const entry = draft.milestones[def.key]
                      const delta = computeMilestoneSkillDelta(
                        milestoneRecord,
                        def.key,
                        sk.key as MilestoneSkillKey
                      )
                      const isDeltaScored =
                        delta.current !== null && delta.direction !== "baseline"

                      return (
                        <td
                          key={`${student.id}-${def.key}-${sk.key}`}
                          title={
                            delta.formattedDelta
                              ? `${def.label} · ${sk.label}: ${delta.ariaLabel}`
                              : `${def.label} · ${sk.label}`
                          }
                          className={cn(
                            "border-r border-b border-border border-r-border/50 align-middle group-last:border-b-0",
                            isEditing ? "p-1" : "px-1 py-1.5 text-center",
                            skIdx === MILESTONE_SKILL_DEFINITIONS.length - 1 &&
                              "border-r-border"
                          )}
                        >
                          {isEditing ? (
                            <div className="flex flex-col items-center gap-0.5">
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                max="9"
                                inputMode="decimal"
                                aria-label={`${student.fullName} · ${def.label} · ${sk.label}`}
                                value={entry[sk.key]}
                                onChange={(e) =>
                                  updateSkillCell(student, def.key, sk.key, e.target.value)
                                }
                                placeholder="—"
                                className={cn(
                                  "h-7 w-11 [appearance:textfield] rounded-md border px-1 text-center font-sans text-xs font-semibold tracking-[-0.03em] tabular-nums placeholder:font-normal placeholder:text-muted-foreground/45 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                                  isDeltaScored
                                    ? delta.toneClassName
                                    : "border-border bg-background text-foreground"
                                )}
                              />
                              {delta.formattedDelta && (
                                <span
                                  className={cn(
                                    "font-sans text-[10px] leading-none font-semibold tracking-[-0.02em] tabular-nums",
                                    getDeltaTextColor(delta.direction)
                                  )}
                                >
                                  {delta.symbol} {delta.formattedDelta}
                                </span>
                              )}
                            </div>
                          ) : delta.current === null ? (
                            <span className="text-muted-foreground/40">—</span>
                          ) : (
                            <div className="flex flex-col items-center gap-0.5">
                              <span
                                className={cn(
                                  "inline-flex h-6 min-w-9 items-center justify-center rounded-md px-1.5 font-sans text-xs font-semibold tracking-[-0.03em] tabular-nums",
                                  isDeltaScored
                                    ? cn("border", delta.toneClassName)
                                    : "text-foreground"
                                )}
                              >
                                {formatScore(delta.current)}
                              </span>
                              {delta.formattedDelta && (
                                <span
                                  className={cn(
                                    "font-sans text-[10px] leading-none font-semibold tracking-[-0.02em] tabular-nums",
                                    getDeltaTextColor(delta.direction)
                                  )}
                                >
                                  {delta.symbol} {delta.formattedDelta}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      )
                    })
                  )}

                  <td className="border-r border-b border-border px-2 py-1.5 text-center align-middle group-last:border-b-0">
                    {isEditing ? (
                      <input
                        aria-label={`Lớp của ${student.fullName}`}
                        value={draft.classLevelLabel}
                        onChange={(e) =>
                          updateRowField(student, "classLevelLabel", e.target.value)
                        }
                        placeholder="Vd: K12"
                        className="h-7 w-full min-w-[68px] rounded-md border border-border bg-background px-2 text-center text-xs focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    ) : (
                      <span
                        className={
                          draft.classLevelLabel
                            ? "font-medium text-foreground"
                            : "text-muted-foreground/40"
                        }
                      >
                        {draft.classLevelLabel || "—"}
                      </span>
                    )}
                  </td>

                  <td className="border-r border-b border-border px-2 py-1.5 text-center align-middle group-last:border-b-0">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="9"
                        inputMode="decimal"
                        aria-label={`Mục tiêu của ${student.fullName}`}
                        value={draft.targetBand}
                        onChange={(e) =>
                          updateRowField(student, "targetBand", e.target.value)
                        }
                        placeholder="6.5"
                        className="h-7 w-14 [appearance:textfield] rounded-md border border-border bg-background px-1.5 text-center font-sans text-xs font-semibold tracking-[-0.03em] tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                    ) : draft.targetBand ? (
                      <span className="inline-flex h-6 min-w-10 items-center justify-center rounded-md border border-primary/20 bg-primary/10 px-1.5 font-sans text-xs font-semibold tracking-[-0.03em] text-primary tabular-nums">
                        {draft.targetBand}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </td>

                  <td className="border-r border-b border-border px-2 py-1.5 text-center align-middle group-last:border-b-0">
                    {isEditing ? (
                      <div className="flex flex-col items-center gap-1">
                        <DatePicker
                          value={draft.examDate}
                          onChange={(nextVal) =>
                            updateRowField(student, "examDate", nextVal)
                          }
                          placeholder="Chọn ngày"
                          ariaLabel={`Deadline của ${student.fullName}`}
                          size="compact"
                        />
                        {alert.isUpcoming && alert.badgeText && (
                          <Badge
                            variant={alert.isUrgent ? "overdue" : "warning"}
                            className="h-4 w-fit gap-0.5 px-1.5 text-[10px] font-semibold tabular-nums"
                          >
                            <IconAlertTriangle size={10} aria-hidden />
                            <span>{alert.badgeText}</span>
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          className={
                            displayExamDate
                              ? "font-sans text-xs font-medium tracking-[-0.02em] text-foreground tabular-nums"
                              : "text-muted-foreground/40"
                          }
                        >
                          {displayExamDate ?? "—"}
                        </span>
                        {alert.isUpcoming && alert.badgeText && (
                          <Badge
                            variant={alert.isUrgent ? "overdue" : "warning"}
                            className="h-4 w-fit gap-0.5 px-1.5 text-[10px] font-semibold tabular-nums"
                          >
                            <IconAlertTriangle size={10} aria-hidden />
                            <span>{alert.badgeText}</span>
                          </Badge>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="border-r border-b border-border px-2 py-1.5 text-center align-middle group-last:border-b-0">
                    {isEditing ? (
                      <input
                        aria-label={`Học phí của ${student.fullName}`}
                        value={draft.tuitionFee}
                        onChange={(e) =>
                          updateRowField(student, "tuitionFee", e.target.value)
                        }
                        placeholder="Vd: 7.2tr"
                        className="h-7 w-full min-w-[74px] rounded-md border border-border bg-background px-2 text-center text-xs tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    ) : (
                      <span
                        className={
                          draft.tuitionFee
                            ? "font-sans text-xs font-medium text-foreground tabular-nums"
                            : "text-muted-foreground/40"
                        }
                      >
                        {draft.tuitionFee || "—"}
                      </span>
                    )}
                  </td>

                  <td className="border-r border-b border-border px-2 py-1.5 align-middle group-last:border-b-0">
                    {isEditing ? (
                      <div className="flex flex-col gap-1">
                        <input
                          type="tel"
                          inputMode="tel"
                          aria-label={`SĐT phụ huynh của ${student.fullName}`}
                          value={draft.parentPhone}
                          onChange={(e) =>
                            updateRowField(student, "parentPhone", e.target.value)
                          }
                          placeholder="PH: 09xx..."
                          className="h-6.5 w-full min-w-[110px] rounded-md border border-border bg-background px-2 font-sans text-[11px] tabular-nums focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
                        />
                        <input
                          type="tel"
                          inputMode="tel"
                          aria-label={`SĐT học viên ${student.fullName}`}
                          value={draft.phone}
                          onChange={(e) => updateRowField(student, "phone", e.target.value)}
                          placeholder="HV: 09xx..."
                          className="h-6.5 w-full min-w-[110px] rounded-md border border-border bg-background px-2 font-sans text-[11px] tabular-nums focus:border-primary focus:ring-1 focus:ring-primary/20 focus:outline-none"
                        />
                      </div>
                    ) : draft.parentPhone || draft.phone ? (
                      <div className="flex flex-col gap-0.5 text-[11px] leading-tight text-foreground tabular-nums">
                        {draft.parentPhone && (
                          <span className="truncate">
                            <span className="text-muted-foreground">PH: </span>
                            {draft.parentPhone}
                          </span>
                        )}
                        {draft.phone && (
                          <span className="truncate">
                            <span className="text-muted-foreground">HV: </span>
                            {draft.phone}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="block text-center text-muted-foreground/40">—</span>
                    )}
                  </td>

                  <td className="border-b border-border px-2.5 py-1.5 align-middle group-last:border-b-0">
                    {isEditing ? (
                      <input
                        aria-label={`Ghi chú của ${student.fullName}`}
                        value={draft.academicNotes}
                        onChange={(e) =>
                          updateRowField(student, "academicNotes", e.target.value)
                        }
                        placeholder="Ghi chú..."
                        className="h-7 w-full min-w-[136px] rounded-md border border-border bg-background px-2 text-xs focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    ) : (
                      <span
                        className={
                          draft.academicNotes
                            ? "line-clamp-2 text-xs text-foreground"
                            : "text-muted-foreground/40"
                        }
                      >
                        {draft.academicNotes || "—"}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
