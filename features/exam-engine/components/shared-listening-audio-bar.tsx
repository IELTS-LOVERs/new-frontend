"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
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
  IconPlayerPause,
  IconPlayerPlay,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react"
import {
  PRACTICE_PLAYBACK_RATES,
  useExamAudioPlayer,
  type ExamAudioMode,
} from "@/features/exam-engine/hooks/use-audio-player"
import { formatDuration } from "@/lib/format"
import type { MediaItem } from "@/lib/api/types"
import { getExamThemeClass, useExamSessionStore } from "@/stores/exam-session.store"

export interface SharedListeningAudioBarProps {
  audioMedia: MediaItem | null | undefined
  /** `practice` allows play/pause/seek/rate; `exam` auto-plays once like IELTS test day. */
  audioMode?: ExamAudioMode
  /** Scope for playback memory (e.g. attemptId or `${attemptId}:review`). */
  audioScope?: string
  /** Optional fallback title when `audioMedia.originalName` is missing. */
  fallbackTitle?: string
  /** Optional suffix appended to `audioScope` for playback memory key (defaults to `":shared-listening"`). */
  scopeSuffix?: string
  /** Optional autoplay override (used when advancing between sequential parts). */
  autoplayOverride?: boolean
  /** Optional callback invoked when track ends naturally. */
  onTrackEnded?: () => void
  /** Mốc kết thúc phần Intro (giây) để hiện nút Skip Intro trong chế độ practice. */
  introEndSeconds?: number | null
  /** Optional header badge/pills rendered above track title. */
  trackBadge?: React.ReactNode
  /** Optional class override (e.g. inside review pane). */
  className?: string
}

/**
 * Single continuous audio bar for Listening exams whose audio spans all 4 parts.
 * Mounted above `<ListeningSection>` so switching Part 1..4 never unmounts or
 * restarts the underlying audio element.
 */
