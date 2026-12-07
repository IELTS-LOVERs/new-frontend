"use client"

import * as React from "react"
import { IconCalculator, IconChevronDown, IconRotateClockwise } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  BAND_OPTIONS,
  computeCriterionBand,
  EMPTY_CRITERION_SCORES,
  type CriterionScores,
} from "../grading-helpers"

export interface CriterionCalculatorProps {
  taskNumber: 1 | 2
  criteria?: CriterionScores
  onCriteriaChange: (scores: CriterionScores, band: string | null) => void
  disabled?: boolean
}

export function CriterionCalculator({
  taskNumber,
  criteria = EMPTY_CRITERION_SCORES,
  onCriteriaChange,
  disabled = false,
}: CriterionCalculatorProps) {
  const [open, setOpen] = React.useState(false)

  const computedBand = React.useMemo(() => computeCriterionBand(criteria), [criteria])
  const firstCriterionCode = taskNumber === 1 ? "TA" : "TR"
  const firstCriterionName = taskNumber === 1 ? "Task Achievement" : "Task Response"

  const updateCriterion = (key: keyof CriterionScores, value: string) => {
    const next = { ...criteria, [key]: value }
    onCriteriaChange(next, computeCriterionBand(next))
  }

  const fields: Array<{ key: keyof CriterionScores; code: string; label: string }> = [
    { key: "taskAchievement", code: firstCriterionCode, label: firstCriterionName },
    { key: "coherence", code: "CC", label: "Coherence & Cohesion" },
    { key: "lexical", code: "LR", label: "Lexical Resource" },
    { key: "grammar", code: "GRA", label: "Grammatical Range" },
  ]

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-2.5 py-1.5">
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 flex-1 justify-between px-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <span className="flex items-center gap-1.5">
              <IconCalculator className="size-3.5 text-primary" aria-hidden />
              <span>Tính theo 4 tiêu chí ({firstCriterionCode}, CC, LR, GRA)</span>
            </span>
            <IconChevronDown
              className={cn("size-3.5 transition-transform", open && "rotate-180")}
              aria-hidden
            />
          </Button>
        </CollapsibleTrigger>
        {computedBand && (
          <Badge variant="secondary" className="font-sans text-[11px] tabular-nums">
            TB {computedBand}
          </Badge>
        )}
      </div>

      <CollapsibleContent className="pt-2.5">
        <div className="flex flex-col gap-2.5 rounded-md border border-border bg-muted/20 p-3">
          <FieldGroup className="grid grid-cols-2 gap-2.5">
            {fields.map((f) => {
              const selectId = `task-${taskNumber}-${f.key}`
              return (
                <Field key={f.key} className="gap-1">
                  <FieldLabel htmlFor={selectId} className="text-[11px] text-muted-foreground">
                    <span className="font-sans font-semibold text-foreground">{f.code}</span>
                    <span className="truncate">· {f.label}</span>
                  </FieldLabel>
                  <Select
                    value={criteria[f.key]}
                    onValueChange={(val) => updateCriterion(f.key, val)}
                    disabled={disabled}
                  >
                    <SelectTrigger id={selectId} size="sm" aria-label={`Task ${taskNumber} ${f.code}`} disabled={disabled}>
                      <SelectValue placeholder="Chọn" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {BAND_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt} className="font-sans text-xs tabular-nums">
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              )
            })}
          </FieldGroup>

          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-[11px] text-muted-foreground">
              {computedBand
                ? `Trung bình làm tròn 0.5: Band ${computedBand}`
                : "Chọn đủ 4 tiêu chí để tự tính band task"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onCriteriaChange(EMPTY_CRITERION_SCORES, null)}
              className="h-7 px-2 text-[11px]"
            >
              <IconRotateClockwise data-icon="inline-start" aria-hidden />
              <span>Đặt lại</span>
            </Button>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
