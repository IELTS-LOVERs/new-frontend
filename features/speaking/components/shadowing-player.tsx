"use client"

import * as React from "react"
import {
  IconArrowsLeftRight,
  IconMicrophone,
  IconPlayerPlay,
  IconPlayerStop,
  IconVolume,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  loadSpeakingShadowBlob,
  saveSpeakingShadowBlob,
} from "@/features/exam-engine/lib/idb"
import type { SpeakingSupport } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import { useRecorder } from "../hooks/use-recorder"

export interface ShadowingPlayerProps {
  attemptId: string
  questionId: string
  speakingSupport?: SpeakingSupport | null
  deviceId?: string
  className?: string
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function ShadowingPlayer({
  attemptId,
  questionId,
  speakingSupport,
  deviceId,
  className,
}: ShadowingPlayerProps) {
  const sampleAudioUrl = speakingSupport?.sampleAnswerAudioUrl ?? null
  const sampleText = speakingSupport?.sampleAnswerText ?? ""
  const timings = speakingSupport?.sampleSentenceTimings ?? []

  const sentences = React.useMemo(
    () => (sampleText.trim() ? splitSentences(sampleText) : []),
    [sampleText]
  )

  const sampleAudioRef = React.useRef<HTMLAudioElement | null>(null)
  const shadowAudioRef = React.useRef<HTMLAudioElement | null>(null)
  const stopAtTimerRef = React.useRef<number | null>(null)

  const [shadowUrl, setShadowUrl] = React.useState<string | null>(null)
  const [abPlaying, setAbPlaying] = React.useState<"idle" | "sample" | "shadow">("idle")
  const [activeSentenceIdx, setActiveSentenceIdx] = React.useState<number | null>(null)

  const recorder = useRecorder({ attemptId, deviceId })

  React.useEffect(() => {
    let active = true
    let createdUrl: string | null = null

    void loadSpeakingShadowBlob(attemptId, questionId).then((blob) => {
      if (!active) return
      if (!blob) {
        setShadowUrl(null)
        return
      }
      createdUrl = URL.createObjectURL(blob)
      setShadowUrl(createdUrl)
    })

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [attemptId, questionId])

  React.useEffect(() => {
    return () => {
      if (stopAtTimerRef.current !== null) {
        clearTimeout(stopAtTimerRef.current)
      }
    }
  }, [])

  // Auto-hide if question has no sample audio
  if (!sampleAudioUrl) {
    return null
  }

  const playSegment = (index: number) => {
    const audio = sampleAudioRef.current
    if (!audio) return
    if (stopAtTimerRef.current !== null) {
      clearTimeout(stopAtTimerRef.current)
      stopAtTimerRef.current = null
    }
    const timing = timings[index]
    setActiveSentenceIdx(index)
    if (timing && Number.isFinite(timing.start) && Number.isFinite(timing.end)) {
      audio.currentTime = timing.start
      void audio.play().catch(() => {})
      const durationMs = Math.max(200, (timing.end - timing.start) * 1000)
      stopAtTimerRef.current = window.setTimeout(() => {
        audio.pause()
        setActiveSentenceIdx(null)
      }, durationMs)
    } else {
      audio.currentTime = 0
      void audio.play().catch(() => {})
    }
  }

  const handleToggleShadowRecord = async () => {
    if (recorder.isRecording) {
      const output = await recorder.stopRecording()
      if (output && output.blob.size > 0) {
        await saveSpeakingShadowBlob(attemptId, questionId, output.blob)
        if (shadowUrl) URL.revokeObjectURL(shadowUrl)
        setShadowUrl(URL.createObjectURL(output.blob))
      }
    } else {
      await recorder.startRecording(`shadow-${questionId}`, 1, false)
    }
  }

  const handleAbCompare = () => {
    const sample = sampleAudioRef.current
    const shadow = shadowAudioRef.current
    if (!sample || !shadow || !shadowUrl) return

    if (abPlaying !== "idle") {
      sample.pause()
      shadow.pause()
      setAbPlaying("idle")
      return
    }

    setAbPlaying("sample")
    sample.currentTime = 0
    sample.onended = () => {
      setAbPlaying("shadow")
      shadow.currentTime = 0
      shadow.onended = () => setAbPlaying("idle")
      void shadow.play().catch(() => setAbPlaying("idle"))
    }
    void sample.play().catch(() => setAbPlaying("idle"))
  }

  return (
    <div className={cn("flex flex-col gap-3.5", className)}>
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle/45 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <IconVolume className="size-4 text-primary" aria-hidden />
            Audio bài mẫu
          </span>
          <Badge variant="outline" className="text-[10px]">
            Shadowing
          </Badge>
        </div>
        <audio ref={sampleAudioRef} controls src={sampleAudioUrl} className="h-9 w-full" />
      </div>

      {sentences.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">
            Nghe &amp; nhại từng câu
          </span>
          <div className="flex flex-col gap-1.5">
            {sentences.map((sentence, idx) => (
              <button
                key={`sent-${idx}`}
                type="button"
                onClick={() => playSegment(idx)}
                className={cn(
                  "flex items-start gap-2 rounded-lg border p-2.5 text-left text-xs leading-relaxed transition-colors",
                  activeSentenceIdx === idx
                    ? "border-primary/40 bg-primary-soft text-foreground"
                    : "border-border bg-surface hover:bg-item-hover"
                )}
              >
                <IconPlayerPlay className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                <span>{sentence}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            size="sm"
            variant={recorder.isRecording ? "destructive" : "default"}
            onClick={() => void handleToggleShadowRecord()}
            className="gap-1.5"
          >
            {recorder.isRecording ? (
              <>
                <IconPlayerStop size={15} aria-hidden />
                Dừng thu nhại
              </>
            ) : (
              <>
                <IconMicrophone size={15} aria-hidden />
                Thu nhại (Shadow)
              </>
            )}
          </Button>

          {shadowUrl && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAbCompare}
              className="gap-1.5"
            >
              <IconArrowsLeftRight size={15} aria-hidden />
              {abPlaying === "idle"
                ? "So sánh A/B (Mẫu → Bạn)"
                : abPlaying === "sample"
                  ? "Đang phát Mẫu…"
                  : "Đang phát Bản nhại…"}
            </Button>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground">
          Bản thu nhại chỉ lưu tạm trên thiết bị của bạn để tự đối chiếu phát âm &amp; ngữ điệu (nên đeo tai nghe để tránh vọng âm).
        </p>

        {shadowUrl && (
          <audio ref={shadowAudioRef} controls src={shadowUrl} className="h-8 w-full" />
        )}
      </div>
    </div>
  )
}
