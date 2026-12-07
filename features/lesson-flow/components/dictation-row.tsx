"use client"

import * as React from "react"
import { IconPlayerPlay, IconVolume } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDuration } from "@/lib/format"
import type {
  CandidateDictationSegment,
  LessonCheckResultItem,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

const PLACEHOLDER_REGEX = /\{\{([a-zA-Z0-9_-]+)\}\}/g

type ClozeToken =
  | { type: "text"; value: string }
  | { type: "blank"; key: string }

function parseClozeTokens(clozeText: string): ClozeToken[] {
  const tokens: ClozeToken[] = []
  let lastIndex = 0
  const regex = new RegExp(PLACEHOLDER_REGEX.source, "g")
  let match: RegExpExecArray | null = regex.exec(clozeText)

  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: clozeText.slice(lastIndex, match.index) })
    }
    tokens.push({ type: "blank", key: match[1] })
    lastIndex = match.index + match[0].length
    match = regex.exec(clozeText)
  }

  if (lastIndex < clozeText.length) {
    tokens.push({ type: "text", value: clozeText.slice(lastIndex) })
  }

  return tokens
}

export interface DictationRowProps {
  segment: CandidateDictationSegment
  answers: Record<string, string>
  resultsByKey?: Record<string, LessonCheckResultItem>
  isActive: boolean
  isPlaying?: boolean
  disabled?: boolean
  onAnswerChange: (answerKey: string, value: string) => void
  onPlaySegment: (segment: CandidateDictationSegment) => void
  onReplayCurrent?: () => void
  onFocusBlank?: (answerKey: string) => void
}

export function DictationRow({
  segment,
  answers,
  resultsByKey,
  isActive,
  isPlaying = false,
  disabled = false,
  onAnswerChange,
  onPlaySegment,
  onReplayCurrent,
  onFocusBlank,
}: DictationRowProps) {
  const tokens = React.useMemo(
    () => parseClozeTokens(segment.clozeText),
    [segment.clozeText]
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.code === "Space") {
      e.preventDefault()
      if (onReplayCurrent) {
        onReplayCurrent()
      } else {
        onPlaySegment(segment)
      }
    }
  }

  const wrongBlanks = React.useMemo(() => {
    const out: Array<{ key: string; acceptedAnswers: string[] }> = []
    for (const blankKey of segment.blankKeys) {
      const fullKey = `${segment.id}:${blankKey}`
      const res = resultsByKey?.[fullKey]
      if (res && !res.isCorrect && res.acceptedAnswers.length > 0) {
        out.push({ key: blankKey, acceptedAnswers: res.acceptedAnswers })
      }
    }
    return out
  }, [segment.blankKeys, segment.id, resultsByKey])

  return (
    <div
      data-segment-id={segment.id}
      onClick={() => onPlaySegment(segment)}
      className={cn(
        "group flex cursor-pointer flex-col gap-2.5 rounded-lg border border-border bg-surface p-4 transition-colors hover:bg-item-hover/50",
        isActive && "border-l-4 border-l-primary bg-primary-soft/20"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
            #{segment.order}
          </span>
          {segment.speaker && (
            <Badge variant="categoryBlue">{segment.speaker}</Badge>
          )}
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {formatDuration(Math.floor(segment.startSec))} –{" "}
            {formatDuration(Math.floor(segment.endSec))}
          </span>
        </div>

        <Button
          type="button"
          variant={isActive && isPlaying ? "default" : "outline"}
          size="sm"
          aria-label={`Nghe đoạn ${segment.order}`}
          onClick={(e) => {
            e.stopPropagation()
            onPlaySegment(segment)
          }}
          className="h-8 gap-1.5 text-xs"
        >
          {isActive && isPlaying ? (
            <IconVolume size={14} aria-hidden />
          ) : (
            <IconPlayerPlay size={14} aria-hidden />
          )}
          <span>{isActive && isPlaying ? "Đang phát" : "Nghe đoạn"}</span>
        </Button>
      </div>

      <div className="text-sm leading-loose text-foreground sm:text-base">
        {tokens.map((token, idx) => {
          if (token.type === "text") {
            return <React.Fragment key={idx}>{token.value}</React.Fragment>
          }

          const answerKey = `${segment.id}:${token.key}`
          const value = answers[answerKey] ?? ""
          const result = resultsByKey?.[answerKey]
          const status = result
            ? result.isCorrect
              ? "correct"
              : "wrong"
            : undefined
          const widthCh = Math.max(10, Math.min(24, value.length + 4))

          return (
            <span
              key={answerKey}
              className="mx-1 inline-flex flex-col align-baseline"
            >
              <input
                type="text"
                aria-label={`Đoạn ${segment.order} chỗ trống ${token.key}`}
                data-blank-key={answerKey}
                data-status={status}
                value={value}
                disabled={disabled}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                style={{ width: `${widthCh}ch` }}
                onClick={(e) => e.stopPropagation()}
                onFocus={() => onFocusBlank?.(answerKey)}
                onChange={(e) => onAnswerChange(answerKey, e.target.value)}
                onKeyDown={handleKeyDown}
                className={cn(
                  "min-h-11 rounded-md border border-input bg-surface px-2.5 py-1 font-serif text-sm text-foreground transition-colors outline-none focus:border-primary focus:ring-2 focus:ring-ring-focus sm:min-h-9",
                  status === "correct" &&
                    "border-[var(--status-success)] bg-[var(--status-success-muted)] text-[var(--status-success-foreground)]",
                  status === "wrong" &&
                    "border-[var(--status-error)] bg-[var(--status-error-muted)] text-[var(--status-error-foreground)]"
                )}
              />
            </span>
          )
        })}
      </div>

      {wrongBlanks.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border border-[var(--status-error)]/30 bg-[var(--status-error-muted)]/40 px-3 py-2 text-xs">
          {wrongBlanks.map((wb) => (
            <span key={wb.key} className="text-[var(--status-error-foreground)]">
              <span className="font-mono font-semibold">[{wb.key}]</span> Đáp án:{" "}
              <strong className="font-semibold">
                {wb.acceptedAnswers.join(" / ")}
              </strong>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
