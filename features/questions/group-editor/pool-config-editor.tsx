"use client"

import * as React from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export {
  HeadingsPoolConfig,
  ParagraphLabelsConfig,
  FeaturesPoolConfig,
  EndingsPoolConfig,
} from "./pool-matching-configs"

export interface MCOption {
  id: string
  text: string
}

export interface PoolItem {
  id: string
  text: string
}

export interface LabelItem {
  id: string
  label: string
}

interface MCOptionsConfigProps {
  options: MCOption[]
  isMultiple: boolean
  maxSelections: number
  questionCount: number
  examReadonly: boolean
  onAddOption: () => void
  onRemoveOption: (id: string) => void
  onUpdateOptionText: (index: number, text: string) => void
  onUpdateMaxSelections: (val: number) => void
  onEnsureQuestionCount?: (count: number) => void
}

export function MCOptionsConfig({
  options,
  isMultiple,
  maxSelections,
  questionCount,
  examReadonly,
  onAddOption,
  onRemoveOption,
  onUpdateOptionText,
  onUpdateMaxSelections,
  onEnsureQuestionCount,
}: MCOptionsConfigProps) {
  const multiSelectCount = isMultiple ? Math.max(2, maxSelections || 2) : 0

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold text-foreground">
          Danh sách lựa chọn
        </Label>
        {isMultiple && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Số đáp án được chọn:</span>
            <Input
              type="number"
              min={2}
              max={options.length || 5}
              value={maxSelections ?? 2}
              disabled={examReadonly}
              onChange={(e) => onUpdateMaxSelections(Number(e.target.value) || 2)}
              className="h-6 w-14 text-center font-mono text-xs"
            />
          </div>
        )}
      </div>

      {isMultiple && onEnsureQuestionCount && questionCount !== multiSelectCount && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 px-2.5 py-1.5 text-[11px] leading-snug text-amber-700 dark:text-amber-400">
          <span>
            Mỗi đáp án đúng là một câu hỏi: cần {multiSelectCount} câu, hiện có {questionCount}.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={examReadonly}
            onClick={() => onEnsureQuestionCount(multiSelectCount)}
            className="h-6 shrink-0 border-amber-500/40 px-2 text-[11px]"
          >
            {questionCount < multiSelectCount
              ? `Tạo đủ ${multiSelectCount} câu`
              : `Bớt còn ${multiSelectCount} câu`}
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {options.map((opt, oIdx) => (
          <div key={opt.id} className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold text-primary">
              {opt.id}
            </span>
            <Input
              value={opt.text}
              disabled={examReadonly}
              onChange={(e) => onUpdateOptionText(oIdx, e.target.value)}
              className="h-8 flex-1 text-xs"
              placeholder={`Nội dung lựa chọn ${opt.id}...`}
            />
            {!examReadonly && options.length > 2 && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Xóa lựa chọn ${opt.id}`}
                onClick={() => onRemoveOption(opt.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <IconTrash size={12} aria-hidden />
              </Button>
            )}
          </div>
        ))}
      </div>

      {!examReadonly && (
        <Button
          variant="outline"
          size="sm"
          onClick={onAddOption}
          className="h-7 w-fit gap-1 text-xs"
        >
          <IconPlus size={12} /> Thêm lựa chọn{" "}
          {String.fromCharCode(65 + options.length)}
        </Button>
      )}
    </div>
  )
}

interface OptionsPoolConfigProps {
  optionsPool: PoolItem[]
  allowChangeAnswer: boolean
  examReadonly: boolean
  onAddOptionsPoolItem: () => void
  onRemoveOptionsPoolItem: (index: number) => void
  onUpdateOptionsPoolItemText: (index: number, text: string) => void
  onToggleAllowChangeAnswer: (allowed: boolean) => void
}

export function OptionsPoolConfig({
  optionsPool,
  allowChangeAnswer,
  examReadonly,
  onAddOptionsPoolItem,
  onRemoveOptionsPoolItem,
  onUpdateOptionsPoolItemText,
  onToggleAllowChangeAnswer,
}: OptionsPoolConfigProps) {
  const allowChangeId = React.useId()
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Ngân hàng từ khóa</Label>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAddOptionsPoolItem}
            className="h-6 gap-1 text-xs"
          >
            <IconPlus size={11} /> Thêm từ
          </Button>
        )}
      </div>
      <div className="flex items-start gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-xs select-none">
        <Checkbox
          id={allowChangeId}
          checked={allowChangeAnswer}
          disabled={examReadonly}
          onCheckedChange={(checked) =>
            onToggleAllowChangeAnswer(checked === true)
          }
          className="mt-0.5"
        />
        <Label
          htmlFor={allowChangeId}
          className="flex cursor-pointer flex-col items-start gap-0.5 font-normal"
        >
          <span className="font-medium text-foreground">
            Cho phép chọn lại đáp án
          </span>
          <span className="text-[11px] text-muted-foreground">
            Khi tắt, học sinh chỉ chọn được một lần cho mỗi ô.
          </span>
        </Label>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {optionsPool.map((opt, oIdx) => (
          <div key={opt.id} className="flex items-center gap-1.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-[10px] font-bold text-primary">
              {opt.id}
            </span>
            <Input
              value={opt.text}
              disabled={examReadonly}
              onChange={(e) => onUpdateOptionsPoolItemText(oIdx, e.target.value)}
              className="h-7 flex-1 text-xs"
              placeholder="Từ / cụm từ..."
            />
            {!examReadonly && (
              <button
                type="button"
                onClick={() => onRemoveOptionsPoolItem(oIdx)}
                className="text-sm text-muted-foreground hover:text-destructive"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

interface LabellingLabelsConfigProps {
  labels: LabelItem[]
  examReadonly: boolean
  onAddLabel: () => void
  onRemoveLabel: (index: number) => void
  onUpdateLabelText: (index: number, label: string) => void
}

export function LabellingLabelsConfig({
  labels,
  examReadonly,
  onAddLabel,
  onRemoveLabel,
  onUpdateLabelText,
}: LabellingLabelsConfigProps) {
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Danh sách nhãn</Label>
        {!examReadonly && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAddLabel}
            className="h-6 gap-1 text-xs"
          >
            <IconPlus size={11} /> Thêm nhãn
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {labels.map((l, lIdx) => (
          <div
            key={l.id}
            className="flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-xs"
          >
            <span className="font-bold text-primary">{l.id}</span>
            <Input
              value={l.label}
              disabled={examReadonly}
              onChange={(e) => onUpdateLabelText(lIdx, e.target.value)}
              className="h-6 w-24 text-xs"
              placeholder="Tên vị trí..."
            />
            {!examReadonly && (
              <button
                type="button"
                onClick={() => onRemoveLabel(lIdx)}
                className="text-muted-foreground hover:text-destructive"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
