"use client"

import * as React from "react"
import { IconCheck } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useUpdateStudentTrackingMutation } from "@/hooks/use-students"
import { formatApiError } from "@/lib/api/error-messages"
import type { MilestoneKey, StudentMilestoneEntry } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  computeMilestoneSkillDelta,
  MILESTONE_DEFINITIONS,
  MILESTONE_SKILL_DEFINITIONS,
  type MilestoneSkillKey,
  normalizeMilestoneList,
  toDateInputValue,
} from "../lib/milestone-helpers"

export interface EditableStudentTrackingProfile {
  id: string
  fullName: string
  email?: string
  phone?: string | null
  parentPhone?: string | null
  classLevelLabel?: string | null
  targetBand?: number | null
  examDate?: string | null
  tuitionFee?: string | null
  academicNotes?: string | null
  milestoneTests?: StudentMilestoneEntry[]
}

export interface StudentTrackingEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  student: EditableStudentTrackingProfile | null
}

type MilestoneDraft = Record<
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

function formatScoreDraft(val?: number | null): string {
  return typeof val === "number" && Number.isFinite(val) ? String(val) : ""
}

function buildInitialMilestones(
  entries?: StudentMilestoneEntry[]
): MilestoneDraft {
  const normalized = normalizeMilestoneList(entries)
  return MILESTONE_DEFINITIONS.reduce((acc, def) => {
    const item = normalized[def.key]
    acc[def.key] = {
      testDate: toDateInputValue(item.testDate),
      listening: formatScoreDraft(item.listening),
      reading: formatScoreDraft(item.reading),
      writing: formatScoreDraft(item.writing),
      speaking: formatScoreDraft(item.speaking),
      notes: item.notes ?? "",
    }
    return acc
  }, {} as MilestoneDraft)
}

function parseBandInput(raw: string): number | null | "invalid" {
  const trimmed = raw.trim().replace(",", ".")
  if (!trimmed) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0 || num > 9) return "invalid"
  return Math.round(num * 2) / 2
}

