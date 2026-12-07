"use client"

import * as React from "react"
import { IconPlus } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { WritingOutlineTask2 } from "@/lib/api/types"
import { OrganisationPicker } from "./organisation-picker"
import { PeelParagraphCard } from "./peel-paragraph-card"

export interface OutlineTask2FormProps {
  value: WritingOutlineTask2
  onChange: (next: WritingOutlineTask2) => void
}

export function OutlineTask2Form({ value, onChange }: OutlineTask2FormProps) {
  const positionId = React.useId()
  const paragraphs =
    value.paragraphs && value.paragraphs.length > 0 ? value.paragraphs : [{}, {}]

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={positionId} className="text-xs font-semibold">
          Position (Quan điểm &amp; Luận đề)
        </Label>
        <Textarea
          id={positionId}
          rows={2}
          maxLength={2000}
          value={value.position ?? ""}
          onChange={(e) => onChange({ ...value, position: e.target.value })}
          placeholder="Paraphrase đề bài và nêu rõ quan điểm của bạn (Thesis statement)..."
          className="resize-y bg-surface text-xs leading-relaxed"
        />
      </div>

      <OrganisationPicker
        value={value.organisation ?? "parallel"}
        onChange={(organisation) => onChange({ ...value, organisation })}
      />

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label className="text-xs font-semibold">
            Outline các đoạn thân bài ({paragraphs.length}/3)
          </Label>
          {paragraphs.length < 3 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({ ...value, paragraphs: [...paragraphs, {}] })
              }
              className="h-7 gap-1 text-xs"
            >
              <IconPlus className="size-3.5" aria-hidden />
              <span>Thêm đoạn Body 3</span>
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {paragraphs.map((para, idx) => (
            <PeelParagraphCard
              key={idx}
              index={idx}
              value={para}
              organisation={value.organisation}
              removable={idx === 2 && paragraphs.length > 2}
              onChange={(nextPara) =>
                onChange({
                  ...value,
                  paragraphs: paragraphs.map((p, i) => (i === idx ? nextPara : p)),
                })
              }
              onRemove={() =>
                onChange({
                  ...value,
                  paragraphs: paragraphs.filter((_, i) => i !== idx),
                })
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}
