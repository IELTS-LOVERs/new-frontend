"use client"

import * as React from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { IconArrowRight, IconSparkles } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  STUDY_PLAN_SKILLS,
  STUDY_PLAN_WEEKDAYS,
} from "@/features/study-plan/lib/plan-labels"
import type { CreateStudyPlanPayload, SkillType } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const BAND_OPTIONS = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0]

function getMinExamDateIso(): string {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function getDefaultSurveyExamDateIso(existingIso?: string | null): string {
  const minDate = getMinExamDateIso()
  if (existingIso) {
    const prefix = existingIso.slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(prefix) && prefix >= minDate) {
      return prefix
    }
  }
  const d = new Date()
  d.setDate(d.getDate() + 30)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const surveySchema = z.object({
  targetBand: z.coerce
    .number()
    .min(4, "Band mục tiêu tối thiểu 4.0")
    .max(9, "Band mục tiêu tối đa 9.0"),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Vui lòng chọn ngày dự kiến thi")
    .refine(
      (val) => val >= getMinExamDateIso(),
      "Ngày dự kiến thi phải cách hôm nay ít nhất 7 ngày."
    ),
  weeklyHours: z.coerce
    .number()
    .min(1, "Tối thiểu 1 giờ mỗi tuần")
    .max(40, "Tối đa 40 giờ mỗi tuần"),
  preferredDays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Cần chọn ít nhất 1 ngày học trong tuần"),
  focusSkills: z.array(z.enum(["listening", "reading", "writing", "speaking"])).default([]),
})

type SurveyFormValues = z.infer<typeof surveySchema>

interface PlanSurveyFormProps {
  defaultValues?: Partial<CreateStudyPlanPayload>
  isSubmitting?: boolean
  submitLabel?: string
  onCancel?: () => void
  onSubmit: (payload: CreateStudyPlanPayload) => Promise<unknown>
}

export function PlanSurveyForm({
  defaultValues,
  isSubmitting = false,
  submitLabel = "Tạo lộ trình học",
  onCancel,
  onSubmit,
}: PlanSurveyFormProps) {
  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<SurveyFormValues>({
    resolver: zodResolver(surveySchema) as never,
    defaultValues: {
      targetBand:
        defaultValues?.targetBand != null && defaultValues.targetBand >= 4
          ? defaultValues.targetBand
          : 6.5,
      examDate: defaultValues?.examDate ?? getDefaultSurveyExamDateIso(),
      weeklyHours: defaultValues?.weeklyHours ?? 8,
      preferredDays:
        defaultValues?.preferredDays && defaultValues.preferredDays.length > 0
          ? defaultValues.preferredDays
          : [1, 3, 5],
      focusSkills: defaultValues?.focusSkills ?? [],
    },
  })

  const weeklyHours = useWatch({ control, name: "weeklyHours" })
  const preferredDays = useWatch({ control, name: "preferredDays" })
  const focusSkills = useWatch({ control, name: "focusSkills" })

  const toggleDay = (day: number) => {
    const exists = preferredDays.includes(day)
    const next = exists
      ? preferredDays.filter((d) => d !== day)
      : [...preferredDays, day]
    setValue("preferredDays", next, { shouldValidate: true })
  }

  const toggleFocusSkill = (skill: SkillType) => {
    const exists = focusSkills.includes(skill)
    const next = exists
      ? focusSkills.filter((s) => s !== skill)
      : [...focusSkills, skill]
    setValue("focusSkills", next, { shouldValidate: true })
  }

  const handleValidSubmit = async (values: SurveyFormValues) => {
    await onSubmit({
      targetBand: Number(values.targetBand),
      examDate: values.examDate,
      weeklyHours: Number(values.weeklyHours),
      preferredDays: values.preferredDays,
      focusSkills: values.focusSkills,
    })
  }

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="border-b border-border/80 pb-4">
        <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
          <IconSparkles className="size-4 text-primary" aria-hidden />
          <span>Khảo sát mục tiêu lộ trình học</span>
        </CardTitle>
        <CardDescription>
          Hệ thống sẽ dựa vào mục tiêu Band, ngày thi, quỹ giờ rảnh và điểm yếu hiện tại để chia bài luyện phù hợp theo từng tuần.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit(handleValidSubmit)} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-targetBand">Band mục tiêu</Label>
              <Controller
                control={control}
                name="targetBand"
                render={({ field }) => (
                  <Select
                    value={String(field.value ?? 6.5)}
                    onValueChange={(val) => field.onChange(Number(val))}
                  >
                    <SelectTrigger id="plan-targetBand" className="w-full">
                      <SelectValue placeholder="Chọn Band mục tiêu" />
                    </SelectTrigger>
                    <SelectContent>
                      {BAND_OPTIONS.map((band) => (
                        <SelectItem key={band} value={String(band)}>
                          Band {band.toFixed(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.targetBand && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.targetBand.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-examDate">Ngày dự kiến thi</Label>
              <Controller
                control={control}
                name="examDate"
                render={({ field }) => (
                  <DatePicker
                    id="plan-examDate"
                    ariaLabel="Ngày dự kiến thi"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Chọn ngày dự kiến thi"
                  />
                )}
              />
              {errors.examDate && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.examDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-bg-subtle/35 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="plan-weeklyHours">Quỹ thời gian tự học mỗi tuần</Label>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {weeklyHours} giờ / tuần
              </span>
            </div>
            <Controller
              control={control}
              name="weeklyHours"
              render={({ field }) => (
                <input
                  id="plan-weeklyHours"
                  type="range"
                  min={1}
                  max={40}
                  step={1}
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[var(--primary)]"
                />
              )}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>1 giờ</span>
              <span>20 giờ</span>
              <span>40 giờ</span>
            </div>
            {errors.weeklyHours && (
              <p role="alert" className="text-xs text-destructive">
                {errors.weeklyHours.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Ngày học ưu tiên trong tuần</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn ngày học trong tuần">
              {STUDY_PLAN_WEEKDAYS.map((day) => {
                const selected = preferredDays.includes(day.value)
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={selected}
                    title={day.label}
                    onClick={() => toggleDay(day.value)}
                    className={cn(
                      "min-h-9 min-w-11 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-text-secondary hover:bg-item-hover hover:text-foreground"
                    )}
                  >
                    {day.shortLabel}
                  </button>
                )
              })}
            </div>
            {errors.preferredDays && (
              <p role="alert" className="text-xs text-destructive">
                {errors.preferredDays.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Kỹ năng muốn ưu tiên thêm (tùy chọn)</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn kỹ năng ưu tiên">
              {STUDY_PLAN_SKILLS.map((skill) => {
                const selected = focusSkills.includes(skill.value)
                return (
                  <button
                    key={skill.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFocusSkill(skill.value)}
                    className={cn(
                      "flex min-h-9 items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-surface text-text-secondary hover:bg-item-hover hover:text-foreground"
                    )}
                  >
                    <span
                      aria-hidden
                      className="size-2 rounded-[2px]"
                      style={{ backgroundColor: skill.colorVar }}
                    />
                    <span>{skill.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-4">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Hủy
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Đang tạo lộ trình..." : submitLabel}</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
