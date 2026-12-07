"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconPlayerPlay,
  IconRotateClockwise,
  IconVolume,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type {
  AiSpeakingQuestionFeedback,
  ExamKind,
  StructuredAudioIssue,
  TranscriptSegment,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

type TranscriptFilterTab = "all" | "fluency" | "vocab_grammar"

const FILLER_REGEX = /\b(um+|uh+|erm+|er|ah+|hmm+|you know|i mean|sort of|kind of)\b/gi

const AUDIO_ISSUE_LABELS: Record<StructuredAudioIssue["issueType"], string> = {
  intonation: "Ngữ điệu",
  word_stress: "Trọng âm từ",
  sentence_stress: "Trọng âm câu",
  ending_sound: "Âm cuối",
  connected_speech: "Nối âm",
  clarity: "Độ rõ âm",
}

const CONTENT_ISSUE_LABELS: Record<string, string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  coherence: "Mạch lạc",
  relevance: "Trọng tâm",
}

function binarySearchSegment(
  segments: readonly TranscriptSegment[],
  timeSec: number
): number {
  let lo = 0
  let hi = segments.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const seg = segments[mid]
    if (timeSec >= seg.start && timeSec <= seg.end) {
      return mid
    }
    if (timeSec < seg.start) {
      hi = mid - 1
    } else {
      lo = mid + 1
    }
  }
  return -1
}

function normalizeAudioIssues(
  issues: AiSpeakingQuestionFeedback["prosody"]["audioIssues"]
): StructuredAudioIssue[] {
  return (issues ?? []).map((item) =>
    typeof item === "string"
      ? {
          quote: "",
          issueType: "clarity",
          explanationVi: item,
          tipVi: "",
        }
      : item
  )
}

function renderAnnotatedText(
  text: string,
  highlightFillers: boolean
): React.ReactNode {
  if (!highlightFillers) return text
  const parts = text.split(FILLER_REGEX)
  if (parts.length <= 1) return text

  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span
          key={`filler-${idx}`}
          className="underline decoration-[var(--status-warning)] decoration-2 underline-offset-4 font-medium"
          title="Từ đệm (filler)"
        >
          {part}
        </span>
      )
    }
    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>
  })
}

export interface SpeakingTranscriptPlayerProps {
  question: AiSpeakingQuestionFeedback
  audioUrl?: string | null
  examKind?: ExamKind
  examId?: string
  className?: string
}

