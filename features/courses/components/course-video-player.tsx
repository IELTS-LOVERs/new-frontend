"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconExternalLink,
  IconGauge,
  IconPlayerPlay,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatVideoTimestamp, parseVideoEmbed } from "@/lib/video-embed"
import { cn } from "@/lib/utils"

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

export interface CourseVideoPlayerProps {
  slug: string
  lessonId?: string
  lessonTitle: string
  video: {
    provider: "youtube" | "vimeo"
    sourceUrl: string
    videoId: string
    durationSec: number | null
    completionThresholdPct: number
  } | null
  initialWatchedSec?: number
  isCompleted?: boolean
  canMarkCompleted?: boolean
  prevLessonId: string | null
  nextLessonId: string | null
  onSaveProgress: (payload: {
    watchedSec?: number
    videoCompleted?: boolean
    markCompleted?: boolean
  }) => void
  onTimeUpdate?: (currentSec: number) => void
  isSavingProgress?: boolean
  className?: string
}

export function CourseVideoPlayer({
  slug,
  lessonId,
  lessonTitle,
  video,
  initialWatchedSec = 0,
  isCompleted = false,
  canMarkCompleted = true,
  prevLessonId,
  nextLessonId,
  onSaveProgress,
  onTimeUpdate,
  isSavingProgress = false,
  className,
}: CourseVideoPlayerProps) {
  const videoSourceUrl = video?.sourceUrl
  const videoKey = `${lessonId ?? ""}::${videoSourceUrl ?? ""}`

  const iframeRef = React.useRef<HTMLIFrameElement | null>(null)
  const currentTimeRef = React.useRef<number>(initialWatchedSec)
  const lastSavedTimeRef = React.useRef<number>(initialWatchedSec)
  const endedRef = React.useRef(false)
  const [playbackRate, setPlaybackRate] = React.useState<string>("1")
  const [displaySec, setDisplaySec] = React.useState<number>(initialWatchedSec)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [frozenVideo, setFrozenVideo] = React.useState<{
    key: string
    startSec: number
  }>({
    key: videoKey,
    startSec: initialWatchedSec,
  })

  if (frozenVideo.key !== videoKey) {
    setFrozenVideo({ key: videoKey, startSec: initialWatchedSec })
    setDisplaySec(initialWatchedSec)
    setIsPlaying(false)
  }

  React.useEffect(() => {
    currentTimeRef.current = frozenVideo.startSec
    lastSavedTimeRef.current = frozenVideo.startSec
    endedRef.current = false
  }, [frozenVideo])

  const embedInfo = React.useMemo(() => {
    if (!videoSourceUrl) return null
    return parseVideoEmbed(videoSourceUrl)
  }, [videoSourceUrl])

  const embedSrc = React.useMemo(() => {
    if (!embedInfo) return null
    const startSec = Math.max(0, Math.floor(frozenVideo.startSec))
    if (embedInfo.provider === "youtube") {
      const url = new URL(embedInfo.embedUrl)
      if (startSec > 0) url.searchParams.set("start", String(startSec))
      return url.toString()
    }
    if (startSec > 0) {
      return `${embedInfo.embedUrl}#t=${startSec}s`
    }
    return embedInfo.embedUrl
  }, [embedInfo, frozenVideo.startSec])
  const embedOrigin = embedSrc ? new URL(embedSrc).origin : null

  const updateCurrentTime = React.useEffectEvent((time: unknown) => {
    if (typeof time !== "number" || !Number.isFinite(time) || time < 0) return
    currentTimeRef.current = time
    setDisplaySec(time)
    onTimeUpdate?.(time)
  })

  const saveProgress = React.useEffectEvent((ended = false) => {
    const watchedSec = Math.floor(currentTimeRef.current)
    const videoCompleted = ended && !endedRef.current
    if (watchedSec === lastSavedTimeRef.current && !videoCompleted) return
    lastSavedTimeRef.current = watchedSec
    if (videoCompleted) endedRef.current = true
    onSaveProgress({ watchedSec, ...(videoCompleted ? { videoCompleted: true } : {}) })
  })

  // Sync playback rate via IFrame postMessage API
  const applyPlaybackRate = React.useCallback(
    (rate: number) => {
      const win = iframeRef.current?.contentWindow
      if (!win || !embedInfo || !embedOrigin) return
      if (embedInfo.provider === "youtube") {
        win.postMessage(
          JSON.stringify({
            event: "command",
            func: "setPlaybackRate",
            args: [rate],
          }),
          embedOrigin
        )
      } else {
        win.postMessage(
          JSON.stringify({
            method: "setPlaybackRate",
            value: rate,
          }),
          embedOrigin
        )
      }
    },
    [embedInfo, embedOrigin]
  )

  const sendSubscribe = React.useCallback(() => {
    const win = iframeRef.current?.contentWindow
    if (!win || !embedInfo || !embedOrigin) return
    if (embedInfo.provider === "youtube") {
      win.postMessage(
        JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
        embedOrigin
      )
    } else {
      win.postMessage(JSON.stringify({ method: "addEventListener", value: "play" }), embedOrigin)
      win.postMessage(JSON.stringify({ method: "addEventListener", value: "pause" }), embedOrigin)
      win.postMessage(JSON.stringify({ method: "addEventListener", value: "ended" }), embedOrigin)
      win.postMessage(
        JSON.stringify({ method: "addEventListener", value: "timeupdate" }),
        embedOrigin
      )
    }
  }, [embedInfo, embedOrigin])

  // Listen to YouTube / Vimeo postMessage events for currentTime / state changes
  React.useEffect(() => {
    if (!embedInfo || !embedOrigin) return

    const handleMessage = (event: MessageEvent) => {
      const frameWindow = iframeRef.current?.contentWindow
      if (!frameWindow || event.source !== frameWindow || event.origin !== embedOrigin) return

      let msg: Record<string, unknown>
      try {
        msg = typeof event.data === "string" ? JSON.parse(event.data) : event.data
      } catch {
        return
      }
      if (typeof msg !== "object" || msg === null) return

      if (embedInfo.provider === "youtube") {
        if (msg.event === "infoDelivery" && typeof msg.info === "object" && msg.info !== null) {
          const info = msg.info as { currentTime?: unknown; playerState?: unknown }
          updateCurrentTime(info.currentTime)
          if (info.playerState === 1) {
            setIsPlaying(true)
          } else if (info.playerState === 2) {
            setIsPlaying(false)
            saveProgress()
          } else if (info.playerState === 0) {
            setIsPlaying(false)
            saveProgress(true)
          }
        }
      } else if (embedInfo.provider === "vimeo") {
        if (msg.data && typeof msg.data === "object") {
          updateCurrentTime((msg.data as { seconds?: unknown }).seconds)
        }
        if (msg.event === "play") {
          setIsPlaying(true)
        } else if (msg.event === "pause") {
          setIsPlaying(false)
          saveProgress()
        } else if (msg.event === "ended" || msg.event === "finish") {
          setIsPlaying(false)
          saveProgress(true)
        }
      }
    }

    window.addEventListener("message", handleMessage)
    const handlePageHide = () => saveProgress()
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") saveProgress()
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("pagehide", handlePageHide)

    return () => {
      window.removeEventListener("message", handleMessage)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", handlePageHide)
      saveProgress()
    }
  }, [embedInfo, embedOrigin])

  React.useEffect(() => {
    if (!embedOrigin || !isPlaying) return
    const timer = window.setInterval(() => saveProgress(), 10_000)
    return () => window.clearInterval(timer)
  }, [embedOrigin, isPlaying])

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {embedSrc ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black shadow-[var(--elevation-card)]">
          <iframe
            ref={iframeRef}
            src={embedSrc}
            title={lessonTitle}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={() => {
              sendSubscribe()
              applyPlaybackRate(Number(playbackRate))
            }}
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      ) : video?.sourceUrl ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{lessonTitle}</p>
            <p className="truncate text-xs text-muted-foreground">{video.sourceUrl}</p>
          </div>
          {isSafeHttpUrl(video.sourceUrl) && (
            <Button asChild size="sm" variant="outline">
              <a href={video.sourceUrl} target="_blank" rel="noopener noreferrer">
                <IconExternalLink data-icon="inline-start" aria-hidden />
                <span>Mở video bài giảng</span>
              </a>
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-bg-subtle/40 px-4 py-10 text-center">
          <IconPlayerPlay size={28} className="text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium text-foreground">
            Bài học dạng tài liệu &amp; thực hành
          </p>
          <p className="text-xs text-muted-foreground">
            Xem tài liệu PDF hoặc hoàn thành bài thực hành bên dưới để ghi nhận tiến độ.
          </p>
        </div>
      )}

      {/* Control Bar: Playback Rate, Resume Timestamp, Complete & Prev/Next Lesson */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {embedSrc && (
            <div className="flex items-center gap-1.5">
              <IconGauge size={15} className="text-muted-foreground" aria-hidden />
              <Select
                value={playbackRate}
                onValueChange={(val) => {
                  setPlaybackRate(val)
                  applyPlaybackRate(Number(val))
                }}
              >
                <SelectTrigger
                  aria-label="Tốc độ phát video"
                  size="sm"
                  className="h-8 w-24 text-xs font-mono tabular-nums"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLAYBACK_RATES.map((rate) => (
                    <SelectItem key={rate} value={String(rate)} className="font-mono text-xs">
                      {rate}×
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {initialWatchedSec > 0 && (
            <Badge variant="neutral" className="font-mono text-[11px] tabular-nums">
              Đã xem: {formatVideoTimestamp(Math.max(displaySec, initialWatchedSec))}
            </Badge>
          )}

          {isCompleted ? (
            <Badge variant="success" className="gap-1">
              <IconCheck size={12} aria-hidden />
              <span>Đã hoàn thành</span>
            </Badge>
          ) : canMarkCompleted ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSavingProgress}
              onClick={() =>
                onSaveProgress({
                  watchedSec: Math.floor(currentTimeRef.current),
                  markCompleted: true,
                })
              }
              className="h-8 text-xs"
            >
              <IconCheck data-icon="inline-start" aria-hidden />
              <span>Đánh dấu hoàn thành</span>
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {prevLessonId ? (
            <Button variant="outline" size="sm" asChild className="h-8 text-xs">
              <Link href={`/student/courses/${slug}/learn/${prevLessonId}`}>
                <IconChevronLeft data-icon="inline-start" aria-hidden />
                <span>Bài trước</span>
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 text-xs">
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Bài trước</span>
            </Button>
          )}

          {nextLessonId ? (
            <Button variant="default" size="sm" asChild className="h-8 text-xs">
              <Link href={`/student/courses/${slug}/learn/${nextLessonId}`}>
                <span>Bài tiếp theo</span>
                <IconChevronRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 text-xs">
              <span>Bài tiếp theo</span>
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
