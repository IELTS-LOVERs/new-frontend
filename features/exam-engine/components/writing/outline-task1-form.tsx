"use client"

import * as React from "react"
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { WritingOutlineTask1 } from "@/lib/api/types"

export interface OutlineTask1FormProps {
  value: WritingOutlineTask1
  onChange: (next: WritingOutlineTask1) => void
}

export function OutlineTask1Form({ value, onChange }: OutlineTask1FormProps) {
  const idPrefix = React.useId()
  const bodyGroups =
    value.bodyGroups && value.bodyGroups.length > 0
      ? value.bodyGroups
      : [
          { label: "Body 1", details: "" },
          { label: "Body 2", details: "" },
        ]

  const updateGroup = (idx: number, patch: { label?: string; details?: string }) => {
    const nextGroups = bodyGroups.map((g, i) => (i === idx ? { ...g, ...patch } : g))
    onChange({ ...value, bodyGroups: nextGroups })
  }

  const moveGroup = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= bodyGroups.length) return
    const nextGroups = [...bodyGroups]
    const [moved] = nextGroups.splice(idx, 1)
    nextGroups.splice(target, 0, moved)
    onChange({ ...value, bodyGroups: nextGroups })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-diagram`} className="text-xs font-semibold">
          What is the diagram about?
        </Label>
        <Textarea
          id={`${idPrefix}-diagram`}
          rows={2}
          maxLength={2000}
          value={value.diagramAbout ?? ""}
          onChange={(e) => onChange({ ...value, diagramAbout: e.target.value })}
          placeholder="Đối tượng được so sánh, đơn vị đo, khoảng thời gian (paraphrase đề bài)..."
          className="resize-y bg-surface text-xs leading-relaxed"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-overview`} className="text-xs font-semibold">
          Overview – main features
        </Label>
        <Textarea
          id={`${idPrefix}-overview`}
          rows={3}
          maxLength={2000}
          value={value.overview ?? ""}
          onChange={(e) => onChange({ ...value, overview: e.target.value })}
          placeholder="2 xu hướng / đặc điểm nổi bật nhất (không nêu số liệu chi tiết)..."
          className="resize-y bg-surface text-xs leading-relaxed"
        />
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label className="text-xs font-semibold">
            Body Paragraphs ({bodyGroups.length}/3)
          </Label>
          {bodyGroups.length < 3 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...value,
                  bodyGroups: [...bodyGroups, { label: "Body 3", details: "" }],
                })
              }
              className="h-7 gap-1 text-xs"
            >
              <IconPlus className="size-3.5" aria-hidden />
              <span>Thêm nhóm Body 3</span>
            </Button>
          )}
        </div>

        <div className="space-y-2.5">
          {bodyGroups.map((group, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-lg border border-border bg-surface p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="categoryOrange" className="text-[11px] font-semibold">
                  Nhóm {idx + 1}
                </Badge>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={idx === 0}
                    aria-label={`Đưa nhóm ${idx + 1} lên`}
                    onClick={() => moveGroup(idx, -1)}
                    className="size-7 text-muted-foreground"
                  >
                    <IconArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={idx === bodyGroups.length - 1}
                    aria-label={`Đưa nhóm ${idx + 1} xuống`}
                    onClick={() => moveGroup(idx, 1)}
                    className="size-7 text-muted-foreground"
                  >
                    <IconArrowDown className="size-3.5" />
                  </Button>
                  {bodyGroups.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Xoá nhóm ${idx + 1}`}
                      onClick={() =>
                        onChange({
                          ...value,
                          bodyGroups: bodyGroups.filter((_, i) => i !== idx),
                        })
                      }
                      className="size-7 text-destructive"
                    >
                      <IconTrash className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <Input
                value={group.label}
                maxLength={120}
                aria-label={`Tên nhóm đối tượng ${idx + 1}`}
                onChange={(e) => updateGroup(idx, { label: e.target.value })}
                placeholder="Tên nhóm đối tượng / giai đoạn..."
                className="h-8 bg-background text-xs font-medium"
              />
              <Textarea
                rows={2}
                maxLength={2000}
                aria-label={`Số liệu sẽ báo cáo nhóm ${idx + 1}`}
                value={group.details}
                onChange={(e) => updateGroup(idx, { details: e.target.value })}
                placeholder="Số liệu, so sánh, thay đổi chính sẽ báo cáo..."
                className="resize-y bg-background text-xs leading-relaxed"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