export function SpeakingTranscriptPlayer({
  question,
  audioUrl,
  examKind,
  examId,
  className,
}: SpeakingTranscriptPlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const [filterTab, setFilterTab] = React.useState<TranscriptFilterTab>("all")
  const [activeSegIndex, setActiveSegIndex] = React.useState<number>(-1)

  const segments = React.useMemo<TranscriptSegment[]>(() => {
    if (question.transcript.segments?.length > 0) {
      return question.transcript.segments
    }
    if (question.transcript.text?.trim()) {
      return [
        {
          start: 0,
          end: Math.max(1, question.metrics.speakingSec || 1),
          text: question.transcript.text,
        },
      ]
    }
    return []
  }, [question.transcript, question.metrics.speakingSec])

  const structuredAudioIssues = React.useMemo(
    () => normalizeAudioIssues(question.prosody.audioIssues),
    [question.prosody.audioIssues]
  )

  const contentIssues = question.issues ?? []
  const longPauses = question.metrics.longPauses ?? []
  const totalIssuesCount =
    structuredAudioIssues.length +
    contentIssues.length +
    longPauses.length +
    question.metrics.fillers.total

  const showFluencyDetails = filterTab === "all" || filterTab === "fluency"
  const showContentDetails = filterTab === "all" || filterTab === "vocab_grammar"

  const handleSegmentClick = (seg: TranscriptSegment, idx: number) => {
    setActiveSegIndex(idx)
    const audio = audioRef.current
    if (audio) {
      audio.currentTime = seg.start
      void audio.play().catch(() => {})
    }
  }

  const handleTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio) return
    const idx = binarySearchSegment(segments, audio.currentTime)
    if (idx !== activeSegIndex) {
      setActiveSegIndex(idx)
    }
  }

  return (
    <div className={cn("flex flex-col gap-3.5", className)}>
      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Lọc lỗi trong transcript"
        className="flex w-full flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/60 p-1"
      >
        {(
          [
            { value: "all", label: `Tất cả (${totalIssuesCount})` },
            { value: "fluency", label: "Trôi chảy, Ngữ điệu & Phát âm" },
            { value: "vocab_grammar", label: "Từ vựng & Ngữ pháp" },
          ] as const
        ).map((tab) => {
          const active = filterTab === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterTab(tab.value)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors tabular-nums",
                active
                  ? "border border-border bg-surface font-semibold text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Audio Bar + Practice Retry */}
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle/45 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <IconVolume className="size-4 text-primary" aria-hidden />
            Bản ghi âm câu trả lời
          </span>
          {examKind === "practice" && examId && (
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" asChild>
              <Link href={`/exam/start/practice/${examId}`}>
                <IconRotateClockwise className="size-3.5" aria-hidden />
                <span>Luyện lại đề này</span>
              </Link>
            </Button>
          )}
        </div>

        <audio
          ref={audioRef}
          controls
          src={audioUrl ?? undefined}
          onTimeUpdate={handleTimeUpdate}
          className="h-9 w-full"
        />
      </div>

      {/* Synced Transcript Paragraph */}
      <div className="rounded-lg border border-border bg-surface p-3.5">
        <p className="mb-2 text-[11px] font-medium text-muted-foreground">
          Bấm vào từng câu để nghe lại đúng thời điểm tương ứng:
        </p>

        {segments.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Chưa có nội dung transcript cho câu trả lời này.
          </p>
        ) : (
          <div className="flex flex-wrap items-baseline gap-1.5 text-sm leading-relaxed text-foreground">
            {segments.map((seg, idx) => {
              const isActive = activeSegIndex === idx
              const nextSeg = segments[idx + 1]
              const pauseAfter = showFluencyDetails
                ? longPauses.find(
                    (p) =>
                      p.start >= seg.end - 0.3 &&
                      (!nextSeg || p.end <= nextSeg.start + 0.3)
                  )
                : undefined

              return (
                <React.Fragment key={`seg-${idx}-${seg.start}`}>
                  <button
                    type="button"
                    onClick={() => handleSegmentClick(seg, idx)}
                    className={cn(
                      "inline rounded-md px-1.5 py-0.5 text-left transition-colors hover:bg-item-hover",
                      isActive && "bg-[var(--primary-soft)] font-medium text-foreground"
                    )}
                  >
                    <IconPlayerPlay
                      className="mr-1 inline size-3 text-primary/75"
                      aria-hidden
                    />
                    {renderAnnotatedText(seg.text, showFluencyDetails)}
                  </button>

                  {pauseAfter && (
                    <Badge
                      variant="warning"
                      className="font-mono text-[10px] tabular-nums"
                      title="Khoảng lặng dài ≥ 2 giây"
                    >
                      ⏸ {pauseAfter.durationSec.toFixed(1)}s
                    </Badge>
                  )}
                </React.Fragment>
              )
            })}
          </div>
        )}
      </div>

      {/* Prosody Summary + Audio Issues */}
      {showFluencyDetails && (
        <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-bg-subtle/40 p-3 text-xs">
          <span className="font-semibold text-foreground">
            Ngữ điệu · Trọng âm · Âm cuối
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-surface p-2.5">
              <p className="font-medium text-foreground">Ngữ điệu</p>
              <p className="mt-0.5 text-muted-foreground">
                {question.prosody.intonationVi}
              </p>
            </div>
            <div className="rounded-md border border-border bg-surface p-2.5">
              <p className="font-medium text-foreground">Trọng âm</p>
              <p className="mt-0.5 text-muted-foreground">
                {question.prosody.stressVi}
              </p>
            </div>
            <div className="rounded-md border border-border bg-surface p-2.5">
              <p className="font-medium text-foreground">Âm cuối</p>
              <p className="mt-0.5 text-muted-foreground">
                {question.prosody.endingSoundsVi}
              </p>
            </div>
            <div className="rounded-md border border-border bg-surface p-2.5">
              <p className="font-medium text-foreground">Nhịp nói</p>
              <p className="mt-0.5 text-muted-foreground">
                {question.prosody.rhythmVi}
              </p>
            </div>
          </div>

          {structuredAudioIssues.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="font-semibold text-foreground">
                Lỗi phát âm &amp; ngữ điệu cần chú ý:
              </span>
              {structuredAudioIssues.map((issue, idx) => (
                <div
                  key={`aud-iss-${idx}`}
                  className="flex flex-col gap-1 rounded-md border border-[var(--status-error)]/25 bg-[var(--status-error-muted)]/35 p-2.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="destructive" className="text-[10px]">
                      {AUDIO_ISSUE_LABELS[issue.issueType] ?? issue.issueType}
                    </Badge>
                    {issue.quote && (
                      <span className="font-mono text-[11px] font-semibold text-foreground">
                        “{issue.quote}”
                      </span>
                    )}
                    {typeof issue.startSec === "number" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (audioRef.current) {
                            audioRef.current.currentTime = issue.startSec!
                            void audioRef.current.play().catch(() => {})
                          }
                        }}
                        className="font-mono text-[11px] font-medium text-primary underline tabular-nums"
                      >
                        Nghe tại {Math.floor(issue.startSec / 60)}:
                        {String(Math.floor(issue.startSec % 60)).padStart(2, "0")}
                      </button>
                    )}
                  </div>
                  <p className="text-foreground">{issue.explanationVi}</p>
                  {issue.tipVi && (
                    <p className="text-[11px] text-muted-foreground">
                      <strong className="text-foreground">Mẹo sửa:</strong>{" "}
                      {issue.tipVi}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Vocabulary & Grammar Issues */}
      {showContentDetails && contentIssues.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3 text-xs">
          <span className="font-semibold text-foreground">
            Từ vựng &amp; Ngữ pháp cần cải thiện:
          </span>
          {contentIssues.map((issue, idx) => (
            <div
              key={`cnt-iss-${idx}`}
              className="flex flex-col gap-1 rounded-md border border-[var(--status-error)]/25 bg-[var(--status-error-muted)]/35 p-2.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="destructive" className="text-[10px]">
                  {CONTENT_ISSUE_LABELS[issue.category] ?? issue.category}
                </Badge>
                <span className="font-medium text-foreground line-through">
                  {issue.quote}
                </span>
                <span className="font-semibold text-[var(--status-success-foreground)]">
                  → {issue.better}
                </span>
              </div>
              <p className="text-muted-foreground">{issue.explanationVi}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
