"use client"

import * as React from "react"
import {
  IconBookmarkPlus,
  IconMicrophoneOff,
  IconPlayerPause,
  IconPlayerPlay,
  IconRewindBackward5,
  IconRewindForward5,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { CueCard } from "@/features/speaking/components/cue-card"
import type {
  SpeakingEvaluationMarker,
  SpeakingGradingPart,
  SpeakingGradingQuestionItem,
  SpeakingPerQuestionFeedback,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0))
  const mm = Math.floor(safe / 60)
  const ss = safe % 60
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
}

interface QuestionReviewCardProps {
  question: SpeakingGradingQuestionItem
  partNumber: number
  feedback?: SpeakingPerQuestionFeedback
  readOnly?: boolean
  onChange: (questionId: string, next: SpeakingPerQuestionFeedback) => void
}

function QuestionReviewCard({
  question,
  partNumber,
  feedback,
  readOnly = false,
  onChange,
}: QuestionReviewCardProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [playbackRate, setPlaybackRate] = React.useState<number>(1)
  const [currentSec, setCurrentSec] = React.useState(0)
  const [durationSec, setDurationSec] = React.useState(
    question.recording ? Math.round(question.recording.durationMs / 1000) : 0
  )
  const [markerNoteDraft, setMarkerNoteDraft] = React.useState("")

  const note = feedback?.note ?? ""
  const markers = feedback?.markers ?? []
  const speechMs = (question.recording?.speechActivity ?? []).reduce(
    (sum, seg) => sum + Math.max(0, seg.end - seg.start) * 1000,
    0
  )
  const speechPct =
    question.recording && question.recording.durationMs > 0
      ? Math.min(100, Math.round((speechMs / question.recording.durationMs) * 100))
      : null

  const togglePlay = () => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      void el.play()
    } else {
      el.pause()
    }
  }

  const seekRelative = (deltaSec: number) => {
    const el = audioRef.current
    if (!el) return
    const maxSec =
      Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Math.max(durationSec, 0)
    const next = Math.max(0, Math.min(maxSec || el.currentTime + Math.max(0, deltaSec), el.currentTime + deltaSec))
    el.currentTime = next
    setCurrentSec(next)
  }

  const seekToSec = (targetSec: number) => {
    const el = audioRef.current
    if (!el) return
    el.currentTime = Math.max(0, targetSec)
    setCurrentSec(Math.max(0, targetSec))
    void el.play()
  }

  const applyPlaybackRate = (rate: number) => {
    setPlaybackRate(rate)
    if (audioRef.current) {
      audioRef.current.playbackRate = rate
    }
  }

  const handleAddMarker = () => {
    const atSec = Math.max(0, Math.floor(currentSec))
    const nextMarkers: SpeakingEvaluationMarker[] = [
      ...markers,
      { atSec, note: markerNoteDraft.trim() || `Mốc ${formatMmSs(atSec)}` },
    ].sort((a, b) => a.atSec - b.atSec)

    onChange(question.questionId, {
      questionId: question.questionId,
      note,
      markers: nextMarkers,
    })
    setMarkerNoteDraft("")
  }

  const handleRemoveMarker = (idx: number) => {
    const nextMarkers = markers.filter((_, i) => i !== idx)
    onChange(question.questionId, {
      questionId: question.questionId,
      note,
      markers: nextMarkers,
    })
  }

  const handleNoteChange = (nextNote: string) => {
    onChange(question.questionId, {
      questionId: question.questionId,
      note: nextNote,
      markers,
    })
  }

  return (
    <Card className="rounded-xl border border-border bg-surface">
      <CardHeader className="border-b border-border/70 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="font-heading text-sm font-bold text-foreground">
            Part {partNumber} · Câu {question.questionNumber}
          </CardTitle>
          {speechPct !== null && (
            <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
              Tỷ lệ nói: {speechPct}%
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {question.cueCard || (question.bulletPoints?.length ?? 0) > 0 ? (
          <CueCard
            title="Cue Card"
            prompt={question.cueCard ?? question.prompt}
            promptDoc={question.promptDoc}
            bulletPoints={question.bulletPoints}
          />
        ) : (
          <div className="rounded-lg border border-border/80 bg-muted/30 p-3 text-sm text-foreground">
            {question.promptDoc ? (
              <RichDocView doc={question.promptDoc} />
            ) : (
              <RichText text={question.prompt} />
            )}
          </div>
        )}

        {question.recording?.url ? (
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
            <audio
              ref={audioRef}
              src={question.recording.url}
              preload="metadata"
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration
                if (Number.isFinite(dur) && dur > 0) setDurationSec(dur)
              }}
              onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="default"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Tạm dừng ghi âm" : "Phát ghi âm"}
                >
                  {isPlaying ? (
                    <IconPlayerPause className="size-4" aria-hidden />
                  ) : (
                    <IconPlayerPlay className="size-4" aria-hidden />
                  )}
                  <span>{isPlaying ? "Tạm dừng" : "Nghe bài"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => seekRelative(-5)}
                  aria-label="Tua lùi -5s"
                >
                  <IconRewindBackward5 className="size-4" aria-hidden />
                  <span>-5s</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => seekRelative(5)}
                  aria-label="Tua tới +5s"
                >
                  <IconRewindForward5 className="size-4" aria-hidden />
                  <span>+5s</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                  {formatMmSs(currentSec)} / {formatMmSs(durationSec)}
                </span>
                <div className="flex items-center gap-1 rounded-md border border-border bg-surface p-0.5">
                  {PLAYBACK_RATES.map((rate) => (
                    <Button
                      key={rate}
                      type="button"
                      size="sm"
                      variant={playbackRate === rate ? "secondary" : "ghost"}
                      className={cn("h-6 px-2 font-mono text-[11px] tabular-nums")}
                      onClick={() => applyPlaybackRate(rate)}
                    >
                      {rate}x
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {!readOnly && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={markerNoteDraft}
                  onChange={(e) => setMarkerNoteDraft(e.target.value)}
                  placeholder="Ghi chú mốc thời gian (tùy chọn)..."
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 shrink-0 text-xs"
                  onClick={handleAddMarker}
                >
                  <IconBookmarkPlus data-icon="inline-start" aria-hidden />
                  <span>Đánh dấu tại {formatMmSs(currentSec)}</span>
                </Button>
              </div>
            )}

            {markers.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Mốc nhận xét ({markers.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {markers.map((m, idx) => (
                    <div
                      key={`${m.atSec}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary-soft/60 px-2 py-1 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => seekToSec(m.atSec)}
                        className="font-mono font-semibold tabular-nums text-primary hover:underline"
                      >
                        {formatMmSs(m.atSec)}
                      </button>
                      <span className="text-foreground">{m.note}</span>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMarker(idx)}
                          aria-label={`Xoá mốc ${formatMmSs(m.atSec)}`}
                          className="ml-0.5 text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash className="size-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-3 py-3 text-xs text-muted-foreground">
            <IconMicrophoneOff className="size-4 shrink-0" aria-hidden />
            <span>Chưa có bản ghi âm cho câu hỏi này.</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label
            htmlFor={`question-note-${question.questionId}`}
            className="text-xs font-semibold text-foreground"
          >
            Nhận xét riêng câu {question.questionNumber}
          </Label>
          <Textarea
            id={`question-note-${question.questionId}`}
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            disabled={readOnly}
            rows={2}
            placeholder="Nhận xét về cách phát triển ý, từ vựng hoặc phát âm của câu này..."
          />
        </div>
      </CardContent>
    </Card>
  )
}

export interface SpeakingQuestionReviewProps {
  parts: SpeakingGradingPart[]
  feedbackByQuestion: Record<string, SpeakingPerQuestionFeedback>
  readOnly?: boolean
  onFeedbackChange: (questionId: string, next: SpeakingPerQuestionFeedback) => void
}

export function SpeakingQuestionReview({
  parts,
  feedbackByQuestion,
  readOnly = false,
  onFeedbackChange,
}: SpeakingQuestionReviewProps) {
  return (
    <div className="space-y-4">
      {parts.map((part) => (
        <section key={part.part} className="space-y-3">
          <div className="flex items-center justify-between border-b border-border/70 pb-1.5">
            <h2 className="font-heading text-sm font-bold text-foreground">
              {part.title || `Part ${part.part}`}
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {part.questions.length} câu hỏi
            </span>
          </div>
          {part.questions.map((question) => (
            <QuestionReviewCard
              key={question.questionId}
              question={question}
              partNumber={part.part}
              feedback={feedbackByQuestion[question.questionId]}
              readOnly={readOnly}
              onChange={onFeedbackChange}
            />
          ))}
        </section>
      ))}
    </div>
  )
}
