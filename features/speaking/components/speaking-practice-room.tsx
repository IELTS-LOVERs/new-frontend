"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconBook,
  IconCheck,
  IconClock,
  IconHammer,
  IconHeadphones,
  IconMicrophone,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { formatApiError } from "@/lib/api/error-messages"
import {
  listAttemptRecordingsApi,
  selectSpeakingRecordingApi,
} from "@/lib/api/speaking-recordings"
import type {
  CandidateExam,
  CandidateQuestionGroup,
  CandidateQuestionItem,
  CandidateSection,
  SpeakingRecording,
} from "@/lib/api/types"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useMicCheck } from "../hooks/use-mic-check"
import { useRecorder } from "../hooks/use-recorder"
import { useUploadQueue } from "../hooks/use-upload-queue"
import { BilingualDictionaryPanel } from "./bilingual-dictionary-panel"
import { BuilderPanel } from "./builder-panel"
import { CueCard } from "./cue-card"
import { MicCheckDialog } from "./mic-check-dialog"
import { Part2PrepPanel } from "./part2-prep-panel"
import { RecordButton } from "./record-button"
import { ShadowingPlayer } from "./shadowing-player"
import { TakeList, type LocalPendingTake } from "./take-list"
import { UploadStatusChip } from "./upload-status-chip"
import { WaveformMeter } from "./waveform-meter"

interface PracticeQuestionEntry {
  part: 1 | 2 | 3
  section: CandidateSection
  group: CandidateQuestionGroup
  question: CandidateQuestionItem
  answerTimeSeconds: number
  prepTimeSeconds: number
  cueCard?: string
  bulletPoints?: string[]
  questionAudioUrl?: string | null
}

function collectPracticeQuestions(exam: CandidateExam): PracticeQuestionEntry[] {
  const entries: PracticeQuestionEntry[] = []
  const sections = (exam.sections ?? [])
    .filter((s) => s.skill === "speaking")
    .sort((a, b) => (a.part ?? 1) - (b.part ?? 1))

  for (const section of sections) {
    const part = (section.part === 2 ? 2 : section.part === 3 ? 3 : 1) as 1 | 2 | 3
    for (const group of section.questionGroups ?? []) {
      const cfg = group.config ?? {}
      const answerTimeSeconds =
        typeof cfg.answerTimeSeconds === "number" && cfg.answerTimeSeconds > 0
          ? cfg.answerTimeSeconds
          : part === 2
            ? (typeof cfg.speakTimeSeconds === "number" && cfg.speakTimeSeconds > 0
                ? cfg.speakTimeSeconds
                : 120)
            : part === 3
              ? 60
              : 30
      const prepTimeSeconds =
        typeof cfg.prepTimeSeconds === "number" && cfg.prepTimeSeconds > 0
          ? cfg.prepTimeSeconds
          : 60
      const cueCard = typeof cfg.cueCard === "string" ? cfg.cueCard : undefined
      const bulletPoints = Array.isArray(cfg.bulletPoints)
        ? cfg.bulletPoints.filter((b): b is string => typeof b === "string" && b.trim().length > 0)
        : undefined

      for (const question of group.questions ?? []) {
        const questionAudioUrl =
          question.media?.find((m) => m.type === "audio" && m.url)?.url ?? null
        entries.push({
          part,
          section,
          group,
          question,
          answerTimeSeconds,
          prepTimeSeconds,
          cueCard,
          bulletPoints,
          questionAudioUrl,
        })
      }
    }
  }
  return entries
}

export interface SpeakingPracticeRoomProps {
  attemptId: string
  exam: CandidateExam
  onAnswerSaved: (questionId: string, mediaId: string) => void
}

