"use client"

import * as React from "react"
import { IconArrowRight, IconDeviceFloppy } from "@tabler/icons-react"
import { roundIeltsBand } from "@/app/teacher/grading/[attemptId]/grading-helpers"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export interface SpeakingCriteriaDraft {
  fc: number | null
  lr: number | null
  gra: number | null
  p: number | null
}

export interface SpeakingRubricSubmitPayload {
  criteria: { fc: number; lr: number; gra: number; p: number }
  overallBand: number
  notes: string
  nextFocus: string
}

export interface SpeakingRubricPanelProps {
  initialCriteria?: SpeakingCriteriaDraft
  initialNotes?: string
  initialNextFocus?: string
  hasNext?: boolean
  isPending?: boolean
  readOnly?: boolean
  onSave: (payload: SpeakingRubricSubmitPayload, goNext: boolean) => void
}

const BAND_STEP_OPTIONS = Array.from({ length: 19 }, (_, idx) => (idx * 0.5).toFixed(1))

const CRITERION_DEFS: Array<{
  key: keyof SpeakingCriteriaDraft
  code: string
  label: string
}> = [
  { key: "fc", code: "FC", label: "Fluency & Coherence (Độ trôi chảy & mạch lạc)" },
  { key: "lr", code: "LR", label: "Lexical Resource (Vốn từ vựng)" },
  { key: "gra", code: "GRA", label: "Grammatical Range & Accuracy (Ngữ pháp)" },
  { key: "p", code: "P", label: "Pronunciation (Phát âm)" },
]

export function computeSpeakingOverall(criteria: SpeakingCriteriaDraft): number | null {
  const { fc, lr, gra, p } = criteria
  if (fc === null || lr === null || gra === null || p === null) return null
  if (![fc, lr, gra, p].every((v) => Number.isFinite(v))) return null
  return roundIeltsBand((fc + lr + gra + p) / 4)
}

export function SpeakingRubricPanel({
  initialCriteria = { fc: null, lr: null, gra: null, p: null },
  initialNotes = "",
  initialNextFocus = "",
  hasNext = false,
  isPending = false,
  readOnly = false,
  onSave,
}: SpeakingRubricPanelProps) {
  const [criteria, setCriteria] = React.useState<SpeakingCriteriaDraft>(initialCriteria)
  const [notes, setNotes] = React.useState(initialNotes)
  const [nextFocus, setNextFocus] = React.useState(initialNextFocus)

  const overallBand = computeSpeakingOverall(criteria)
  const canSave = overallBand !== null && !isPending && !readOnly

  const handleSubmit = (goNext: boolean) => {
    if (
      overallBand === null ||
      criteria.fc === null ||
      criteria.lr === null ||
      criteria.gra === null ||
      criteria.p === null
    ) {
      return
    }
    onSave(
      {
        criteria: {
          fc: criteria.fc,
          lr: criteria.lr,
          gra: criteria.gra,
          p: criteria.p,
        },
        overallBand,
        notes: notes.trim(),
        nextFocus: nextFocus.trim(),
      },
      goNext
    )
  }

  return (
    <Card className="rounded-xl border border-border bg-surface">
      <CardHeader className="border-b border-border/70 pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="font-heading text-base font-bold text-foreground">
            Bảng điểm Speaking (IELTS)
          </CardTitle>
          <div className="rounded-lg border border-primary/25 bg-primary-soft px-3 py-1.5 text-right">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-primary">
              Overall Band
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-primary">
              {overallBand !== null ? overallBand.toFixed(1) : "—"}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CRITERION_DEFS.map((def) => {
            const val = criteria[def.key]
            const selectId = `speaking-criterion-${def.key}`
            return (
              <div key={def.key} className="space-y-1.5">
                <Label htmlFor={selectId} className="text-xs font-semibold text-foreground">
                  <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    {def.code}
                  </span>
                  {def.label}
                </Label>
                <Select
                  value={val !== null ? val.toFixed(1) : ""}
                  onValueChange={(next) => {
                    const parsed = Number(next)
                    setCriteria((prev) => ({
                      ...prev,
                      [def.key]: Number.isFinite(parsed) ? parsed : null,
                    }))
                  }}
                  disabled={readOnly}
                >
                  <SelectTrigger id={selectId} className="w-full font-mono tabular-nums">
                    <SelectValue placeholder="Chọn band (0.0 – 9.0)" />
                  </SelectTrigger>
                  <SelectContent>
                    {BAND_STEP_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt} className="font-mono tabular-nums">
                        Band {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )
          })}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="speaking-general-notes" className="text-xs font-semibold text-foreground">
            Nhận xét tổng quan
          </Label>
          <Textarea
            id="speaking-general-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={readOnly}
            rows={4}
            placeholder="Đánh giá tổng quan về độ trôi chảy, từ vựng, ngữ pháp và phát âm..."
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="speaking-next-focus" className="text-xs font-semibold text-foreground">
            Trọng tâm cần cải thiện
          </Label>
          <Textarea
            id="speaking-next-focus"
            value={nextFocus}
            onChange={(e) => setNextFocus(e.target.value)}
            disabled={readOnly}
            rows={2}
            placeholder="Ví dụ: Mở rộng câu trả lời Part 3 bằng ví dụ cụ thể..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={!canSave}
            onClick={() => handleSubmit(false)}
          >
            <IconDeviceFloppy data-icon="inline-start" aria-hidden />
            <span>{isPending ? "Đang lưu..." : "Lưu điểm"}</span>
          </Button>
          {hasNext && (
            <Button type="button" disabled={!canSave} onClick={() => handleSubmit(true)}>
              <span>Lưu &amp; bài tiếp theo</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
