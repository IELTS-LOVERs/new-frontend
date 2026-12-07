"use client"

import * as React from "react"
import { IconClock, IconMicrophone } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import {
  loadSpeakingPart2Note,
  saveSpeakingPart2Note,
} from "@/features/exam-engine/lib/idb"
import { formatDuration } from "@/lib/format"

export interface Part2PrepPanelProps {
  attemptId: string
  questionId: string
  secondsLeft: number
  onStartSpeakingNow?: () => void
  readOnly?: boolean
}

export function Part2PrepPanel({
  attemptId,
  questionId,
  secondsLeft,
  onStartSpeakingNow,
  readOnly = false,
}: Part2PrepPanelProps) {
  const [note, setNote] = React.useState("")

  React.useEffect(() => {
    let active = true
    void loadSpeakingPart2Note(attemptId, questionId).then((saved) => {
      if (active && saved) setNote(saved)
    })
    return () => {
      active = false
    }
  }, [attemptId, questionId])

  const handleChange = (value: string) => {
    setNote(value)
    void saveSpeakingPart2Note(attemptId, questionId, value)
  }

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="border-b border-border pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <IconClock className="size-4 text-primary" aria-hidden />
            <span>Thời gian chuẩn bị (nháp ý chính)</span>
          </CardTitle>
          <span className="rounded-md bg-primary-soft px-3 py-1 font-mono text-xl font-bold text-primary tabular-nums">
            {formatDuration(secondsLeft)}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <Textarea
          aria-label="Ghi chú chuẩn bị Part 2"
          value={note}
          onChange={(e) => handleChange(e.target.value)}
          disabled={readOnly}
          rows={5}
          placeholder="Ghi nhanh từ khóa và các ý chính (chỉ lưu tạm trên máy để hỗ trợ bạn nói)..."
          className="resize-none rounded-lg bg-bg-subtle/40 text-sm"
        />

        {onStartSpeakingNow && !readOnly && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Hệ thống sẽ tự động bắt đầu thu âm khi hết giờ chuẩn bị.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={onStartSpeakingNow}
              className="shrink-0 font-semibold"
            >
              <IconMicrophone data-icon="inline-start" aria-hidden />
              Bắt đầu nói ngay
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
