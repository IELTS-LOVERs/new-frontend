"use client"

import * as React from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { PoolItem } from "./pool-config-editor"

interface HeadingsPoolConfigProps {
  headingsPool: PoolItem[]
  examReadonly: boolean
  onAddHeading: () => void
  onRemoveHeading: (index: number) => void
  onUpdateHeadingText: (index: number, text: string) => void
}

export function HeadingsPoolConfig({
  headingsPool,
  examReadonly,
  onAddHeading,
  onRemoveHeading,
  onUpdateHeadingText,
}: HeadingsPoolConfigProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-xs font-semibold text-foreground">
            Danh sách tiêu đề đoạn văn
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Tạo danh sách các tiêu đề (số La Mã i, ii, iii...)
          </p>
        </div>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAddHeading}
            className="h-7 gap-1 text-xs"
          >
            <IconPlus size={12} /> Thêm tiêu đề
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {headingsPool.map((h, hIdx) => (
          <div key={h.id} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-center font-mono text-xs font-bold text-primary">
              {h.id}
            </span>
            <Input
              value={h.text}
              disabled={examReadonly}
              onChange={(e) => onUpdateHeadingText(hIdx, e.target.value)}
              className="h-8 flex-1 text-xs"
              placeholder={`Tiêu đề ${h.id}...`}
            />
            {!examReadonly && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Xóa tiêu đề ${h.id}`}
                onClick={() => onRemoveHeading(hIdx)}
                className="text-muted-foreground hover:text-destructive"
              >
                <IconTrash size={12} aria-hidden />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

interface ParagraphLabelsConfigProps {
  paragraphLabels: string[]
  allowReuse: boolean
  examReadonly: boolean
  onAddParagraph: () => void
  onRemoveParagraph: (index: number) => void
  onToggleAllowReuse: (allowed: boolean) => void
}

export function ParagraphLabelsConfig({
  paragraphLabels,
  allowReuse,
  examReadonly,
  onAddParagraph,
  onRemoveParagraph,
  onToggleAllowReuse,
}: ParagraphLabelsConfigProps) {
  const reuseId = React.useId()
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-semibold text-foreground">
          Các đoạn văn
        </Label>
        <div className="flex items-center gap-1.5 text-xs select-none">
          <Checkbox
            id={reuseId}
            checked={allowReuse}
            disabled={examReadonly}
            onCheckedChange={(checked) => onToggleAllowReuse(checked === true)}
          />
          <Label
            htmlFor={reuseId}
            className="cursor-pointer font-normal text-muted-foreground"
          >
            Cho phép dùng lại ký tự (NB)
          </Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {paragraphLabels.map((p, pIdx) => (
          <div
            key={p}
            className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs font-bold"
          >
            <span>{p}</span>
            {!examReadonly && paragraphLabels.length > 2 && (
              <button
                type="button"
                onClick={() => onRemoveParagraph(pIdx)}
                className="ml-0.5 text-muted-foreground hover:text-destructive"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAddParagraph}
            className="h-7 text-xs"
          >
            + Đoạn {String.fromCharCode(65 + paragraphLabels.length)}
          </Button>
        )}
      </div>
    </div>
  )
}

interface FeaturesPoolConfigProps {
  featuresPool: PoolItem[]
  allowReuse: boolean
  examReadonly: boolean
  onAddFeature: () => void
  onRemoveFeature: (index: number) => void
  onUpdateFeatureText: (index: number, text: string) => void
  onToggleAllowReuse: (allowed: boolean) => void
}

export function FeaturesPoolConfig({
  featuresPool,
  allowReuse,
  examReadonly,
  onAddFeature,
  onRemoveFeature,
  onUpdateFeatureText,
  onToggleAllowReuse,
}: FeaturesPoolConfigProps) {
  const reuseId = React.useId()
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label className="text-xs font-semibold text-foreground">
            Danh sách đối tượng / đặc điểm
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Ví dụ: Các nhà khoa học, thuyết, tổ chức...
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs select-none">
            <Checkbox
              id={reuseId}
              checked={allowReuse}
              disabled={examReadonly}
              onCheckedChange={(checked) => onToggleAllowReuse(checked === true)}
            />
            <Label
              htmlFor={reuseId}
              className="cursor-pointer font-normal text-muted-foreground"
            >
              Cho phép dùng lại
            </Label>
          </div>
          {!examReadonly && (
            <Button
              variant="outline"
              size="sm"
              onClick={onAddFeature}
              className="h-7 gap-1 text-xs"
            >
              <IconPlus size={12} /> Thêm đối tượng
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {featuresPool.map((f, fIdx) => (
          <div key={f.id} className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold text-primary">
              {f.id}
            </span>
            <Input
              value={f.text}
              disabled={examReadonly}
              onChange={(e) => onUpdateFeatureText(fIdx, e.target.value)}
              className="h-8 flex-1 text-xs"
              placeholder="Tên người hoặc đặc điểm..."
            />
            {!examReadonly && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Xóa đặc điểm ${f.id}`}
                onClick={() => onRemoveFeature(fIdx)}
                className="text-muted-foreground hover:text-destructive"
              >
                <IconTrash size={12} aria-hidden />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

interface EndingsPoolConfigProps {
  endingsPool: PoolItem[]
  examReadonly: boolean
  onAddEnding: () => void
  onRemoveEnding: (index: number) => void
  onUpdateEndingText: (index: number, text: string) => void
}

export function EndingsPoolConfig({
  endingsPool,
  examReadonly,
  onAddEnding,
  onRemoveEnding,
  onUpdateEndingText,
}: EndingsPoolConfigProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-xs font-semibold text-foreground">
            Danh sách vế kết thúc câu
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Các phần kết câu A, B, C... để ghép với vế đầu câu.
          </p>
        </div>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAddEnding}
            className="h-7 gap-1 text-xs"
          >
            <IconPlus size={12} /> Thêm kết câu
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {endingsPool.map((e, eIdx) => (
          <div key={e.id} className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold text-primary">
              {e.id}
            </span>
            <Input
              value={e.text}
              disabled={examReadonly}
              onChange={(evt) => onUpdateEndingText(eIdx, evt.target.value)}
              className="h-8 flex-1 text-xs"
              placeholder="Nội dung kết thúc câu..."
            />
            {!examReadonly && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Xóa vế kết câu ${e.id}`}
                onClick={() => onRemoveEnding(eIdx)}
                className="text-muted-foreground hover:text-destructive"
              >
                <IconTrash size={12} aria-hidden />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
