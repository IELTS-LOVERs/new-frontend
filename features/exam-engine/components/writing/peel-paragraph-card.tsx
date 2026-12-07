"use client"

import * as React from "react"
import { IconTrash } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { WritingTask2Organisation } from "@/lib/api/types"

export interface PeelParagraphValue {
  point?: string
  explanation?: string
  example?: string
  link?: string
}

export interface PeelParagraphCardProps {
  index: number
  value: PeelParagraphValue
  organisation?: WritingTask2Organisation
  removable?: boolean
  onChange: (next: PeelParagraphValue) => void
  onRemove?: () => void
}

function getParagraphRoleHint(
  index: number,
  organisation?: WritingTask2Organisation
): { title: string; pointPlaceholder: string } {
  const num = index + 1
  if (organisation === "counter_argument") {
    if (index === 0) {
      return {
        title: `Body ${num} — Nhượng bộ (Concession)`,
        pointPlaceholder: "Ý kiến đối lập đáng ghi nhận là gì?",
      }
    }
    if (index === 1) {
      return {
        title: `Body ${num} — Phản biện (Rebuttal)`,
        pointPlaceholder: "Vì sao quan điểm của bạn thuyết phục hơn?",
      }
    }
  }
  if (organisation === "it_depends") {
    return {
      title: `Body ${num} — Trường hợp ${num}`,
      pointPlaceholder: `Trong điều kiện / bối cảnh ${num}, kết quả ra sao?`,
    }
  }
  if (organisation === "single_point") {
    return {
      title: `Body ${num} — Ý chính ${num}`,
      pointPlaceholder: "Nêu 1 luận điểm trọng tâm cho cả đoạn...",
    }
  }
  return {
    title: `Body ${num}`,
    pointPlaceholder: "Luận điểm chính của đoạn (Topic sentence)...",
  }
}

export function PeelParagraphCard({
  index,
  value,
  organisation,
  removable = false,
  onChange,
  onRemove,
}: PeelParagraphCardProps) {
  const baseId = React.useId()
  const { title, pointPlaceholder } = getParagraphRoleHint(index, organisation)

  const fields: Array<{
    key: keyof PeelParagraphValue
    label: string
    tag: string
    placeholder: string
  }> = [
    {
      key: "point",
      label: `Point — ${title}`,
      tag: "P",
      placeholder: pointPlaceholder,
    },
    {
      key: "explanation",
      label: `Explanation — ${title}`,
      tag: "E",
      placeholder: "Giải thích nguyên nhân, cơ chế, hệ quả...",
    },
    {
      key: "example",
      label: `Example — ${title}`,
      tag: "E",
      placeholder: "Ví dụ cụ thể hoặc dẫn chứng thực tế...",
    },
    {
      key: "link",
      label: `Link — ${title}`,
      tag: "L",
      placeholder: "Kết nối lại luận điểm hoặc câu hỏi đề bài...",
    },
  ]

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="categoryYellow" className="text-[11px] font-semibold">
            {title}
          </Badge>
          <span className="text-[11px] text-muted-foreground">PEEL</span>
        </div>
        {removable && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Xoá ${title}`}
            onClick={onRemove}
            className="h-7 gap-1 px-2 text-[11px] text-destructive hover:bg-destructive/10"
          >
            <IconTrash className="size-3.5" aria-hidden />
            <span>Xoá Body 3</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {fields.map((f) => {
          const fieldId = `${baseId}-${f.key}`
          return (
            <div key={f.key} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="inline-flex size-4 items-center justify-center rounded-sm bg-primary-soft font-mono text-[10px] font-bold text-primary"
                >
                  {f.tag}
                </span>
                <Label htmlFor={fieldId} className="text-[11px] font-medium">
                  {f.label.split(" — ")[0]}
                </Label>
              </div>
              <Textarea
                id={fieldId}
                rows={2}
                maxLength={2000}
                value={value[f.key] ?? ""}
                onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
                placeholder={f.placeholder}
                className="min-h-14 resize-y bg-background text-xs leading-relaxed"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