export function SpeakingPracticeRoom({
  attemptId,
  exam,
  onAnswerSaved,
}: SpeakingPracticeRoomProps) {
  const questions = React.useMemo(() => collectPracticeQuestions(exam), [exam])
  const [activeQuestionId, setActiveQuestionId] = React.useState<string>(
    () => questions[0]?.question.id ?? ""
  )
  const [micDialogOpen, setMicDialogOpen] = React.useState(true)
  const [micBypassed, setMicBypassed] = React.useState(false)
  const [recordingsByQ, setRecordingsByQ] = React.useState<Record<string, SpeakingRecording[]>>({})
  const [localPendingByQ, setLocalPendingByQ] = React.useState<Record<string, LocalPendingTake[]>>({})
  const localPreviewUrls = React.useRef(new Set<string>())
  const [selectingId, setSelectingId] = React.useState<string | null>(null)
  const [mobileToolsOpen, setMobileToolsOpen] = React.useState(false)

  const micCheck = useMicCheck()
  const recorder = useRecorder({
    attemptId,
    deviceId: micCheck.selectedDeviceId || undefined,
  })

  const refreshRecordings = React.useCallback(async () => {
    try {
      const res = await listAttemptRecordingsApi(attemptId)
      const grouped: Record<string, SpeakingRecording[]> = {}
      for (const item of res.items ?? []) {
        if (!grouped[item.questionId]) grouped[item.questionId] = []
        grouped[item.questionId].push(item)
      }
      for (const list of Object.values(grouped)) {
        list.sort((a, b) => b.take - a.take)
      }
      setRecordingsByQ(grouped)
    } catch {
      // Initial list load may be empty or transient
    }
  }, [attemptId])

  const uploadQueue = useUploadQueue(attemptId, {
    onConfirmed: (rec) => {
      onAnswerSaved(rec.questionId, rec.mediaId)
      setLocalPendingByQ((prev) => ({
        ...prev,
        [rec.questionId]: (prev[rec.questionId] ?? []).filter(
          (l) => l.take !== rec.take
        ),
      }))
      void refreshRecordings()
    },
  })

  React.useEffect(() => {
    const visibleUrls = new Set(Object.values(localPendingByQ).flatMap((takes) => takes.map((take) => take.localUrl)))
    for (const url of localPreviewUrls.current) {
      if (!visibleUrls.has(url)) {
        URL.revokeObjectURL(url)
        localPreviewUrls.current.delete(url)
      }
    }
  }, [localPendingByQ])

  React.useEffect(() => {
    const urls = localPreviewUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  React.useEffect(() => {
    let active = true
    void listAttemptRecordingsApi(attemptId)
      .then((res) => {
        if (!active) return
        const grouped: Record<string, SpeakingRecording[]> = {}
        for (const item of res.items ?? []) {
          if (!grouped[item.questionId]) grouped[item.questionId] = []
          grouped[item.questionId].push(item)
        }
        for (const list of Object.values(grouped)) {
          list.sort((a, b) => b.take - a.take)
        }
        setRecordingsByQ(grouped)
      })
      .catch(() => {
        // Initial list load may be empty or transient
      })
    return () => {
      active = false
    }
  }, [attemptId])

  React.useEffect(() => {
    if (micDialogOpen && micCheck.status === "idle") {
      void micCheck.requestMic()
    }
  }, [micDialogOpen, micCheck])

  const activeEntry =
    questions.find((q) => q.question.id === activeQuestionId) ?? questions[0] ?? null

  const activeRecordings = activeEntry
    ? (recordingsByQ[activeEntry.question.id] ?? [])
    : []
  const activeLocalPending = activeEntry
    ? (localPendingByQ[activeEntry.question.id] ?? [])
    : []

  const handleToggleRecord = async () => {
    if (!activeEntry) return
    const qId = activeEntry.question.id

    if (recorder.isRecording) {
      const output = await recorder.stopRecording()
      if (!output) return
      if (output.isSilentWarning) {
        toast.warning("Không phát hiện giọng nói rõ ràng. Bạn có thể thu lại lần khác.")
      }
      const nextTake =
        Math.max(
          0,
          ...activeRecordings.map((r) => r.take),
          ...activeLocalPending.map((l) => l.take)
        ) + 1
      const localUrl = URL.createObjectURL(output.blob)
      localPreviewUrls.current.add(localUrl)
      const localId = `local-${Date.now()}`

      setLocalPendingByQ((prev) => ({
        ...prev,
        [qId]: [
          {
            localId,
            questionId: qId,
            take: nextTake,
            durationMs: output.durationMs,
            localUrl,
            status: "uploading",
          },
          ...(prev[qId] ?? []),
        ],
      }))

      await uploadQueue.enqueue({
        questionId: qId,
        take: nextTake,
        mimeType: output.mimeType,
        durationMs: output.durationMs,
        speechActivity: output.speechActivity,
        blob: output.blob,
        chunkPrefix: output.chunkPrefix,
        select: true,
      })
    } else {
      const nextTake =
        Math.max(
          0,
          ...activeRecordings.map((r) => r.take),
          ...activeLocalPending.map((l) => l.take)
        ) + 1
      try {
        await recorder.startRecording(qId, nextTake, true)
      } catch (err) {
        toast.error(formatApiError(err, "Không thể bật micro để ghi âm."))
      }
    }
  }

  const handleSelectTake = async (recordingId: string) => {
    setSelectingId(recordingId)
    try {
      const res = await selectSpeakingRecordingApi(attemptId, recordingId)
      onAnswerSaved(res.recording.questionId, res.recording.mediaId)
      await refreshRecordings()
      toast.success(`Đã chọn Lần ${res.recording.take} để nộp bài.`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể chọn bản ghi âm này."))
    } finally {
      setSelectingId(null)
    }
  }

  const partsGrouped = React.useMemo(() => {
    const map = new Map<1 | 2 | 3, PracticeQuestionEntry[]>()
    for (const item of questions) {
      const list = map.get(item.part) ?? []
      list.push(item)
      map.set(item.part, list)
    }
    return [...map.entries()].sort(([a], [b]) => a - b)
  }, [questions])

  if (!activeEntry) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Đề Speaking chưa có câu hỏi nào.
      </div>
    )
  }

  const support = activeEntry.question.speakingSupport ?? null
  const hasShadowing = Boolean(support?.sampleAnswerAudioUrl)
  const hasSampleText = Boolean(
    support?.sampleAnswerText?.trim() || support?.sampleAnswerDoc?.content?.length
  )
  const elapsedSec = Math.floor(recorder.elapsedMs / 1000)
  const overSuggestedLimit =
    recorder.isRecording && recorder.elapsedMs > activeEntry.answerTimeSeconds * 1500

  const renderToolsTabs = () => (
    <Tabs defaultValue="builder" className="flex h-full flex-col">
      <TabsList className="grid w-full grid-cols-3 bg-muted/60 p-1">
        <TabsTrigger value="builder" className="gap-1 text-xs">
          <IconHammer className="size-3.5" aria-hidden />
          <span>Builder</span>
        </TabsTrigger>
        <TabsTrigger
          value="shadowing"
          disabled={!hasShadowing && !hasSampleText}
          className="gap-1 text-xs"
        >
          <IconHeadphones className="size-3.5" aria-hidden />
          <span>Bài mẫu</span>
        </TabsTrigger>
        <TabsTrigger value="dictionary" className="gap-1 text-xs">
          <IconBook className="size-3.5" aria-hidden />
          <span>Từ điển</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="builder" className="mt-3 flex-1 overflow-y-auto pr-1">
        <BuilderPanel
          attemptId={attemptId}
          examId={exam.id}
          questionId={activeEntry.question.id}
          speakingSupport={support}
        />
      </TabsContent>

      <TabsContent value="shadowing" className="mt-3 flex-1 overflow-y-auto pr-1">
        {hasShadowing ? (
          <ShadowingPlayer
            attemptId={attemptId}
            questionId={activeEntry.question.id}
            speakingSupport={support}
            deviceId={micCheck.selectedDeviceId || undefined}
          />
        ) : hasSampleText ? (
          <div className="space-y-2 rounded-lg border border-border bg-bg-subtle/40 p-3.5 text-xs leading-relaxed text-foreground">
            <span className="font-semibold text-foreground">Bài mẫu tham khảo:</span>
            {support?.sampleAnswerDoc ? (
              <RichDocView doc={support.sampleAnswerDoc} richMedia={exam.richMedia} />
            ) : (
              <p className="whitespace-pre-line">{support?.sampleAnswerText}</p>
            )}
          </div>
        ) : (
          <p className="py-6 text-center text-xs text-muted-foreground">
            Câu hỏi này chưa có bài mẫu hoặc audio Shadowing.
          </p>
        )}
      </TabsContent>

      <TabsContent value="dictionary" className="mt-3 flex-1 overflow-y-auto pr-1">
        <BilingualDictionaryPanel examId={exam.id} attemptId={attemptId} />
      </TabsContent>
    </Tabs>
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <MicCheckDialog
        open={micDialogOpen}
        mode="practice"
        micState={micCheck}
        onContinue={() => {
          micCheck.stopStream()
          setMicDialogOpen(false)
        }}
        onBypassPractice={() => {
          micCheck.stopStream()
          setMicBypassed(true)
          setMicDialogOpen(false)
        }}
      />

      {micBypassed && (
        <Alert variant="destructive" className="mx-4 mt-3 shrink-0 rounded-lg">
          <IconAlertTriangle aria-hidden />
          <AlertTitle className="text-xs">Chưa kiểm tra Micro</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>Bạn đang ở chế độ xem đề và Builder. Bật micro nếu muốn ghi âm.</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setMicBypassed(false)
                setMicDialogOpen(true)
              }}
            >
              Kiểm tra Micro
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* 3-Column Desktop / 1-Column Mobile Layout */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[260px_minmax(0,1fr)_380px]">
        {/* Left: Question Navigator by Part */}
        <aside
          aria-label="Danh sách câu hỏi Speaking"
          className="hidden overflow-y-auto border-r border-border bg-bg-subtle/40 p-3.5 lg:block"
        >
          <div className="space-y-4">
            {partsGrouped.map(([partNum, items]) => (
              <div key={partNum} className="space-y-1.5">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Part {partNum}
                </p>
                <div className="flex flex-col gap-1">
                  {items.map((item) => {
                    const qId = item.question.id
                    const isActive = qId === activeEntry.question.id
                    const recs = recordingsByQ[qId] ?? []
                    const hasSelected = recs.some((r) => r.isSelected)
                    return (
                      <button
                        key={qId}
                        type="button"
                        disabled={recorder.isRecording}
                        onClick={() => setActiveQuestionId(qId)}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors disabled:opacity-60",
                          isActive
                            ? "border-primary/40 bg-primary-soft text-primary font-semibold"
                            : "border-border bg-surface text-foreground hover:bg-item-hover"
                        )}
                      >
                        <span className="truncate">
                          Câu {item.question.questionNumber}
                        </span>
                        {hasSelected ? (
                          <Badge variant="success" className="h-5 px-1.5 text-[10px] tabular-nums">
                            <IconCheck className="size-3" aria-hidden />
                            {recs.length}
                          </Badge>
                        ) : recs.length > 0 ? (
                          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] tabular-nums">
                            {recs.length} lần
                          </Badge>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">
                            Chưa thu
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center: Question + Recorder + Takes */}
        <section className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4 pb-24 lg:p-6 lg:pb-6">
          {/* Mobile Question Strip + Tools Drawer Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((item) => (
                <button
                  key={item.question.id}
                  type="button"
                  disabled={recorder.isRecording}
                  onClick={() => setActiveQuestionId(item.question.id)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums",
                    item.question.id === activeEntry.question.id
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border bg-surface text-foreground"
                  )}
                >
                  P{item.part}·C{item.question.questionNumber}
                </button>
              ))}
            </div>

            <Sheet open={mobileToolsOpen} onOpenChange={setMobileToolsOpen}>
              <SheetTrigger asChild>
                <Button type="button" size="sm" variant="outline">
                  <IconHammer data-icon="inline-start" aria-hidden />
                  Builder · Mẫu · Từ điển
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:max-w-md">
                <SheetHeader className="border-b border-border pb-3">
                  <SheetTitle className="text-sm font-bold">
                    Công cụ luyện Speaking
                  </SheetTitle>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-hidden p-4">
                  {renderToolsTabs()}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="categoryYellow">
                <IconMicrophone className="size-3.5" aria-hidden />
                Part {activeEntry.part}
              </Badge>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                Câu {activeEntry.question.questionNumber}
              </span>
            </div>

            <UploadStatusChip
              pendingCount={uploadQueue.pendingCount}
              uploading={uploadQueue.uploading}
              failedCount={uploadQueue.failedCount}
              lastError={uploadQueue.lastError}
              onRetry={() => void uploadQueue.retryAll()}
            />
          </div>

          {/* Question Prompt or Part 2 CueCard */}
          {activeEntry.part === 2 ? (
            <div className="space-y-3">
              <CueCard
                prompt={activeEntry.cueCard || activeEntry.question.prompt}
                promptDoc={activeEntry.question.promptDoc}
                bulletPoints={activeEntry.bulletPoints}
                richMedia={exam.richMedia}
              />
              <Part2PrepPanel
                attemptId={attemptId}
                questionId={activeEntry.question.id}
                secondsLeft={activeEntry.prepTimeSeconds}
              />
            </div>
          ) : (
            <Card className="border-border bg-surface">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="font-heading text-sm font-bold">
                  Câu hỏi {activeEntry.question.questionNumber}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                <div className="text-base font-medium leading-relaxed text-foreground">
                  {activeEntry.question.promptDoc ? (
                    <RichDocView
                      doc={activeEntry.question.promptDoc}
                      richMedia={exam.richMedia}
                    />
                  ) : (
                    <RichText text={activeEntry.question.prompt} />
                  )}
                </div>

                {activeEntry.questionAudioUrl && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/50 p-3">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <IconVolume className="size-4 text-primary" aria-hidden />
                      Nghe câu hỏi mẫu
                    </span>
                    <audio
                      controls
                      src={activeEntry.questionAudioUrl}
                      className="h-9 w-full"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Recorder Control Box (Desktop inline) */}
          <Card className="border-border bg-surface">
            <CardContent className="space-y-4 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <IconClock className="size-4 text-primary" aria-hidden />
                  <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                    {formatDuration(elapsedSec)}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    / gợi ý {formatDuration(activeEntry.answerTimeSeconds)}
                  </span>
                </div>

                {overSuggestedLimit && (
                  <Badge variant="warning">
                    Đã vượt thời gian gợi ý — bạn vẫn có thể nói hết ý
                  </Badge>
                )}
              </div>

              <WaveformMeter
                analyser={recorder.analyser}
                active={recorder.isRecording}
                currentDbFS={recorder.currentDbFS}
              />

              <div className="hidden justify-center pt-1 lg:flex">
                <RecordButton
                  isRecording={recorder.isRecording}
                  onToggle={() => void handleToggleRecord()}
                />
              </div>
            </CardContent>
          </Card>

          <TakeList
            recordings={activeRecordings}
            localPending={activeLocalPending}
            onSelectTake={(id) => void handleSelectTake(id)}
            onDiscardLocal={(localId) => {
              setLocalPendingByQ((prev) => ({
                ...prev,
                [activeEntry.question.id]: (prev[activeEntry.question.id] ?? []).filter(
                  (l) => l.localId !== localId
                ),
              }))
            }}
            selectingId={selectingId}
          />
        </section>

        {/* Right Panel (Desktop): Builder · Shadowing · Dictionary */}
        <aside
          aria-label="Công cụ hỗ trợ luyện Speaking"
          className="hidden min-h-0 flex-col border-l border-border bg-surface p-4 lg:flex"
        >
          {renderToolsTabs()}
        </aside>
      </div>

      {/* Mobile Sticky Bottom Record Bar (>= 64px touch target) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center border-t border-border bg-surface/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
        <RecordButton
          isRecording={recorder.isRecording}
          onToggle={() => void handleToggleRecord()}
          className="w-full max-w-sm"
        />
      </div>
    </div>
  )
}
