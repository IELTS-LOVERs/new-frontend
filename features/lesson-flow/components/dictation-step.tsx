"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCheck,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconRotateClockwise,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { PRACTICE_PLAYBACK_RATES } from "@/features/exam-engine/hooks/use-audio-player"
import { useCheckAttemptLessonMutation } from "@/features/lesson-flow/hooks/use-lesson"
import { useSegmentPlayer } from "@/features/lesson-flow/hooks/use-segment-player"
import { useLessonUiStore } from "@/features/lesson-flow/stores/lesson-ui.store"
import { formatApiError } from "@/lib/api/error-messages"
import { formatDuration } from "@/lib/format"
import type {
  CandidateDictationSegment,
  LessonAudioDto,
  LessonCheckResultItem,
  LessonLastCheckDto,
} from "@/lib/api/types"
import { DictationRow } from "./dictation-row"

export interface DictationStepProps {
  attemptId: string
  audio: LessonAudioDto | null
  segments: CandidateDictationSegment[]
  answers: Record<string, string>
  lastCheck?: LessonLastCheckDto
  readOnly?: boolean
  isCompleted?: boolean
  onAnswerChange: (key: string, value: string) => void
  onResetAnswers: (keys: string[]) => void
  onCompleteStep: () => void
}

export function DictationStep({
  attemptId,
  audio,
  segments,
  answers,
  lastCheck,
  readOnly = false,
  isCompleted = false,
  onAnswerChange,
  onResetAnswers,
  onCompleteStep,
}: DictationStepProps) {
  const [selectedSectionId, setSelectedSectionId] = React.useState<string>(
    segments[0]?.sectionId ?? audio?.tracks?.[0]?.sectionId ?? ""
  )
  const [resultsByKey, setResultsByKey] = React.useState<
    Record<string, LessonCheckResultItem> | undefined
  >(undefined)
  const [scoreSummary, setScoreSummary] = React.useState<{
    correct: number
    total: number
  } | null>(
    lastCheck ? { correct: lastCheck.correct, total: lastCheck.total } : null
  )

  const pendingSegmentRef = React.useRef<CandidateDictationSegment | null>(null)
  const setActiveBlank = useLessonUiStore((s) => s.setActiveBlank)

  const activeAudioUrl = React.useMemo(() => {
    if (!audio) return null
    if (audio.kind === "section" && audio.tracks?.length) {
      const found = audio.tracks.find((t) => t.sectionId === selectedSectionId)
      return found?.url ?? audio.tracks[0]?.url ?? audio.url
    }
    return audio.url
  }, [audio, selectedSectionId])

  const player = useSegmentPlayer({
    src: activeAudioUrl,
    scope: `lesson:${attemptId}:dictation`,
  })

  // If user clicked a segment on another section track, play once URL switches
  React.useEffect(() => {
    const pending = pendingSegmentRef.current
    if (!pending) return
    if (pending.sectionId === selectedSectionId) {
      pendingSegmentRef.current = null
      player.playSegment(pending.id, pending.startSec, pending.endSec)
    }
  }, [selectedSectionId, activeAudioUrl, player])

  const checkMutation = useCheckAttemptLessonMutation(attemptId)

  const allKeys = React.useMemo(
    () =>
      segments.flatMap((seg) => seg.blankKeys.map((bk) => `${seg.id}:${bk}`)),
    [segments]
  )

  const filledCount = React.useMemo(
    () => allKeys.filter((k) => (answers[k] ?? "").trim().length > 0).length,
    [allKeys, answers]
  )

  const handlePlaySegment = (segment: CandidateDictationSegment) => {
    if (
      audio?.kind === "section" &&
      audio.tracks?.some((t) => t.sectionId === segment.sectionId) &&
      segment.sectionId !== selectedSectionId
    ) {
      pendingSegmentRef.current = segment
      setSelectedSectionId(segment.sectionId)
      return
    }
    player.playSegment(segment.id, segment.startSec, segment.endSec)
  }

  const handleReplayCurrent = () => {
    if (player.activeSegmentId) {
      player.replayActiveSegment()
    } else if (segments[0]) {
      handlePlaySegment(segments[0])
    }
  }

  const handleCheck = async () => {
    if (readOnly) return
    try {
      const payloadAnswers: Record<string, string> = {}
      for (const k of allKeys) {
        payloadAnswers[k] = answers[k] ?? ""
      }
      const res = await checkMutation.mutateAsync({
        step: "dictation",
        answers: payloadAnswers,
      })
      const map: Record<string, LessonCheckResultItem> = {}
      for (const item of res.results) {
        map[item.key] = item
      }
      setResultsByKey(map)
      setScoreSummary({ correct: res.correct, total: res.total })
    } catch (err) {
      const message = formatApiError(
        err,
        "Mất kết nối, đáp án đã được lưu tạm trên thiết bị."
      )
      toast.error(message)
    }
  }

  const handleReset = () => {
    setResultsByKey(undefined)
    setScoreSummary(null)
    onResetAnswers(allKeys)
  }

  const availableRates = player.supportedRates ?? PRACTICE_PLAYBACK_RATES

  const audioBarContent = activeAudioUrl ? (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-[var(--elevation-card)]">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => player.seek(player.position - 5)}
          disabled={player.error !== null}
          aria-label="Tua lùi 5 giây"
          className="h-9 min-w-9 px-2 font-mono text-xs font-semibold tabular-nums sm:h-8"
        >
          -5s
        </Button>

        <Button
          type="button"
          variant="default"
          size="icon-sm"
          onClick={player.togglePlay}
          disabled={player.error !== null}
          aria-label={player.isPlaying ? "Tạm dừng" : "Phát"}
          className="size-9 sm:size-8"
        >
          {player.isPlaying ? (
            <IconPlayerPause size={16} aria-hidden />
          ) : (
            <IconPlayerPlay size={16} aria-hidden />
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => player.seek(player.position + 5)}
          disabled={player.error !== null}
          aria-label="Tua tới 5 giây"
          className="h-9 min-w-9 px-2 font-mono text-xs font-semibold tabular-nums sm:h-8"
        >
          +5s
        </Button>

        <Select
          value={String(player.rate)}
          onValueChange={(v) => player.setRate(Number(v))}
          disabled={player.error !== null}
        >
          <SelectTrigger
            size="sm"
            aria-label="Tốc độ phát"
            className="h-9! rounded-md bg-surface px-2 font-mono text-xs font-semibold tabular-nums sm:h-8!"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {availableRates.map((r) => (
                <SelectItem
                  key={r}
                  value={String(r)}
                  className="font-mono text-xs tabular-nums"
                >
                  {r}×
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="flex min-w-40 flex-1 items-center gap-2">
        <input
          type="range"
          min={0}
          max={player.duration > 0 ? player.duration : 0}
          step={0.1}
          value={Math.min(player.position, player.duration || 0)}
          onChange={(e) => player.seek(Number(e.target.value))}
          disabled={player.duration <= 0 || player.error !== null}
          aria-label="Tua audio"
          className="h-6 w-full cursor-pointer accent-primary"
        />
        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {formatDuration(Math.floor(player.position))} /{" "}
          {formatDuration(Math.floor(player.duration))}
        </span>
      </div>
    </div>
  ) : null

  return (
    <div className="flex flex-col gap-5 pb-20 lg:pb-0">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-bold text-foreground">
          Nghe điền lời thoại (Dictation)
        </h2>
        <p className="text-xs text-muted-foreground">
          Bấm vào từng câu để nghe lại đoạn tương ứng. Phím tắt:{" "}
          <kbd className="rounded border border-border bg-bg-subtle px-1.5 py-0.5 font-mono text-[11px]">
            Ctrl+Space
          </kbd>{" "}
          nghe lại đoạn hiện tại,{" "}
          <kbd className="rounded border border-border bg-bg-subtle px-1.5 py-0.5 font-mono text-[11px]">
            Tab
          </kbd>{" "}
          chuyển ô tiếp theo.
        </p>
      </div>

      {player.error && (
        <Alert variant="destructive">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>Không tải được âm thanh — thử lại</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Bạn vẫn có thể gõ đáp án vào các ô bên dưới và kiểm tra bình thường.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={player.retry}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Thử lại</span>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Desktop sticky audio bar */}
      {audioBarContent && (
        <div className="hidden lg:sticky lg:top-2 lg:z-20 lg:block">
          {audioBarContent}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_280px] lg:items-start">
        <div className="flex flex-col gap-3">
          {segments.map((segment) => (
            <DictationRow
              key={segment.id}
              segment={segment}
              answers={answers}
              resultsByKey={resultsByKey}
              isActive={player.activeSegmentId === segment.id}
              isPlaying={player.isPlaying && player.activeSegmentId === segment.id}
              disabled={readOnly}
              onAnswerChange={onAnswerChange}
              onPlaySegment={handlePlaySegment}
              onReplayCurrent={handleReplayCurrent}
              onFocusBlank={(k) => setActiveBlank(k)}
            />
          ))}
        </div>

        <aside className="lg:sticky lg:top-20">
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-sm font-semibold">
                Tổng kết Dictation
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Đã điền</span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {filledCount}/{allKeys.length} ô
                </span>
              </div>

              {scoreSummary && (
                <div className="flex items-center justify-between rounded-md border border-border bg-bg-subtle px-3 py-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Kết quả kiểm tra
                  </span>
                  <Badge
                    variant={
                      scoreSummary.correct === scoreSummary.total
                        ? "success"
                        : "info"
                    }
                    className="font-mono tabular-nums"
                  >
                    {scoreSummary.correct}/{scoreSummary.total}
                  </Badge>
                </div>
              )}

              {!readOnly && (
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="default"
                    disabled={checkMutation.isPending || allKeys.length === 0}
                    onClick={() => void handleCheck()}
                    className="w-full"
                  >
                    {checkMutation.isPending ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <IconCheck data-icon="inline-start" aria-hidden />
                    )}
                    <span>Kiểm tra</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="w-full"
                  >
                    <IconRotateClockwise data-icon="inline-start" aria-hidden />
                    <span>Làm lại</span>
                  </Button>

                  <Button
                    type="button"
                    variant={isCompleted ? "secondary" : "outline"}
                    onClick={onCompleteStep}
                    className="w-full"
                  >
                    <span>
                      {isCompleted ? "Đã hoàn thành bước" : "Đánh dấu hoàn thành"}
                    </span>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Mobile sticky bottom audio bar */}
      {audioBarContent && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-2 backdrop-blur-xs lg:hidden">
          {audioBarContent}
        </div>
      )}
    </div>
  )
}