function draftToMilestoneRecord(
  draft: MilestoneDraft
): Record<MilestoneKey, StudentMilestoneEntry> {
  return MILESTONE_DEFINITIONS.reduce((acc, def) => {
    const row = draft[def.key]
    const l = parseBandInput(row.listening)
    const r = parseBandInput(row.reading)
    const w = parseBandInput(row.writing)
    const s = parseBandInput(row.speaking)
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

function StudentTrackingEditForm({
  student,
  onClose,
}: {
  student: EditableStudentTrackingProfile
  onClose: () => void
}) {
  const updateTracking = useUpdateStudentTrackingMutation()

  const [classLevelLabel, setClassLevelLabel] = React.useState(
    student.classLevelLabel ?? ""
  )
  const [targetBand, setTargetBand] = React.useState(
    formatScoreDraft(student.targetBand)
  )
  const [examDate, setExamDate] = React.useState(
    toDateInputValue(student.examDate)
  )
  const [phone, setPhone] = React.useState(student.phone ?? "")
  const [parentPhone, setParentPhone] = React.useState(student.parentPhone ?? "")
  const [tuitionFee, setTuitionFee] = React.useState(student.tuitionFee ?? "")
  const [academicNotes, setAcademicNotes] = React.useState(
    student.academicNotes ?? ""
  )
  const [milestones, setMilestones] = React.useState<MilestoneDraft>(() =>
    buildInitialMilestones(student.milestoneTests)
  )
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  const previewRecord = React.useMemo(
    () => draftToMilestoneRecord(milestones),
    [milestones]
  )

  const updateMilestoneField = (
    key: MilestoneKey,
    field: keyof MilestoneDraft[MilestoneKey],
    value: string
  ) => {
    setErrorMessage(null)
    setMilestones((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const parsedAim = parseBandInput(targetBand)
    if (parsedAim === "invalid") {
      setErrorMessage("Mục tiêu (Aim) phải nằm trong khoảng 0.0 đến 9.0.")
      return
    }

    const milestoneTests: NonNullable<
      Parameters<typeof updateTracking.mutateAsync>[0]["payload"]["milestoneTests"]
    > = []

    for (const def of MILESTONE_DEFINITIONS) {
      const row = milestones[def.key]
      const l = parseBandInput(row.listening)
      const r = parseBandInput(row.reading)
      const w = parseBandInput(row.writing)
      const s = parseBandInput(row.speaking)

      if ([l, r, w, s].includes("invalid")) {
        setErrorMessage(
          `Điểm các kỹ năng ở mốc "${def.label}" phải nằm trong khoảng 0.0 – 9.0.`
        )
        return
      }

      const hasAnyValue =
        Boolean(row.testDate.trim()) ||
        l !== null ||
        r !== null ||
        w !== null ||
        s !== null ||
        Boolean(row.notes.trim())

      if (hasAnyValue) {
        milestoneTests.push({
          milestoneKey: def.key,
          label: def.label,
          testDate: row.testDate.trim() ? row.testDate.trim() : null,
          listening: l === "invalid" ? null : l,
          reading: r === "invalid" ? null : r,
          writing: w === "invalid" ? null : w,
          speaking: s === "invalid" ? null : s,
          notes: row.notes.trim() || undefined,
        })
      }
    }

    try {
      await updateTracking.mutateAsync({
        studentId: student.id,
        payload: {
          classLevelLabel: classLevelLabel.trim() || null,
          targetBand: parsedAim,
          examDate: examDate.trim() || null,
          phone: phone.trim() || null,
          parentPhone: parentPhone.trim() || null,
          tuitionFee: tuitionFee.trim() || null,
          academicNotes: academicNotes.trim() || null,
          milestoneTests,
        },
      })
      toast.success(`Đã cập nhật hồ sơ & điểm mốc cho ${student.fullName}`)
      onClose()
    } catch (err) {
      setErrorMessage(formatApiError(err, "Không thể lưu thông tin theo dõi."))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-class-level" className="text-xs">
            Lớp
          </Label>
          <Input
            id="track-class-level"
            value={classLevelLabel}
            onChange={(e) => setClassLevelLabel(e.target.value)}
            placeholder="Vd: Foundation K12"
            className="h-9 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-aim" className="text-xs">
            Mục tiêu
          </Label>
          <Input
            id="track-aim"
            type="number"
            step="0.5"
            min="0"
            max="9"
            inputMode="decimal"
            value={targetBand}
            onChange={(e) => setTargetBand(e.target.value)}
            placeholder="Vd: 6.5"
            className="h-9 font-mono text-xs tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-deadline" className="text-xs">
            Ngày thi dự kiến
          </Label>
          <DatePicker
            id="track-deadline"
            value={examDate}
            onChange={setExamDate}
            placeholder="Chọn ngày thi"
            ariaLabel="Ngày thi dự kiến"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-student-phone" className="text-xs">
            SĐT học viên
          </Label>
          <Input
            id="track-student-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09xx xxx xxx"
            className="h-9 font-mono text-xs tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-parent-phone" className="text-xs">
            SĐT phụ huynh
          </Label>
          <Input
            id="track-parent-phone"
            type="tel"
            inputMode="tel"
            value={parentPhone}
            onChange={(e) => setParentPhone(e.target.value)}
            placeholder="09xx xxx xxx"
            className="h-9 font-mono text-xs tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="track-fee" className="text-xs">
            Học phí
          </Label>
          <Input
            id="track-fee"
            value={tuitionFee}
            onChange={(e) => setTuitionFee(e.target.value)}
            placeholder="Vd: 7.2tr"
            className="h-9 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label className="text-xs font-semibold">
            Bảng điểm các cột mốc
          </Label>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <Badge variant="success" className="h-5 px-1.5 text-[10px]">
              ↑ Tăng
            </Badge>
            <Badge variant="categoryOrange" className="h-5 px-1.5 text-[10px]">
              = Không đổi
            </Badge>
            <Badge variant="overdue" className="h-5 px-1.5 text-[10px]">
              ↓ Giảm
            </Badge>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Nhập điểm các cột mốc kiểm tra"
          className="overflow-x-auto rounded-lg border border-border bg-subtle/40"
        >
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-[11px] text-muted-foreground">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Cột mốc
                </th>
                <th scope="col" className="px-2 py-2 font-semibold">
                  Ngày thi
                </th>
                {MILESTONE_SKILL_DEFINITIONS.map((sk) => (
                  <th
                    key={sk.key}
                    scope="col"
                    className="px-2 py-2 text-center font-semibold"
                  >
                    {sk.shortLabel} ({sk.label})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {MILESTONE_DEFINITIONS.map((def) => {
                const row = milestones[def.key]
                return (
                  <tr key={def.key}>
                    <th
                      scope="row"
                      className="px-3 py-2 text-left font-medium text-foreground whitespace-nowrap"
                    >
                      {def.label}
                    </th>
                    <td className="px-2 py-2">
                      <DatePicker
                        value={row.testDate}
                        onChange={(nextVal) =>
                          updateMilestoneField(def.key, "testDate", nextVal)
                        }
                        placeholder="Chọn ngày"
                        ariaLabel={`Ngày kiểm tra ${def.label}`}
                        size="compact"
                        className="h-8 w-32"
                      />
                    </td>
                    {MILESTONE_SKILL_DEFINITIONS.map((sk) => {
                      const delta = computeMilestoneSkillDelta(
                        previewRecord,
                        def.key,
                        sk.key as MilestoneSkillKey
                      )
                      return (
                        <td key={sk.key} className="px-2 py-2">
                          <div className="flex flex-col items-center gap-1">
                            <Input
                              type="number"
                              step="0.5"
                              min="0"
                              max="9"
                              inputMode="decimal"
                              aria-label={`${def.label} - ${sk.label}`}
                              value={row[sk.key]}
                              onChange={(e) =>
                                updateMilestoneField(def.key, sk.key, e.target.value)
                              }
                              placeholder="—"
                              className="h-8 w-16 text-center font-mono text-xs tabular-nums"
                            />
                            {delta.formattedDelta && (
                              <span
                                className={cn(
                                  "inline-flex items-center rounded border px-1 py-0.2 font-mono text-[10px] leading-tight font-semibold tabular-nums",
                                  delta.toneClassName
                                )}
                                title={delta.ariaLabel}
                              >
                                {delta.symbol} {delta.formattedDelta}
                              </span>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="track-notes" className="text-xs">
          Nhận xét / Ghi chú học tập
        </Label>
        <Textarea
          id="track-notes"
          rows={3}
          value={academicNotes}
          onChange={(e) => setAcademicNotes(e.target.value)}
          placeholder="Ghi chú thái độ học tập, điểm mạnh/yếu, kế hoạch ôn thi hoặc lưu ý trao đổi với phụ huynh..."
          className="text-xs"
        />
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-md border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2 text-xs font-medium text-[var(--error-text)]"
        >
          {errorMessage}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
        <Button
          type="submit"
          variant="default"
          disabled={updateTracking.isPending}
          className="gap-1.5"
        >
          <IconCheck size={14} aria-hidden />
          <span>{updateTracking.isPending ? "Đang lưu..." : "Lưu hồ sơ & điểm"}</span>
        </Button>
      </DialogFooter>
    </form>
  )
}

export function StudentTrackingEditDialog({
  open,
  onOpenChange,
  student,
}: StudentTrackingEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            Bảng điểm cột mốc{student ? ` · ${student.fullName}` : ""}
          </DialogTitle>
          <DialogDescription>
            Cập nhật thông tin lớp, mục tiêu, ngày thi, học phí và điểm từng kỳ.
          </DialogDescription>
        </DialogHeader>
        {open && student && (
          <StudentTrackingEditForm
            key={student.id}
            student={student}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
