"use client"

import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconHighlight,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { useExamAudioPlayer } from "@/features/exam-engine/hooks/use-audio-player"
import { isValidObjectId } from "@/features/exams/lib/exam-builder-helpers"
import { AcceptedAnswersField } from "@/features/questions/accepted-answers-field"
import { formatDuration } from "@/lib/format"
import type { BuilderSection, IDictationBlank, IDictationSegment } from "@/lib/api/types"

const MAX_SEGMENTS = 200
const MAX_BLANKS_PER_SEGMENT = 10
const SPEAKER_LINE_REGEX = /^([A-Z][a-zA-Z0-9 ._-]{0,38}):\s*(.+)$/

function roundSec(val: number): number {
  return Math.max(0, Math.round(val * 10) / 10)
}

function nextBlankKey(existingKeys: string[]): string {
  const used = new Set(existingKeys)
  for (let i = 1; i <= 999; i += 1) {
    const candidate = `b${i}`
    if (!used.has(candidate)) return candidate
  }
  return `b${Date.now() % 1000}`
}

function extractPlaceholderKeys(clozeText: string): string[] {
  const keys: string[] = []
  const regex = /\{\{(b\d{1,3})\}\}/g
  for (const match of clozeText.matchAll(regex)) {
    if (match[1] && !keys.includes(match[1])) {
      keys.push(match[1])
    }
  }
  return keys
}

export interface DictationSegmentEditorProps {
  listeningSections: BuilderSection[]
  sharedAudioUrl?: string | null
  segments: IDictationSegment[]
  disabled?: boolean
  onChange: (segments: IDictationSegment[]) => void
}

