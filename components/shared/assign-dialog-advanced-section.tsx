"use client"

import * as React from "react"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react"

export interface AssignDialogAdvancedSectionProps {
  deadline: string
  onDeadlineChange: (value: string) => void
  unlimited: boolean
  onUnlimitedChange: (checked: boolean) => void
  advanced: boolean
  onAdvancedChange: (open: boolean) => void
  maxAttempts: string
  onMaxAttemptsChange: (value: string) => void
  shuffle: boolean
  onShuffleChange: (checked: boolean) => void
  showScores: boolean
  onShowScoresChange: (checked: boolean) => void
  submitting: boolean
}

export function AssignDialogAdvancedSection({
  deadline,
  onDeadlineChange,
  unlimited,
  onUnlimitedChange,
  advanced,
  onAdvancedChange,
  maxAttempts,
  onMaxAttemptsChange,
  shuffle,
  onShuffleChange,
  showScores,
  onShowScoresChange,
  submitting,
}: AssignDialogAdvancedSectionProps) {
  return (
    <div className="flex flex-col gap-4">
      <Field className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="assign-deadline-input" className="text-xs font-medium">
            Hạn nộp
          </FieldLabel>
          <label
            htmlFor="assign-unlimited-checkbox"
            className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground"
          >
            <Checkbox
              id="assign-unlimited-checkbox"
              checked={unlimited}
              onCheckedChange={(checked) => onUnlimitedChange(checked === true)}
              disabled={submitting}
            />
            <span>Không giới hạn</span>
          </label>
        </div>
        <Input
          id="assign-deadline-input"
          type="datetime-local"
          value={deadline}
          disabled={unlimited || submitting}
          onChange={(e) => onDeadlineChange(e.target.value)}
          className="h-9 font-mono text-xs tabular-nums"
        />
      </Field>

      <Separator />

      <Collapsible open={advanced} onOpenChange={onAdvancedChange}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between text-xs font-semibold text-foreground transition-colors hover:text-primary"
          >
            <span>Tuỳ chọn nâng cao</span>
            {advanced ? <IconChevronUp size={15} /> : <IconChevronDown size={15} />}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent className="pt-3">
          <FieldGroup className="gap-3 rounded-lg border border-border bg-bg-subtle/60 p-3.5">
            <Field orientation="horizontal" className="justify-between">
              <FieldLabel htmlFor="assign-max-attempts" className="text-xs font-medium">
                Số lượt làm tối đa
              </FieldLabel>
              <Select
                value={maxAttempts}
                onValueChange={onMaxAttemptsChange}
                disabled={submitting}
              >
                <SelectTrigger id="assign-max-attempts" size="sm" className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => (
                      <SelectItem key={n} value={n}>
                        {n} lượt
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field orientation="horizontal">
              <Checkbox
                id="assign-shuffle-checkbox"
                checked={shuffle}
                onCheckedChange={(checked) => onShuffleChange(checked === true)}
                disabled={submitting}
              />
              <FieldLabel htmlFor="assign-shuffle-checkbox" className="text-xs font-normal">
                Trộn thứ tự câu hỏi
              </FieldLabel>
            </Field>

            <Field orientation="horizontal">
              <Checkbox
                id="assign-show-scores-checkbox"
                checked={showScores}
                onCheckedChange={(checked) => onShowScoresChange(checked === true)}
                disabled={submitting}
              />
              <FieldLabel htmlFor="assign-show-scores-checkbox" className="text-xs font-normal">
                Hiện điểm ngay sau khi nộp
              </FieldLabel>
            </Field>
          </FieldGroup>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
