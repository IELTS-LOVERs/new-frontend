"use client"

import * as React from "react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { WritingTask2Organisation } from "@/lib/api/types"

export const ORGANISATION_OPTIONS: Array<{
  value: WritingTask2Organisation
  title: string
  description: string
}> = [
  {
    value: "parallel",
    title: "Parallel",
    description: "2 đoạn thân bài cùng ủng hộ 1 phía / 1 luận điểm chung.",
  },
  {
    value: "single_point",
    title: "Single Point Paragraph",
    description: "Mỗi đoạn thân bài triển khai sâu 1 ý chính độc lập.",
  },
  {
    value: "counter_argument",
    title: "Counter Argument",
    description: "1 đoạn nhượng bộ (Concession) + 1 đoạn phản biện (Rebuttal).",
  },
  {
    value: "it_depends",
    title: "It depends",
    description: "Mỗi đoạn phân tích 1 bối cảnh / điều kiện khác nhau.",
  },
]

export interface OrganisationPickerProps {
  value?: WritingTask2Organisation
  onChange: (value: WritingTask2Organisation) => void
  disabled?: boolean
}

export function OrganisationPicker({
  value = "parallel",
  onChange,
  disabled = false,
}: OrganisationPickerProps) {
  const labelId = React.useId()

  return (
    <div className="space-y-2">
      <Label id={labelId} className="text-xs font-semibold text-foreground">
        Body Paragraph Organisation
      </Label>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as WritingTask2Organisation)}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {ORGANISATION_OPTIONS.map((opt) => {
          const active = value === opt.value
          return (
            <RadioGroupPrimitive.Item
              key={opt.value}
              value={opt.value}
              aria-label={opt.title}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary-soft/60 text-foreground"
                  : "border-border bg-surface text-foreground hover:border-border-strong"
              )}
            >
              <span className="text-xs font-semibold text-foreground">{opt.title}</span>
              <span className="text-[11px] leading-snug text-muted-foreground">
                {opt.description}
              </span>
            </RadioGroupPrimitive.Item>
          )
        })}
      </RadioGroupPrimitive.Root>
    </div>
  )
}