export function SharedListeningAudioBar({
  audioMedia,
  audioMode = "exam",
  audioScope,
  fallbackTitle = "Audio chung toàn bài Listening",
  scopeSuffix = ":shared-listening",
  autoplayOverride,
  onTrackEnded,
  introEndSeconds,
  trackBadge,
  className,
}: SharedListeningAudioBarProps) {
  const isPractice = audioMode === "practice"
  const uiTheme = useExamSessionStore((s) => s.ui.theme)
  const themeClass = getExamThemeClass(uiTheme)
  const resolvedScope = audioScope
    ? scopeSuffix
      ? `${audioScope}${scopeSuffix}`
      : audioScope
    : undefined
  const audio = useExamAudioPlayer(audioMedia?.url ?? null, {
    mode: audioMode,
    autoplay: autoplayOverride ?? !isPractice,
    scope: resolvedScope,
    mediaId: audioMedia?.id,
    onEnded: onTrackEnded,
  })

  if (!audioMedia?.url) return null

  const progressPercent =
    audio.duration > 0 ? (audio.position / audio.duration) * 100 : 0
  const showSkipIntro =
    isPractice &&
    typeof introEndSeconds === "number" &&
    introEndSeconds > 0 &&
    audio.position < introEndSeconds
  const availableRates = audio.supportedRates ?? PRACTICE_PLAYBACK_RATES

  return (
    <div
      className={cn(
        "z-20 flex shrink-0 flex-col gap-1.5 border-b border-border bg-card/95 px-3 py-2 sm:flex-row sm:items-center sm:gap-4 sm:px-8 sm:py-3",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        {isPractice && (
          <div className="order-2 flex shrink-0 flex-wrap items-center gap-1.5 sm:order-1">
            <button
              type="button"
              onClick={() => audio.seek(audio.position - 5)}
              disabled={audio.error !== null}
              aria-label="Tua lùi 5 giây"
              title="Tua lùi 5 giây"
              className="flex h-9 min-w-9 items-center justify-center rounded-md border border-border bg-surface px-2 font-mono text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-muted disabled:opacity-40 sm:h-8"
            >
              -5s
            </button>

            <button
              type="button"
              onClick={audio.togglePlay}
              disabled={audio.error !== null}
              aria-label={audio.isPlaying ? "Tạm dừng" : "Phát"}
              title={audio.isPlaying ? "Tạm dừng" : "Phát"}
              className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {audio.isPlaying ? <IconPlayerPause size={16} /> : <IconPlayerPlay size={16} />}
            </button>

            <button
              type="button"
              onClick={() => audio.seek(audio.position + 5)}
              disabled={audio.error !== null}
              aria-label="Tua tới 5 giây"
              title="Tua tới 5 giây"
              className="flex h-9 min-w-9 items-center justify-center rounded-md border border-border bg-surface px-2 font-mono text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-muted disabled:opacity-40 sm:h-8"
            >
              +5s
            </button>

            {showSkipIntro && (
              <button
                type="button"
                onClick={() => audio.seek(introEndSeconds)}
                disabled={audio.error !== null}
                aria-label="Skip Intro"
                title={`Bỏ qua phần mở đầu (tới ${formatDuration(introEndSeconds)})`}
                className="flex h-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40 sm:h-8"
              >
                Skip Intro
              </button>
            )}

            <Select
              value={String(audio.rate)}
              onValueChange={(value) => audio.setRate(Number(value))}
              disabled={audio.error !== null}
            >
              <SelectTrigger
                size="sm"
                aria-label="Tốc độ phát"
                title="Tốc độ phát"
                className={cn(
                  "h-9! rounded-md bg-surface px-2 font-mono text-xs font-semibold tabular-nums sm:h-8!",
                  audio.rate === 1
                    ? "text-muted-foreground"
                    : "border-primary/50 text-primary"
                )}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={themeClass}>
                <SelectGroup>
                  {availableRates.map((value) => (
                    <SelectItem
                      key={value}
                      value={String(value)}
                      className="font-mono text-xs tabular-nums"
                    >
                      {value}×
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="order-1 min-w-0 flex-1 space-y-1 sm:order-2">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  audio.error
                    ? "bg-destructive"
                    : audio.isPlaying
                      ? "bg-[var(--success)]"
                      : "bg-muted-foreground/40"
                )}
              />
              <span className="truncate text-xs font-medium text-foreground">
                {trackBadge}
                {audioMedia.originalName || fallbackTitle}
              </span>
            </span>
            <span className="shrink-0">
              {formatDuration(Math.floor(audio.position))} /{" "}
              {formatDuration(Math.floor(audio.duration))}
            </span>
          </div>

          {isPractice ? (
            <input
              type="range"
              min={0}
              max={audio.duration > 0 ? audio.duration : 0}
              step={0.1}
              value={Math.min(audio.position, audio.duration || 0)}
              onChange={(e) => audio.seek(Number(e.target.value))}
              disabled={audio.duration <= 0 || audio.error !== null}
              aria-label="Tua audio"
              className="h-8 w-full cursor-pointer touch-none accent-primary disabled:cursor-not-allowed sm:h-6"
            />
          ) : (
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 text-xs text-muted-foreground empty:hidden sm:gap-3 sm:pl-4">
        {audio.error && (
          <Button
            variant="outline"
            size="sm"
            onClick={audio.retry}
            className="h-7 text-xs"
          >
            Thử lại
          </Button>
        )}

        <div className="hidden items-center gap-1.5 [@media(pointer:fine)]:flex">
          <button
            type="button"
            onClick={audio.toggleMute}
            aria-label={audio.isMuted ? "Bật âm thanh" : "Tắt tiếng"}
            title={audio.isMuted ? "Bật âm thanh" : "Tắt tiếng"}
            className="flex size-8 items-center justify-center rounded-md transition-colors hover:bg-muted hover:text-foreground"
          >
            {audio.isMuted || !audio.volumeControlSupported ? (
              <IconVolumeOff size={16} className={audio.isMuted ? "text-destructive" : ""} />
            ) : (
              <IconVolume size={16} />
            )}
          </button>

          {audio.volumeControlSupported ? (
            <>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={audio.isMuted ? 0 : Math.round(audio.volume * 100)}
                onChange={(e) => audio.setVolume(Number(e.target.value) / 100)}
                aria-label="Điều chỉnh âm lượng"
                title="Điều chỉnh âm lượng"
                className="h-6 w-24 cursor-pointer touch-none accent-primary sm:w-28"
              />
              <span className="w-9 shrink-0 text-right font-mono text-xs">
                {audio.isMuted ? "0%" : `${Math.round(audio.volume * 100)}%`}
              </span>
            </>
          ) : (
            <span className="text-[11px] leading-tight text-muted-foreground">
              Dùng phím âm lượng
              <br className="sm:hidden" /> của thiết bị
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export interface SequentialListeningTrack {
  part: number
  title: string
  audio: MediaItem
}

/**
 * Exam-mode sequential Listening player: plays Part 1 → Part 4 continuously
 * without restarting when the candidate navigates across different Parts.
 */
export function SequentialListeningAudioBar({
  tracks,
  audioScope,
  className,
}: {
  tracks: SequentialListeningTrack[]
  audioScope?: string
  className?: string
}) {
  const [trackIndex, setTrackIndex] = React.useState(0)
  const safeIndex = Math.min(trackIndex, Math.max(0, tracks.length - 1))
  const current = tracks[safeIndex]

  if (!current?.audio?.url) return null

  return (
    <SharedListeningAudioBar
      key={`${current.part}-${current.audio.id}`}
      audioMedia={current.audio}
      audioMode="exam"
      audioScope={audioScope}
      scopeSuffix={`:seq-part-${current.part}`}
      fallbackTitle={current.title || `Listening Part ${current.part}`}
      autoplayOverride
      onTrackEnded={() => {
        setTrackIndex((prev) => (prev + 1 < tracks.length ? prev + 1 : prev))
      }}
      trackBadge={
        <span className="mr-2 inline-flex items-center rounded bg-primary-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary tabular-nums">
          Part {current.part} · {safeIndex + 1}/{tracks.length}
        </span>
      }
      className={className}
    />
  )
}
