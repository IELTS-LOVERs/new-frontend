"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconMicrophone,
  IconPlayerStop,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { listAttemptRecordingsApi } from "@/lib/api/speaking-recordings"
import type { CandidateExam } from "@/lib/api/types"
import type { LocalAnswer } from "@/stores/exam-session.store"
import { formatDuration } from "@/lib/format"
import { useMicCheck } from "../hooks/use-mic-check"
import { useRecorder } from "../hooks/use-recorder"
import { useSpeakingSession } from "../hooks/use-speaking-session"
import { useUploadQueue } from "../hooks/use-upload-queue"
import { CueCard } from "./cue-card"
import { MicCheckDialog } from "./mic-check-dialog"
import { Part2PrepPanel } from "./part2-prep-panel"
import { UploadStatusChip } from "./upload-status-chip"
import { WaveformMeter } from "./waveform-meter"

export interface SpeakingMockRunnerProps {
  attemptId: string
  exam: CandidateExam
  answers: Record<string, LocalAnswer>
  onSubmitAttempt: () => Promise<void>
  onQuestionAnswered?: (questionId: string, mediaId: string) => void
}

export function SpeakingMockRunner({
  attemptId,
  exam,
  answers,
  onSubmitAttempt,
  onQuestionAnswered,
}: SpeakingMockRunnerProps) {
  const micCheck = useMicCheck()
  const recorder = useRecorder({
    attemptId,
    deviceId: micCheck.selectedDeviceId || undefined,
  })
  const uploadQueue = useUploadQueue(attemptId, {
    onConfirmed: (rec) => {
      onQuestionAnswered?.(rec.questionId, rec.mediaId)
    },
  })
  const [uploadedQuestionIds, setUploadedQuestionIds] = React.useState<string[] | null>(null)
  React.useEffect(() => {
    let active = true
    void listAttemptRecordingsApi(attemptId).then(
      ({ items }) => {
        if (active) {
          setUploadedQuestionIds(items.filter((recording) => recording.status === "uploaded").map((recording) => recording.questionId))
        }
      },
      () => { if (active) setUploadedQuestionIds([]) }
    )
    return () => { active = false }
  }, [attemptId])

  const answeredQuestionIds = React.useMemo(() => new Set([
    ...(uploadedQuestionIds ?? []),
    ...Object.keys(answers).filter((questionId) => answers[questionId].value.trim()),
    ...uploadQueue.items.filter((item) => !item.terminal).map((item) => item.questionId),
  ]), [answers, uploadedQuestionIds, uploadQueue.items])

  const activeQuestionRef = React.useRef<{ id: string; part: 1 | 2 | 3 } | null>(null)
  const questionAudioRef = React.useRef<HTMLAudioElement | null>(null)

  const session = useSpeakingSession({
    exam,
    answeredQuestionIds,
    onStartRecording: async (questionId, part) => {
      activeQuestionRef.current = { id: questionId, part }
      try {
        return await recorder.startRecording(questionId, 1, true)
      } catch {
        toast.error("Không thể bật micro để ghi âm.")
        return false
      }
    },
    onStopAndQueue: async (questionId) => {
      const output = await recorder.stopRecording()
      activeQuestionRef.current = null
      if (!output) return
      if (output.isSilentWarning) {
        toast.warning("Không phát hiện giọng nói rõ ràng trong bản ghi vừa rồi.")
      }
      await uploadQueue.enqueue({
        questionId,
        take: 1,
        mimeType: output.mimeType,
        durationMs: output.durationMs,
        speechActivity: output.speechActivity,
        blob: output.blob,
        chunkPrefix: output.chunkPrefix,
        select: true,
      })
    },
    onFlushQueue: () => uploadQueue.flush(60_000),
    onSubmitAttempt,
  })

  // Auto-request mic when entering MicCheck step
  React.useEffect(() => {
    if (uploadedQuestionIds !== null && session.step === "MicCheck" && micCheck.status === "idle") {
      void micCheck.requestMic()
    }
  }, [session.step, micCheck, uploadedQuestionIds])

  const {
    step: sessionStep,
    cursor: sessionCursor,
    currentItem: sessionCurrentItem,
    beginQuestionRecording,
  } = session

  // Auto-start recording when entering QuestionShow (after question audio or 1.5s delay)
  React.useEffect(() => {
    if (sessionStep !== "QuestionShow" || !sessionCurrentItem) return
    const audioUrl = sessionCurrentItem.questionAudioUrl
    if (!audioUrl) {
      const timer = setTimeout(() => {
        void beginQuestionRecording()
      }, 1500)
      return () => clearTimeout(timer)
    }

    const audio = questionAudioRef.current
    if (!audio) return
    let cancelled = false
    audio.currentTime = 0
    const handleEnded = () => {
      if (!cancelled) {
        void beginQuestionRecording()
      }
    }
    audio.addEventListener("ended", handleEnded)
    void audio.play().catch(() => {
      // Autoplay may be blocked; student can click "Bắt đầu trả lời"
    })
    return () => {
      cancelled = true
      audio.removeEventListener("ended", handleEnded)
      audio.pause()
    }
  }, [sessionStep, sessionCursor, sessionCurrentItem, beginQuestionRecording])

  const handleCompleteMicCheck = () => {
    micCheck.stopStream()
    session.completeMicCheck()
  }

  const currentItem = session.currentItem
  const currentQuestion = session.currentQuestion

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-4 overflow-y-auto px-4 py-6 sm:px-6">
      {/* Top Progress + Upload Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-[var(--elevation-card)]">
        <div className="flex items-center gap-2.5">
          <Badge variant="categoryYellow">
            <IconMicrophone className="size-3.5" aria-hidden />
            <span>Speaking Mock · Thi tuần tự</span>
          </Badge>
          {currentItem && (
            <span className="text-xs font-semibold text-foreground tabular-nums">
              Part {currentItem.part} · Câu {session.cursor + 1}/{session.totalQuestions}
            </span>
          )}
        </div>

        <UploadStatusChip
          pendingCount={uploadQueue.pendingCount}
          uploading={uploadQueue.uploading}
          failedCount={uploadQueue.failedCount}
          lastError={uploadQueue.lastError}
          onRetry={() => void uploadQueue.retryAll()}
        />
      </div>

      {/* Step 1: MicCheck Modal */}
      <MicCheckDialog
        open={session.step === "MicCheck" && uploadedQuestionIds !== null}
        mode="mock"
        micState={micCheck}
        onContinue={handleCompleteMicCheck}
      />

      {/* Step 2: PartIntro */}
      {session.step === "PartIntro" && currentItem && (
        <Card className="border-border bg-surface">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-bold">
              {currentItem.section.title || `Speaking Part ${currentItem.part}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {currentItem.section.instructionsDoc ? (
              <RichDocView
                doc={currentItem.section.instructionsDoc}
                richMedia={exam.richMedia}
                className="text-sm leading-relaxed text-foreground"
              />
            ) : currentItem.section.instructions ? (
              <div className="text-sm leading-relaxed text-foreground">
                <RichText text={currentItem.section.instructions} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {currentItem.part === 1
                  ? "Part 1: Trả lời các câu hỏi ngắn về bản thân và chủ đề quen thuộc."
                  : currentItem.part === 2
                    ? "Part 2: Bạn có 1 phút chuẩn bị và 2 phút để trình bày theo Cue Card."
                    : "Part 3: Thảo luận chuyên sâu các câu hỏi mở rộng liên quan đến Part 2."}
              </p>
            )}

            {currentItem.introAudioUrl && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/50 p-3">
                <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <IconVolume className="size-4 text-primary" aria-hidden />
                  Audio giới thiệu Part {currentItem.part}
                </span>
                <audio controls src={currentItem.introAudioUrl} className="h-9 w-full" />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">
                Chế độ thi thật: không tạm dừng, không quay lại câu trước hoặc thu lại.
              </p>
              <Button type="button" onClick={session.beginPart} className="font-semibold">
                <span>Bắt đầu Part {currentItem.part}</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3 & 4: QuestionShow & Recording (Part 1 & Part 3) */}
      {(session.step === "QuestionShow" || session.step === "Recording") &&
        currentItem &&
        currentQuestion && (
          <Card className="border-border bg-surface">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="font-heading text-base font-bold">
                  Câu {currentQuestion.questionNumber ?? session.cursor + 1} · Part{" "}
                  {currentItem.part}
                </CardTitle>
                {session.step === "Recording" ? (
                  <Badge variant="destructive" className="gap-1.5 font-mono text-sm tabular-nums">
                    <span className="size-2 rounded-full bg-white animate-pulse" aria-hidden />
                    <span>Đang thu · {formatDuration(session.stepSecondsLeft)}</span>
                  </Badge>
                ) : (
                  <Badge variant="info" className="gap-1.5">
                    <IconClock className="size-3.5" aria-hidden />
                    <span>Đọc câu hỏi… sắp bắt đầu thu</span>
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              <div className="rounded-lg border border-border bg-bg-subtle/40 p-4 text-base font-medium leading-relaxed text-foreground">
                {currentQuestion.promptDoc ? (
                  <RichDocView
                    doc={currentQuestion.promptDoc}
                    richMedia={exam.richMedia}
                  />
                ) : (
                  <RichText text={currentQuestion.prompt} />
                )}
              </div>

              {currentItem.questionAudioUrl && (
                <audio
                  ref={questionAudioRef}
                  controls
                  src={currentItem.questionAudioUrl}
                  className="h-9 w-full"
                />
              )}

              {session.step === "QuestionShow" ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    Hệ thống sẽ tự động bật micro ngay sau khi câu hỏi kết thúc.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void session.beginQuestionRecording()}
                  >
                    <IconMicrophone data-icon="inline-start" aria-hidden />
                    Bắt đầu trả lời ngay
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <WaveformMeter
                    analyser={recorder.analyser}
                    active={recorder.isRecording}
                    currentDbFS={recorder.currentDbFS}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => void session.finishCurrentRecording()}
                      className="font-semibold"
                    >
                      <IconPlayerStop data-icon="inline-start" aria-hidden />
                      Kết thúc câu trả lời
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

      {/* Step 5 & 6: Part2Prep & Part2Speak */}
      {(session.step === "Part2Prep" || session.step === "Part2Speak") &&
        currentItem &&
        currentQuestion && (
          <div className="flex flex-col gap-4">
            <CueCard
              title="Cue Card · Part 2"
              prompt={currentItem.cueCard || currentQuestion.prompt}
              promptDoc={currentQuestion.promptDoc}
              bulletPoints={currentItem.bulletPoints}
              richMedia={exam.richMedia}
            />

            <Part2PrepPanel
              attemptId={attemptId}
              questionId={currentQuestion.id}
              secondsLeft={
                session.step === "Part2Prep" ? session.stepSecondsLeft : 0
              }
              onStartSpeakingNow={
                session.step === "Part2Prep"
                  ? () => void session.startPart2Speaking()
                  : undefined
              }
              readOnly={session.step === "Part2Speak"}
            />

            {session.step === "Part2Speak" && (
              <Card className="border-destructive/35 bg-surface">
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-sm text-destructive">
                      <span className="size-2.5 rounded-full bg-destructive animate-pulse" aria-hidden />
                      <span>Đang ghi âm Part 2</span>
                    </CardTitle>
                    <span className="font-mono text-xl font-bold text-destructive tabular-nums">
                      {formatDuration(session.stepSecondsLeft)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <WaveformMeter
                    analyser={recorder.analyser}
                    active={recorder.isRecording}
                    currentDbFS={recorder.currentDbFS}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => void session.finishCurrentRecording()}
                      className="font-semibold"
                    >
                      <IconPlayerStop data-icon="inline-start" aria-hidden />
                      Kết thúc Part 2
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

      {/* Step 7 & 8: FlushQueue & Submit */}
      {(session.step === "FlushQueue" || session.step === "Submit") && (
        <Card className="border-border bg-surface">
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            {session.step === "FlushQueue" ? (
              <>
                <Spinner className="size-8 text-primary" />
                <div className="space-y-1">
                  <h2 className="font-heading text-base font-bold text-foreground">
                    Đang tải lên các bản ghi âm…
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Vui lòng giữ nguyên cửa sổ trong giây lát để hoàn tất đồng bộ (tối đa 60 giây).
                  </p>
                </div>
                <UploadStatusChip
                  pendingCount={uploadQueue.pendingCount}
                  uploading={uploadQueue.uploading}
                  failedCount={uploadQueue.failedCount}
                  lastError={uploadQueue.lastError}
                  onRetry={() => void uploadQueue.retryAll()}
                />
              </>
            ) : (
              <>
                <div className="flex size-12 items-center justify-center rounded-full bg-[var(--success-bg)] text-[var(--success)]">
                  <IconCheck size={24} aria-hidden />
                </div>
                <h2 className="font-heading text-base font-bold text-foreground">
                  Đã hoàn tất phần thi Speaking!
                </h2>
                {session.flushInfo?.timedOut && session.flushInfo.pendingCount > 0 && (
                  <Alert variant="destructive" className="max-w-md text-left">
                    <IconAlertTriangle aria-hidden />
                    <AlertTitle>Còn bản ghi đang chờ mạng</AlertTitle>
                    <AlertDescription className="text-xs">
                      Còn {session.flushInfo.pendingCount} bản ghi chưa tải lên — hệ thống sẽ tiếp tục tải trong 10 phút khi mạng ổn định.
                    </AlertDescription>
                  </Alert>
                )}
                {uploadQueue.failedCount > 0 && uploadQueue.pendingCount === 0 && (
                  <UploadStatusChip {...uploadQueue} />
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