export function DictationSegmentEditor({
  listeningSections,
  sharedAudioUrl,
  segments,
  disabled = false,
  onChange,
}: DictationSegmentEditorProps) {
  const defaultSectionId =
    listeningSections.find((s) => isValidObjectId(s.id))?.id ??
    listeningSections[0]?.id ??
    ""

  const [selectedSectionId, setSelectedSectionId] = React.useState<string>(defaultSectionId)
  const [confirmReplaceOpen, setConfirmReplaceOpen] = React.useState(false)
  const textareaRefs = React.useRef<Record<number, HTMLTextAreaElement | null>>({})

  const activeSection =
    listeningSections.find((s) => s.id === selectedSectionId) ?? listeningSections[0]

  const sectionAudioUrl =
    activeSection?.media?.find((m) => m.type === "audio" && Boolean(m.url))?.url ?? null
  const previewAudioUrl = sharedAudioUrl || sectionAudioUrl

  const audio = useExamAudioPlayer(previewAudioUrl ?? null, {
    mode: "practice",
  })

  if (listeningSections.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-bg-subtle p-4 text-xs text-muted-foreground">
        Đề chưa có phần thi Listening nào.
      </div>
    )
  }

  const buildSegmentsFromTranscript = (section: BuilderSection): IDictationSegment[] => {
    const raw = (section.transcript ?? "").trim()
    if (!raw) return []
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, MAX_SEGMENTS)

    const targetSectionId = section.id ?? ""
    return lines.map((line, index) => {
      const match = line.match(SPEAKER_LINE_REGEX)
      const speaker = match ? match[1].trim().slice(0, 40) : undefined
      const text = (match ? match[2] : line).trim().slice(0, 1000)
      const startSec = index * 5
      const endSec = startSec + 5
      return {
        sectionId: targetSectionId,
        order: index + 1,
        ...(speaker ? { speaker } : {}),
        startSec,
        endSec,
        clozeText: text,
        blanks: [],
      }
    })
  }

  const handleGenerateFromTranscript = () => {
    if (!activeSection) return
    if (!isValidObjectId(activeSection.id)) {
      toast.error("Vui lòng lưu đề thi trước khi tạo đoạn dictation cho phần nghe mới.")
      return
    }
    const generated = buildSegmentsFromTranscript(activeSection)
    if (generated.length === 0) {
      toast.error("Phần nghe đã chọn chưa có nội dung Transcript.")
      return
    }
    if (segments.length > 0) {
      setConfirmReplaceOpen(true)
      return
    }
    onChange(generated)
    toast.success(`Đã tạo ${generated.length} đoạn từ Transcript.`)
  }

  const handleConfirmReplace = () => {
    if (!activeSection) return
    const generated = buildSegmentsFromTranscript(activeSection)
    onChange(generated)
    setConfirmReplaceOpen(false)
    toast.success(`Đã tạo lại ${generated.length} đoạn từ Transcript.`)
  }

  const handleAddManualSegment = () => {
    if (segments.length >= MAX_SEGMENTS) {
      toast.error(`Tối đa ${MAX_SEGMENTS} đoạn dictation.`)
      return
    }
    const targetSectionId = activeSection?.id ?? defaultSectionId
    if (!isValidObjectId(targetSectionId)) {
      toast.error("Vui lòng lưu đề thi trước khi thêm đoạn dictation.")
      return
    }
    const start = roundSec(audio.position)
    const end = roundSec(start + 5)
    const next: IDictationSegment = {
      sectionId: targetSectionId,
      order: segments.length + 1,
      speaker: "",
      startSec: start,
      endSec: end,
      clozeText: "",
      blanks: [],
    }
    onChange([...segments, next])
  }

  const updateSegment = (index: number, patch: Partial<IDictationSegment>) => {
    onChange(segments.map((seg, i) => (i === index ? { ...seg, ...patch } : seg)))
  }

  const removeSegment = (index: number) => {
    const next = segments
      .filter((_, i) => i !== index)
      .map((seg, i) => ({ ...seg, order: i + 1 }))
    onChange(next)
  }

  const moveSegment = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= segments.length) return
    const copy = [...segments]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    onChange(copy.map((seg, i) => ({ ...seg, order: i + 1 })))
  }

  const handleCreateBlankFromSelection = (index: number) => {
    const seg = segments[index]
    const el = textareaRefs.current[index]
    if (!seg || !el) return

    if (seg.blanks.length >= MAX_BLANKS_PER_SEGMENT) {
      toast.error(`Mỗi đoạn tối đa ${MAX_BLANKS_PER_SEGMENT} chỗ trống.`)
      return
    }

    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    if (end <= start) {
      toast.info("Hãy bôi đen từ hoặc cụm từ trong lời thoại để tạo chỗ trống.")
      return
    }

    const selectedText = seg.clozeText.slice(start, end)
    const trimmed = selectedText.trim()
    if (!trimmed || selectedText.includes("{{") || selectedText.includes("}}")) {
      toast.error("Vùng chọn không hợp lệ hoặc đã chứa chỗ trống khác.")
      return
    }

    const key = nextBlankKey(seg.blanks.map((b) => b.key))
    const leadingSpaces = selectedText.slice(0, selectedText.length - selectedText.trimStart().length)
    const trailingSpaces = selectedText.slice(selectedText.trimEnd().length)
    const nextCloze =
      seg.clozeText.slice(0, start) +
      leadingSpaces +
      `{{${key}}}` +
      trailingSpaces +
      seg.clozeText.slice(end)

    const nextBlanks: IDictationBlank[] = [
      ...seg.blanks,
      { key, acceptedAnswers: [trimmed] },
    ]
    updateSegment(index, { clozeText: nextCloze, blanks: nextBlanks })
  }

  const handleRemoveBlank = (segIndex: number, blankKey: string) => {
    const seg = segments[segIndex]
    if (!seg) return
    const blank = seg.blanks.find((b) => b.key === blankKey)
    const restoreText = blank?.acceptedAnswers[0] ?? ""
    const nextCloze = seg.clozeText.replace(`{{${blankKey}}}`, restoreText)
    const nextBlanks = seg.blanks.filter((b) => b.key !== blankKey)
    updateSegment(segIndex, { clozeText: nextCloze, blanks: nextBlanks })
  }

  const handleUpdateBlankAnswers = (
    segIndex: number,
    blankKey: string,
    acceptedAnswers: string[]
  ) => {
    const seg = segments[segIndex]
    if (!seg) return
    const nextBlanks = seg.blanks.map((b) =>
      b.key === blankKey ? { ...b, acceptedAnswers } : b
    )
    updateSegment(segIndex, { blanks: nextBlanks })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar + Preview Audio */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-bg-subtle p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label className="text-xs font-medium text-foreground">Phần nghe nguồn:</Label>
            <Select
              value={activeSection?.id ?? ""}
              onValueChange={setSelectedSectionId}
              disabled={disabled}
            >
              <SelectTrigger aria-label="Chọn phần nghe" className="h-8 w-48 bg-surface text-xs">
                <SelectValue placeholder="Chọn phần Listening" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {listeningSections.map((sec) => (
                    <SelectItem
                      key={sec.id ?? `part-${sec.part}`}
                      value={sec.id ?? ""}
                      disabled={!isValidObjectId(sec.id)}
                      className="text-xs"
                    >
                      Part {sec.part}: {sec.title}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={handleGenerateFromTranscript}
              className="h-8 text-xs"
            >
              <IconSparkles data-icon="inline-start" aria-hidden />
              Tạo đoạn từ Transcript
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || segments.length >= MAX_SEGMENTS}
              onClick={handleAddManualSegment}
              className="h-8 text-xs"
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              Thêm đoạn thủ công
            </Button>
          </div>
        </div>

        {previewAudioUrl ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
            <button
              type="button"
              onClick={audio.togglePlay}
              disabled={audio.error !== null}
              aria-label={audio.isPlaying ? "Tạm dừng nghe thử" : "Phát nghe thử"}
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {audio.isPlaying ? <IconPlayerPause size={15} /> : <IconPlayerPlay size={15} />}
            </button>
            <button
              type="button"
              onClick={() => audio.seek(audio.position - 5)}
              disabled={audio.error !== null}
              className="flex h-8 items-center justify-center rounded-md border border-border bg-bg-subtle px-2 font-mono text-xs font-semibold tabular-nums hover:bg-muted"
            >
              -5s
            </button>
            <button
              type="button"
              onClick={() => audio.seek(audio.position + 5)}
              disabled={audio.error !== null}
              className="flex h-8 items-center justify-center rounded-md border border-border bg-bg-subtle px-2 font-mono text-xs font-semibold tabular-nums hover:bg-muted"
            >
              +5s
            </button>
            <input
              type="range"
              min={0}
              max={audio.duration > 0 ? audio.duration : 0}
              step={0.1}
              value={Math.min(audio.position, audio.duration || 0)}
              onChange={(e) => audio.seek(Number(e.target.value))}
              aria-label="Thanh tua audio dictation"
              className="h-6 min-w-28 flex-1 cursor-pointer accent-primary"
            />
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
              {formatDuration(audio.position)} ({audio.position.toFixed(1)}s) /{" "}
              {formatDuration(audio.duration)}
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Chưa có file âm thanh cho phần nghe này để nghe thử và gắn mốc thời gian.
          </p>
        )}
      </div>

      {/* Segment List */}
      {segments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-bg-subtle px-4 py-8 text-center text-xs text-muted-foreground">
          Chưa có đoạn nghe điền lời thoại (Dictation) nào. Bấm &quot;Tạo đoạn từ Transcript&quot;
          hoặc &quot;Thêm đoạn thủ công&quot; để bắt đầu.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {segments.map((seg, idx) => {
            const invalidTime = seg.endSec <= seg.startSec
            const exceedsDuration = audio.duration > 0 && seg.endSec > audio.duration
            const placeholderKeys = extractPlaceholderKeys(seg.clozeText)
            const blankKeySet = new Set(seg.blanks.map((b) => b.key))
            const missingDefs = placeholderKeys.filter((k) => !blankKeySet.has(k))

            return (
              <div
                key={seg._id ?? `seg-${idx}`}
                className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="categoryBlue" className="font-mono text-xs tabular-nums">
                      Đoạn #{idx + 1}
                    </Badge>
                    <Input
                      value={seg.speaker ?? ""}
                      disabled={disabled}
                      maxLength={40}
                      onChange={(e) => updateSegment(idx, { speaker: e.target.value })}
                      placeholder="Người nói (VD: Receptionist)"
                      aria-label={`Người nói đoạn ${idx + 1}`}
                      className="h-7 w-44 text-xs"
                    />
                    {listeningSections.length > 1 && (
                      <Select
                        value={seg.sectionId}
                        disabled={disabled}
                        onValueChange={(val) => updateSegment(idx, { sectionId: val })}
                      >
                        <SelectTrigger className="h-7 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {listeningSections.map((sec) => (
                              <SelectItem
                                key={sec.id ?? sec.part}
                                value={sec.id ?? ""}
                                disabled={!isValidObjectId(sec.id)}
                                className="text-xs"
                              >
                                Part {sec.part}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled || !previewAudioUrl || invalidTime}
                      onClick={() => audio.playRange(seg.startSec, seg.endSec)}
                      className="h-7 text-xs"
                    >
                      <IconVolume data-icon="inline-start" aria-hidden />
                      Nghe đoạn
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled || idx === 0}
                      onClick={() => moveSegment(idx, -1)}
                      aria-label={`Đưa đoạn ${idx + 1} lên`}
                    >
                      <IconArrowUp size={14} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled || idx === segments.length - 1}
                      onClick={() => moveSegment(idx, 1)}
                      aria-label={`Đưa đoạn ${idx + 1} xuống`}
                    >
                      <IconArrowDown size={14} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      onClick={() => removeSegment(idx)}
                      aria-label={`Xóa đoạn ${idx + 1}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <IconTrash size={14} />
                    </Button>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`seg-start-${idx}`} className="text-[11px] text-muted-foreground">
                      Bắt đầu (s):
                    </Label>
                    <Input
                      id={`seg-start-${idx}`}
                      type="number"
                      step="0.1"
                      min={0}
                      max={7200}
                      disabled={disabled}
                      value={seg.startSec}
                      onChange={(e) =>
                        updateSegment(idx, { startSec: Number(e.target.value) || 0 })
                      }
                      className="h-7 w-20 font-mono text-xs tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled || !previewAudioUrl}
                      onClick={() => updateSegment(idx, { startSec: roundSec(audio.position) })}
                      className="h-7 px-2 text-[11px]"
                    >
                      Đặt bắt đầu
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`seg-end-${idx}`} className="text-[11px] text-muted-foreground">
                      Kết thúc (s):
                    </Label>
                    <Input
                      id={`seg-end-${idx}`}
                      type="number"
                      step="0.1"
                      min={0}
                      max={7200}
                      disabled={disabled}
                      value={seg.endSec}
                      onChange={(e) =>
                        updateSegment(idx, { endSec: Number(e.target.value) || 0 })
                      }
                      className="h-7 w-20 font-mono text-xs tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled || !previewAudioUrl}
                      onClick={() => updateSegment(idx, { endSec: roundSec(audio.position) })}
                      className="h-7 px-2 text-[11px]"
                    >
                      Đặt kết thúc
                    </Button>
                  </div>
                </div>

                {(invalidTime || exceedsDuration || missingDefs.length > 0) && (
                  <Alert variant="destructive" className="py-2">
                    <IconAlertTriangle aria-hidden />
                    <AlertDescription className="text-xs">
                      {invalidTime
                        ? "Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu."
                        : exceedsDuration
                          ? `Mốc kết thúc (${seg.endSec}s) vượt quá độ dài file âm thanh (${audio.duration.toFixed(1)}s).`
                          : `Thiếu định nghĩa đáp án cho placeholder: ${missingDefs.map((k) => `{{${k}}}`).join(", ")}.`}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Cloze Text + Create Blank */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor={`seg-cloze-${idx}`} className="text-xs font-medium">
                      Lời thoại &amp; Chỗ trống (bôi đen từ rồi bấm &quot;Tạo chỗ trống&quot;)
                    </Label>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={disabled || seg.blanks.length >= MAX_BLANKS_PER_SEGMENT}
                      onClick={() => handleCreateBlankFromSelection(idx)}
                      className="h-7 text-xs"
                    >
                      <IconHighlight data-icon="inline-start" aria-hidden />
                      Tạo chỗ trống
                    </Button>
                  </div>
                  <Textarea
                    id={`seg-cloze-${idx}`}
                    ref={(node) => {
                      textareaRefs.current[idx] = node
                    }}
                    rows={2}
                    maxLength={1000}
                    disabled={disabled}
                    value={seg.clozeText}
                    onChange={(e) => updateSegment(idx, { clozeText: e.target.value })}
                    placeholder="Nhập câu lời thoại rồi bôi đen từ cần ẩn..."
                    className="font-serif text-sm leading-relaxed"
                  />
                </div>

                {/* Blanks list */}
                {seg.blanks.length > 0 && (
                  <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle p-2.5">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Đáp án các chỗ trống ({seg.blanks.length}/{MAX_BLANKS_PER_SEGMENT})
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {seg.blanks.map((blank) => (
                        <div
                          key={blank.key}
                          className="flex flex-col gap-1.5 rounded-md border border-border bg-surface p-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="info" className="font-mono text-[11px]">
                              {`{{${blank.key}}}`}
                            </Badge>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={disabled}
                              aria-label={`Xóa chỗ trống ${blank.key}`}
                              onClick={() => handleRemoveBlank(idx, blank.key)}
                              className="size-6 text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={12} />
                            </Button>
                          </div>
                          <AcceptedAnswersField
                            answers={blank.acceptedAnswers}
                            disabled={disabled}
                            compact
                            placeholder="VD: 5 pm"
                            onCommit={(next) =>
                              handleUpdateBlankAnswers(idx, blank.key, next)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <AlertDialog open={confirmReplaceOpen} onOpenChange={setConfirmReplaceOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Thay thế các đoạn dictation hiện có?</AlertDialogTitle>
            <AlertDialogDescription>
              Thao tác này sẽ thay thế toàn bộ {segments.length} đoạn hiện tại bằng danh sách
              tách mới từ Transcript của phần nghe đang chọn.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmReplace}>
              Thay thế toàn bộ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
