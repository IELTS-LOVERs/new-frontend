"use client"

import * as React from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { IconArrowRight, IconClockHour4, IconTarget } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { PlacementIntakeDefaults, StartPlacementPayload } from "@/lib/api/types"

const BAND_OPTIONS = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0]

const intakeSchema = z.object({
  fullName: z.string().trim().min(2, "Họ và tên tối thiểu 2 ký tự").max(120),
  classLevelLabel: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập lớp / trình độ hiện tại")
    .max(80),
  phone: z.string().trim().max(30).optional(),
  parentPhone: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập SĐT phụ huynh")
    .max(30),
  targetBand: z.coerce
    .number()
    .min(4, "Band mục tiêu tối thiểu 4.0")
    .max(9, "Band mục tiêu tối đa 9.0"),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Vui lòng chọn ngày dự kiến thi"),
})

type IntakeFormValues = z.infer<typeof intakeSchema>

interface PlacementIntakeFormProps {
  intakeDefaults: PlacementIntakeDefaults
  examTitle: string
  durationMinutes: number
  targetClassName?: string
  isSubmitting?: boolean
  onSubmit: (payload: StartPlacementPayload) => Promise<unknown>
}

export function PlacementIntakeForm({
  intakeDefaults,
  examTitle,
  durationMinutes,
  targetClassName,
  isSubmitting = false,
  onSubmit,
}: PlacementIntakeFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<IntakeFormValues>({
    resolver: zodResolver(intakeSchema) as never,
    defaultValues: {
      fullName: intakeDefaults.fullName ?? "",
      classLevelLabel: intakeDefaults.classLevelLabel ?? "",
      phone: intakeDefaults.phone ?? "",
      parentPhone: intakeDefaults.parentPhone ?? "",
      targetBand:
        intakeDefaults.targetBand != null && intakeDefaults.targetBand >= 4
          ? intakeDefaults.targetBand
          : 6.5,
      examDate: intakeDefaults.examDate ?? "",
    },
  })

  const handleValidSubmit = async (values: IntakeFormValues) => {
    await onSubmit({
      fullName: values.fullName.trim(),
      classLevelLabel: values.classLevelLabel.trim(),
      phone: values.phone?.trim() ? values.phone.trim() : null,
      parentPhone: values.parentPhone.trim(),
      targetBand: Number(values.targetBand),
      examDate: values.examDate,
    })
  }

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="space-y-2 border-b border-border/80 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="categoryBlue" className="gap-1">
            <IconTarget className="size-3.5" aria-hidden />
            <span>Kiểm tra đầu vào</span>
          </Badge>
          {targetClassName && <Badge variant="secondary">Lớp {targetClassName}</Badge>}
          <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
            <IconClockHour4 className="size-3.5" aria-hidden />
            {durationMinutes} phút
          </span>
        </div>
        <CardTitle className="font-heading text-lg font-semibold text-foreground">
          {examTitle}
        </CardTitle>
        <CardDescription>
          Vui lòng xác nhận đầy đủ 6 thông tin hồ sơ bên dưới trước khi vào phòng thi. Dữ liệu sẽ được đồng bộ tự động vào bảng theo dõi của lớp.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form
          onSubmit={handleSubmit(handleValidSubmit)}
          noValidate
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-fullName">
              Họ và tên <span aria-hidden className="text-destructive">*</span>
            </Label>
            <Input
              id="placement-fullName"
              autoComplete="name"
              placeholder="Ví dụ: Nguyễn Minh Anh"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "placement-fullName-error" : undefined}
              {...register("fullName")}
            />
            {errors.fullName && (
              <p id="placement-fullName-error" role="alert" className="text-xs text-destructive">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-classLevelLabel">
              Lớp / Trình độ hiện tại <span aria-hidden className="text-destructive">*</span>
            </Label>
            <Input
              id="placement-classLevelLabel"
              placeholder="Ví dụ: Lớp 11 · IELTS 5.0"
              aria-invalid={Boolean(errors.classLevelLabel)}
              aria-describedby={
                errors.classLevelLabel ? "placement-classLevelLabel-error" : undefined
              }
              {...register("classLevelLabel")}
            />
            {errors.classLevelLabel && (
              <p
                id="placement-classLevelLabel-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.classLevelLabel.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-phone">SĐT cá nhân</Label>
            <Input
              id="placement-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="Ví dụ: 0901234567"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "placement-phone-error" : undefined}
              {...register("phone")}
            />
            {errors.phone && (
              <p id="placement-phone-error" role="alert" className="text-xs text-destructive">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-parentPhone">
              SĐT phụ huynh <span aria-hidden className="text-destructive">*</span>
            </Label>
            <Input
              id="placement-parentPhone"
              type="tel"
              inputMode="tel"
              placeholder="Ví dụ: 0987654321"
              aria-invalid={Boolean(errors.parentPhone)}
              aria-describedby={errors.parentPhone ? "placement-parentPhone-error" : undefined}
              {...register("parentPhone")}
            />
            {errors.parentPhone && (
              <p id="placement-parentPhone-error" role="alert" className="text-xs text-destructive">
                {errors.parentPhone.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-targetBand">
              Mục tiêu Band <span aria-hidden className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="targetBand"
              render={({ field }) => (
                <Select
                  value={String(field.value ?? 6.5)}
                  onValueChange={(val) => field.onChange(Number(val))}
                >
                  <SelectTrigger id="placement-targetBand" className="w-full">
                    <SelectValue placeholder="Chọn mục tiêu Band" />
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
              <p id="placement-targetBand-error" role="alert" className="text-xs text-destructive">
                {errors.targetBand.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="placement-examDate">
              Ngày dự kiến thi <span aria-hidden className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="examDate"
              render={({ field }) => (
                <DatePicker
                  id="placement-examDate"
                  ariaLabel="Ngày dự kiến thi"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Chọn ngày dự kiến thi"
                />
              )}
            />
            {errors.examDate && (
              <p id="placement-examDate-error" role="alert" className="text-xs text-destructive">
                {errors.examDate.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/80 pt-4 sm:col-span-2">
            <Button type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Đang khởi tạo bài thi..." : "Lưu thông tin & Bắt đầu làm bài"}</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
