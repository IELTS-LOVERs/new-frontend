"use client"

import * as React from "react"
import {
  IconChevronDown,
  IconChevronUp,
  IconClock,
  IconMicrophone,
  IconMusic,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import { MediaPicker } from "@/components/shared/media-picker"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import { ensureSpeakingSectionGroup } from "@/features/exams/lib/speaking-authoring"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { createClientId } from "@/lib/utils"
import type {
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
  RichDoc,
  SkillType,
  SpeakingSupport,
} from "@/lib/api/types"

type AudioPickerTarget =
  | { kind: "intro" }
  | { kind: "question"; questionId: string }
  | { kind: "sample"; questionId: string }

export interface SpeakingSectionEditorCardProps {
  exam: BuilderExam
  active: BuilderSection
  activeIndex: number
  examReadonly: boolean
  numbering: Map<string, number>
  skillIcon: Record<SkillType, TablerIcon>
  onRequestRemoveSection: (index: number) => void
  onUpdateSection: (index: number, patch: Partial<BuilderSection>) => void
  onUpdateSectionPart: (index: number, nextPart: number) => void
}

function clampInt(raw: string, min: number, max: number, fallback: number): number {
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

export function SpeakingSectionEditorCard({
  exam,
  active,
  activeIndex,
  examReadonly,
  numbering,
  skillIcon,
  onRequestRemoveSection,
  onUpdateSection,
  onUpdateSectionPart,
}: SpeakingSectionEditorCardProps) {
  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"
  const synced = ensureSpeakingSectionGroup(active)
  const group = synced.questionGroups![0]
  const part = synced.part
  const isPart2 = part === 2
  const config = group.config ?? {}
  const questions = group.questions ?? []
  const bulletPoints: string[] = Array.isArray(config.bulletPoints)
    ? (config.bulletPoints as unknown[]).map((b) => (typeof b === "string" ? b : ""))
    : []

  const introAudioMediaId =
    typeof config.introAudioMediaId === "string" ? config.introAudioMediaId : null
  const introAudioUrl =
    typeof config.introAudioUrl === "string" ? config.introAudioUrl : null

  const [audioPickerTarget, setAudioPickerTarget] =
    React.useState<AudioPickerTarget | null>(null)
  const [audioNames, setAudioNames] = React.useState<Record<string, string>>({})
  const [openSupportByQId, setOpenSupportByQId] = React.useState<Record<string, boolean>>({})
  const [vocabDraftByQId, setVocabDraftByQId] = React.useState<Record<string, string>>({})

  const commitGroup = React.useCallback(
    (updater: (prevGroup: BuilderQuestionGroup) => BuilderQuestionGroup) => {
      const base = ensureSpeakingSectionGroup(active)
      const currentGroup = base.questionGroups![0]
      const nextGroup = updater(currentGroup)
      onUpdateSection(activeIndex, {
        instructions: nextGroup.instructions,
        instructionsDoc: nextGroup.instructionsDoc ?? null,
        questionGroups: [nextGroup],
      })
    },
    [active, activeIndex, onUpdateSection]
  )

  const updateConfig = (patch: Record<string, unknown>) => {
    commitGroup((g) => ({
      ...g,
      config: { ...(g.config ?? {}), ...patch },
    }))
  }

  const updateQuestion = (questionId: string, patch: Partial<BuilderQuestionItem>) => {
    commitGroup((g) => ({
      ...g,
      questions: g.questions.map((q) => (q.id === questionId ? { ...q, ...patch } : q)),
    }))
  }

  const updateQuestionSupport = (
    questionId: string,
    updater: (prev: SpeakingSupport) => SpeakingSupport
  ) => {
    commitGroup((g) => ({
      ...g,
      questions: g.questions.map((q) => {
        if (q.id !== questionId) return q
        const nextSupport = updater(q.speakingSupport ?? {})
        return { ...q, speakingSupport: nextSupport }
      }),
    }))
  }

  const handleAddQuestion = () => {
    commitGroup((g) => {
      const maxQNum = g.questions.reduce((max, q) => Math.max(max, q.questionNumber || 0), 0)
      return {
        ...g,
        questions: [
          ...g.questions,
          {
            id: createClientId("speaking-q"),
            questionNumber: maxQNum + 1,
            prompt: "",
            promptDoc: null,
            acceptedAnswers: [],
            points: 1,
            mediaIds: [],
          },
        ],
      }
    })
  }

  const handleRemoveQuestion = (questionId: string) => {
    commitGroup((g) => ({
      ...g,
      questions: g.questions.filter((q) => q.id !== questionId),
    }))
  }

  const handleAddBullet = () => {
    if (bulletPoints.length >= 5) return
    updateConfig({ bulletPoints: [...bulletPoints, ""] })
  }

  const handleUpdateBullet = (idx: number, val: string) => {
    updateConfig({
      bulletPoints: bulletPoints.map((b, i) => (i === idx ? val : b)),
    })
  }

  const handleRemoveBullet = (idx: number) => {
    updateConfig({
      bulletPoints: bulletPoints.filter((_, i) => i !== idx),
    })
  }

  const showSpeakingSupport = exam.kind === "practice"

  return (
    <Card className="border-border">
      <CardHeader className="items-center border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
            {React.createElement(skillIcon[active.skill] ?? IconMicrophone, {
              size: 16,
              className: "shrink-0 text-primary",
            })}
            <span className="truncate">Speaking · {active.title}</span>
          </CardTitle>
          <Badge variant="categoryYellow" className="hidden text-[11px] font-medium sm:inline-flex">
            {isPart2
              ? "Part 2 — Cue Card"
              : part === 3
                ? "Part 3 — Thảo luận"
                : "Part 1 — Phỏng vấn"}
          </Badge>
        </div>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={examReadonly}
            className="text-muted-foreground hover:text-destructive"
            onClick={() => onRequestRemoveSection(activeIndex)}
            aria-label="Xoá phần này"
          >
            <IconTrash />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="speaking-section-title" className="text-xs font-medium">
              Tiêu đề phần
            </Label>
            <Input
              id="speaking-section-title"
              value={active.title}
              disabled={examReadonly}
              onChange={(e) => onUpdateSection(activeIndex, { title: e.target.value })}
              placeholder={`Speaking Part ${part}`}
              className="h-9 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="speaking-section-part" className="text-xs font-medium">
              Phần Speaking
            </Label>
            <Select
              value={String(part)}
              disabled={examReadonly}
              onValueChange={(value) => onUpdateSectionPart(activeIndex, Number(value))}
            >
              <SelectTrigger
                id="speaking-section-part"
                aria-label="Chọn phần Speaking"
                className="w-full text-sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {Array.from({ length: MAX_PARTS.speaking }, (_, idx) => idx + 1).map((num) => {
                    const usedByOther = exam.sections.some(
                      (s, idx) => idx !== activeIndex && s.skill === "speaking" && s.part === num
                    )
                    return (
                      <SelectItem key={num} value={String(num)} disabled={usedByOther}>
                        Part {num}
                        {usedByOther ? " (đã có)" : ""}
                      </SelectItem>
                    )
                  })}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="speaking-instructions" className="text-xs font-medium">
            Hướng dẫn / Chủ đề (tuỳ chọn)
          </Label>
          {richEditorEnabled ? (
            <RichTextEditor
              key={`speaking-instructions-${active.id ?? activeIndex}-${part}`}
              value={group.instructionsDoc ?? null}
              legacyText={group.instructions ?? ""}
              richMedia={exam.richMedia}
              disabled={examReadonly}
              compact
              minHeight={72}
              placeholder={
                isPart2
                  ? "VD: You will have to talk about the topic for 1 to 2 minutes..."
                  : "VD: Chủ đề Hometown & Daily Routine..."
              }
              ariaLabel="Hướng dẫn phần Speaking"
              onChange={(doc, plainText) =>
                commitGroup((g) => ({
                  ...g,
                  instructionsDoc: doc,
                  instructions: plainText,
                }))
              }
            />
          ) : (
            <Textarea
              id="speaking-instructions"
              value={group.instructions ?? ""}
              disabled={examReadonly}
              rows={2}
              placeholder={
                isPart2
                  ? "VD: You will have to talk about the topic for 1 to 2 minutes..."
                  : "VD: Chủ đề Hometown & Daily Routine..."
              }
              onChange={(e) =>
                commitGroup((g) => ({
                  ...g,
                  instructions: e.target.value,
                  instructionsDoc: null,
                }))
              }
              className="resize-y text-xs leading-relaxed"
            />
          )}
        </div>

        {/* Timing & Intro Audio Config */}
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/15 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <IconClock size={15} className="text-primary" aria-hidden />
            <span>
              {isPart2
                ? "Cấu hình thời gian Part 2 (Chuẩn bị & Nói)"
                : `Cấu hình thời gian & Audio giới thiệu Part ${part}`}
            </span>
          </div>

          {isPart2 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="speaking-prep-time" className="text-xs">
                  Thời gian chuẩn bị (giây · 15–120)
                </Label>
                <Input
                  id="speaking-prep-time"
                  type="number"
                  min={15}
                  max={120}
                  disabled={examReadonly}
                  value={
                    typeof config.prepTimeSeconds === "number" ? config.prepTimeSeconds : 60
                  }
                  onChange={(e) =>
                    updateConfig({
                      prepTimeSeconds: clampInt(e.target.value, 15, 120, 60),
                    })
                  }
                  className="h-9 font-mono text-sm tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="speaking-speak-time" className="text-xs">
                  Thời gian nói tối đa (giây · 30–180)
                </Label>
                <Input
                  id="speaking-speak-time"
                  type="number"
                  min={30}
                  max={180}
                  disabled={examReadonly}
                  value={
                    typeof config.speakTimeSeconds === "number" ? config.speakTimeSeconds : 120
                  }
                  onChange={(e) =>
                    updateConfig({
                      speakTimeSeconds: clampInt(e.target.value, 30, 180, 120),
                    })
                  }
                  className="h-9 font-mono text-sm tabular-nums"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="speaking-answer-time" className="text-xs">
                  Thời gian trả lời mỗi câu (giây · 10–180)
                </Label>
                <Input
                  id="speaking-answer-time"
                  type="number"
                  min={10}
                  max={180}
                  disabled={examReadonly}
                  value={
                    typeof config.answerTimeSeconds === "number"
                      ? config.answerTimeSeconds
                      : part === 3
                        ? 60
                        : 30
                  }
                  onChange={(e) =>
                    updateConfig({
                      answerTimeSeconds: clampInt(
                        e.target.value,
                        10,
                        180,
                        part === 3 ? 60 : 30
                      ),
                    })
                  }
                  className="h-9 font-mono text-sm tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Audio giới thiệu Part (tuỳ chọn)</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={examReadonly}
                    className="h-9 gap-1.5 text-xs"
                    onClick={() => setAudioPickerTarget({ kind: "intro" })}
                  >
                    <IconMusic size={14} aria-hidden />
                    <span>
                      {introAudioMediaId ? "Đổi audio giới thiệu" : "Chọn audio giới thiệu"}
                    </span>
                  </Button>
                  {introAudioMediaId && (
                    <Badge variant="secondary" className="gap-1.5 text-[11px]">
                      <span className="max-w-[140px] truncate">
                        {audioNames[introAudioMediaId] ??
                          (introAudioUrl ? "Đã gắn audio" : `ID: ${introAudioMediaId.slice(-6)}`)}
                      </span>
                      {!examReadonly && (
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({ introAudioMediaId: undefined, introAudioUrl: undefined })
                          }
                          aria-label="Xoá audio giới thiệu"
                          className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
                        >
                          <IconX size={12} />
                        </button>
                      )}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}

          {isPart2 && (
            <div className="flex flex-col gap-1.5 border-t border-border pt-2.5">
              <Label className="text-xs">Audio giới thiệu Part 2 (tuỳ chọn)</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={examReadonly}
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => setAudioPickerTarget({ kind: "intro" })}
                >
                  <IconMusic size={14} aria-hidden />
                  <span>
                    {introAudioMediaId ? "Đổi audio giới thiệu" : "Chọn audio giới thiệu"}
                  </span>
                </Button>
                {introAudioMediaId && (
                  <Badge variant="secondary" className="gap-1.5 text-[11px]">
                    <span className="max-w-[160px] truncate">
                      {audioNames[introAudioMediaId] ??
                        (introAudioUrl ? "Đã gắn audio" : `ID: ${introAudioMediaId.slice(-6)}`)}
                    </span>
                    {!examReadonly && (
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({ introAudioMediaId: undefined, introAudioUrl: undefined })
                        }
                        aria-label="Xoá audio giới thiệu"
                        className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
                      >
                        <IconX size={12} />
                      </button>
                    )}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Part 2 Warning if > 1 question */}
        {isPart2 && questions.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <span>
              Speaking Part 2 chỉ được phép có đúng 1 câu hỏi (Cue Card). Hiện có {questions.length}{" "}
              câu.
            </span>
            {!examReadonly && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 border-destructive/40 text-xs text-destructive hover:bg-destructive/10"
                onClick={() =>
                  commitGroup((g) => ({
                    ...g,
                    questions: g.questions.slice(0, 1),
                  }))
                }
              >
                Giữ lại câu 1
              </Button>
            )}
          </div>
        )}

        {/* Questions List */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-bold text-foreground">
              {isPart2
                ? "Cue Card (Thẻ gợi ý Part 2)"
                : `Danh sách câu hỏi (${questions.length})`}
            </Label>
            {!isPart2 && !examReadonly && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddQuestion}
                className="h-7 gap-1 border-primary/30 text-xs text-primary"
              >
                <IconPlus size={12} aria-hidden /> Thêm câu hỏi
              </Button>
            )}
          </div>

          {questions.map((q) => {
            const qNum = numbering.get(q.id) ?? q.questionNumber
            const questionAudioId = q.mediaIds?.[0] ?? null
            const support = q.speakingSupport ?? {}
            const isSupportOpen = openSupportByQId[q.id] ?? false
            const suggestedVocab = Array.isArray(support.suggestedVocabulary)
              ? support.suggestedVocabulary
              : []
            const sentenceTimings = Array.isArray(support.sampleSentenceTimings)
              ? support.sampleSentenceTimings
              : []
            const vocabDraft = vocabDraftByQId[q.id] ?? ""

            const handleAddVocab = () => {
              const phrase = vocabDraft.trim().slice(0, 60)
              if (!phrase || suggestedVocab.length >= 12) return
              if (suggestedVocab.includes(phrase)) {
                setVocabDraftByQId((prev) => ({ ...prev, [q.id]: "" }))
                return
              }
              updateQuestionSupport(q.id, (prev) => ({
                ...prev,
                suggestedVocabulary: [...(prev.suggestedVocabulary ?? []), phrase],
              }))
              setVocabDraftByQId((prev) => ({ ...prev, [q.id]: "" }))
            }

            return (
              <div
                key={q.id}
                className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary">
                    {qNum}
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <Label className="text-xs font-medium">
                        {isPart2 ? "Đề bài Cue Card (Describe...)" : `Nội dung câu hỏi ${qNum}`}
                      </Label>
                      {richEditorEnabled ? (
                        <RichTextEditor
                          key={`speaking-prompt-${q.id}`}
                          value={q.promptDoc ?? null}
                          legacyText={q.prompt ?? ""}
                          richMedia={exam.richMedia}
                          disabled={examReadonly}
                          compact={!isPart2}
                          minHeight={isPart2 ? 110 : 72}
                          placeholder={
                            isPart2
                              ? "VD: Describe a place you visited that left a strong impression on you."
                              : "Nhập câu hỏi Speaking..."
                          }
                          ariaLabel={
                            isPart2 ? "Nội dung Cue Card" : `Nội dung câu hỏi Speaking ${qNum}`
                          }
                          onChange={(doc, plainText) =>
                            updateQuestion(q.id, {
                              promptDoc: doc,
                              prompt: plainText,
                            })
                          }
                        />
                      ) : (
                        <Textarea
                          aria-label={
                            isPart2 ? "Nội dung Cue Card" : `Nội dung câu hỏi Speaking ${qNum}`
                          }
                          value={q.prompt ?? ""}
                          disabled={examReadonly}
                          rows={isPart2 ? 3 : 2}
                          placeholder={
                            isPart2
                              ? "VD: Describe a place you visited that left a strong impression on you."
                              : "Nhập câu hỏi Speaking..."
                          }
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              prompt: e.target.value,
                              promptDoc: null,
                            })
                          }
                          className="resize-y text-sm"
                        />
                      )}
                    </div>

                    {/* Part 2 Bullet Points ("You should say:") */}
                    {isPart2 && (
                      <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/15 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs font-medium">
                            Các ý gợi ý (You should say · tối đa 5 ý)
                          </Label>
                          {!examReadonly && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={bulletPoints.length >= 5}
                              onClick={handleAddBullet}
                              className="h-7 gap-1 text-xs"
                            >
                              <IconPlus size={12} aria-hidden /> Thêm ý
                            </Button>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {bulletPoints.map((bp, bIdx) => (
                            <div key={bIdx} className="flex items-center gap-2">
                              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                {bIdx + 1}.
                              </span>
                              <Input
                                aria-label={`Ý gợi ý ${bIdx + 1}`}
                                value={bp}
                                disabled={examReadonly}
                                placeholder="VD: where it was..."
                                onChange={(e) => handleUpdateBullet(bIdx, e.target.value)}
                                className="h-8 flex-1 text-xs"
                              />
                              {!examReadonly && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Xoá ý gợi ý ${bIdx + 1}`}
                                  onClick={() => handleRemoveBullet(bIdx)}
                                  className="size-7 text-muted-foreground hover:text-destructive"
                                >
                                  <IconX size={13} />
                                </Button>
                              )}
                            </div>
                          ))}
                          {bulletPoints.length === 0 && (
                            <p className="text-[11px] text-muted-foreground">
                              Chưa có ý gợi ý nào. Bấm &ldquo;Thêm ý&rdquo; để nhập tối đa 5 gợi ý.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Per-question Audio */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/10 px-3 py-2">
                      <span className="text-xs text-muted-foreground">
                        Audio đọc câu hỏi (tuỳ chọn)
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {questionAudioId && (
                          <Badge variant="secondary" className="gap-1.5 text-[11px]">
                            <span className="max-w-[140px] truncate">
                              {audioNames[questionAudioId] ?? `Audio: ${questionAudioId.slice(-6)}`}
                            </span>
                            {!examReadonly && (
                              <button
                                type="button"
                                aria-label={`Xoá audio câu hỏi ${qNum}`}
                                onClick={() => updateQuestion(q.id, { mediaIds: [] })}
                                className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
                              >
                                <IconX size={12} />
                              </button>
                            )}
                          </Badge>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={examReadonly}
                          onClick={() =>
                            setAudioPickerTarget({ kind: "question", questionId: q.id })
                          }
                          className="h-7 gap-1 text-xs"
                        >
                          <IconMusic size={12} aria-hidden />
                          <span>{questionAudioId ? "Đổi audio" : "Chọn audio"}</span>
                        </Button>
                      </div>
                    </div>

                    {/* Practice Speaking Support Collapsible */}
                    {showSpeakingSupport && (
                      <Collapsible
                        open={isSupportOpen}
                        onOpenChange={(open) =>
                          setOpenSupportByQId((prev) => ({ ...prev, [q.id]: open }))
                        }
                        className="rounded-lg border border-border bg-muted/15"
                      >
                        <CollapsibleTrigger asChild>
                          <button
                            type="button"
                            className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted/30"
                          >
                            <span className="flex items-center gap-1.5">
                              <IconSparkles size={14} className="text-primary" aria-hidden />
                              <span>Hỗ trợ luyện nói (Bài mẫu · Builder 4 bước · Từ vựng)</span>
                            </span>
                            {isSupportOpen ? (
                              <IconChevronUp size={14} className="text-muted-foreground" />
                            ) : (
                              <IconChevronDown size={14} className="text-muted-foreground" />
                            )}
                          </button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="flex flex-col gap-3.5 border-t border-border p-3">
                          {/* Sample Answer Text / RichDoc */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-medium">
                              Câu trả lời mẫu (Sample Answer)
                            </Label>
                            {richEditorEnabled ? (
                              <RichTextEditor
                                key={`speaking-sample-${q.id}`}
                                value={(support.sampleAnswerDoc as RichDoc | null | undefined) ?? null}
                                legacyText={support.sampleAnswerText ?? ""}
                                richMedia={exam.richMedia}
                                disabled={examReadonly}
                                compact
                                minHeight={96}
                                placeholder="Nhập bài nói mẫu để học viên tham khảo và luyện Shadowing..."
                                ariaLabel={`Bài mẫu câu ${qNum}`}
                                onChange={(doc, plainText) =>
                                  updateQuestionSupport(q.id, (prev) => ({
                                    ...prev,
                                    sampleAnswerDoc: doc,
                                    sampleAnswerText: plainText,
                                  }))
                                }
                              />
                            ) : (
                              <Textarea
                                aria-label={`Bài mẫu câu ${qNum}`}
                                value={support.sampleAnswerText ?? ""}
                                disabled={examReadonly}
                                rows={3}
                                placeholder="Nhập bài nói mẫu..."
                                onChange={(e) =>
                                  updateQuestionSupport(q.id, (prev) => ({
                                    ...prev,
                                    sampleAnswerText: e.target.value,
                                    sampleAnswerDoc: null,
                                  }))
                                }
                                className="resize-y text-xs leading-relaxed"
                              />
                            )}
                          </div>

                          {/* Sample Audio */}
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2">
                            <span className="text-xs font-medium">Audio bài mẫu (Shadowing)</span>
                            <div className="flex flex-wrap items-center gap-2">
                              {support.sampleAnswerAudioMediaId && (
                                <Badge variant="secondary" className="gap-1.5 text-[11px]">
                                  <span className="max-w-[140px] truncate">
                                    {audioNames[support.sampleAnswerAudioMediaId] ??
                                      `Audio: ${support.sampleAnswerAudioMediaId.slice(-6)}`}
                                  </span>
                                  {!examReadonly && (
                                    <button
                                      type="button"
                                      aria-label={`Xoá audio bài mẫu câu ${qNum}`}
                                      onClick={() =>
                                        updateQuestionSupport(q.id, (prev) => ({
                                          ...prev,
                                          sampleAnswerAudioMediaId: undefined,
                                        }))
                                      }
                                      className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
                                    >
                                      <IconX size={12} />
                                    </button>
                                  )}
                                </Badge>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={examReadonly}
                                onClick={() =>
                                  setAudioPickerTarget({ kind: "sample", questionId: q.id })
                                }
                                className="h-7 gap-1 text-xs"
                              >
                                <IconMusic size={12} aria-hidden />
                                <span>
                                  {support.sampleAnswerAudioMediaId
                                    ? "Đổi audio mẫu"
                                    : "Chọn audio mẫu"}
                                </span>
                              </Button>
                            </div>
                          </div>

                          {/* Optional Sentence Timings */}
                          <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <Label className="text-xs font-medium">
                                Mốc thời gian từng câu Shadowing (tuỳ chọn · giây)
                              </Label>
                              {!examReadonly && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    updateQuestionSupport(q.id, (prev) => ({
                                      ...prev,
                                      sampleSentenceTimings: [
                                        ...(prev.sampleSentenceTimings ?? []),
                                        { start: 0, end: 5 },
                                      ],
                                    }))
                                  }
                                  className="h-6 gap-1 px-2 text-[11px]"
                                >
                                  <IconPlus size={11} aria-hidden /> Thêm mốc
                                </Button>
                              )}
                            </div>
                            {sentenceTimings.length > 0 && (
                              <div className="flex flex-col gap-1.5">
                                {sentenceTimings.map((t, tIdx) => (
                                  <div key={tIdx} className="flex items-center gap-2 text-xs">
                                    <span className="w-12 font-mono text-[11px] text-muted-foreground tabular-nums">
                                      Câu {tIdx + 1}
                                    </span>
                                    <Input
                                      type="number"
                                      min={0}
                                      step="0.1"
                                      disabled={examReadonly}
                                      aria-label={`Mốc bắt đầu câu ${tIdx + 1}`}
                                      value={t.start}
                                      onChange={(e) => {
                                        const start = Math.max(0, Number(e.target.value) || 0)
                                        updateQuestionSupport(q.id, (prev) => ({
                                          ...prev,
                                          sampleSentenceTimings: (
                                            prev.sampleSentenceTimings ?? []
                                          ).map((row, rIdx) =>
                                            rIdx === tIdx
                                              ? { start, end: Math.max(start, row.end) }
                                              : row
                                          ),
                                        }))
                                      }}
                                      className="h-7 w-24 font-mono text-xs tabular-nums"
                                    />
                                    <span className="text-muted-foreground">→</span>
                                    <Input
                                      type="number"
                                      min={0}
                                      step="0.1"
                                      disabled={examReadonly}
                                      aria-label={`Mốc kết thúc câu ${tIdx + 1}`}
                                      value={t.end}
                                      onChange={(e) => {
                                        const end = Math.max(t.start, Number(e.target.value) || 0)
                                        updateQuestionSupport(q.id, (prev) => ({
                                          ...prev,
                                          sampleSentenceTimings: (
                                            prev.sampleSentenceTimings ?? []
                                          ).map((row, rIdx) =>
                                            rIdx === tIdx ? { ...row, end } : row
                                          ),
                                        }))
                                      }}
                                      className="h-7 w-24 font-mono text-xs tabular-nums"
                                    />
                                    {!examReadonly && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={`Xoá mốc ${tIdx + 1}`}
                                        onClick={() =>
                                          updateQuestionSupport(q.id, (prev) => ({
                                            ...prev,
                                            sampleSentenceTimings: (
                                              prev.sampleSentenceTimings ?? []
                                            ).filter((_, rIdx) => rIdx !== tIdx),
                                          }))
                                        }
                                        className="size-7 text-muted-foreground hover:text-destructive"
                                      >
                                        <IconX size={12} />
                                      </Button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Builder 4 bước */}
                          <div className="flex flex-col gap-2">
                            <Label className="text-xs font-medium">
                              Gợi ý Builder 4 bước (mỗi ô tối đa 500 ký tự)
                            </Label>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {(
                                [
                                  {
                                    key: "directAnswer",
                                    label: "Trả lời trực tiếp",
                                    placeholder: "Ý chính trả lời thẳng câu hỏi...",
                                  },
                                  {
                                    key: "reason",
                                    label: "Lý do",
                                    placeholder: "Giải thích nguyên nhân / động lực...",
                                  },
                                  {
                                    key: "example",
                                    label: "Ví dụ",
                                    placeholder: "Ví dụ cụ thể minh hoạ...",
                                  },
                                  {
                                    key: "conclusion",
                                    label: "Kết luận",
                                    placeholder: "Câu chốt / cảm nhận mở rộng...",
                                  },
                                ] as const
                              ).map((field) => (
                                <div key={field.key} className="flex flex-col gap-1">
                                  <Label
                                    htmlFor={`builder-${q.id}-${field.key}`}
                                    className="text-[11px] text-muted-foreground"
                                  >
                                    {field.label}
                                  </Label>
                                  <Textarea
                                    id={`builder-${q.id}-${field.key}`}
                                    rows={2}
                                    maxLength={500}
                                    disabled={examReadonly}
                                    placeholder={field.placeholder}
                                    value={support.builder?.[field.key] ?? ""}
                                    onChange={(e) =>
                                      updateQuestionSupport(q.id, (prev) => ({
                                        ...prev,
                                        builder: {
                                          ...(prev.builder ?? {}),
                                          [field.key]: e.target.value,
                                        },
                                      }))
                                    }
                                    className="resize-y bg-surface text-xs"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Suggested Vocabulary (<= 12) */}
                          <div className="flex flex-col gap-2">
                            <Label
                              htmlFor={`vocab-input-${q.id}`}
                              className="text-xs font-medium"
                            >
                              Từ vựng gợi ý ({suggestedVocab.length}/12 cụm)
                            </Label>
                            {!examReadonly && (
                              <div className="flex gap-2">
                                <Input
                                  id={`vocab-input-${q.id}`}
                                  value={vocabDraft}
                                  maxLength={60}
                                  disabled={suggestedVocab.length >= 12}
                                  placeholder="Nhập cụm từ (VD: breathtaking scenery) rồi bấm Thêm..."
                                  onChange={(e) =>
                                    setVocabDraftByQId((prev) => ({
                                      ...prev,
                                      [q.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault()
                                      handleAddVocab()
                                    }
                                  }}
                                  className="h-8 flex-1 bg-surface text-xs"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={!vocabDraft.trim() || suggestedVocab.length >= 12}
                                  onClick={handleAddVocab}
                                  className="h-8 text-xs"
                                >
                                  Thêm
                                </Button>
                              </div>
                            )}
                            {suggestedVocab.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {suggestedVocab.map((phrase, vIdx) => (
                                  <Badge
                                    key={`${phrase}-${vIdx}`}
                                    variant="secondary"
                                    className="gap-1 px-2 py-0.5 text-xs"
                                  >
                                    <span>{phrase}</span>
                                    {!examReadonly && (
                                      <button
                                        type="button"
                                        aria-label={`Xoá từ vựng ${phrase}`}
                                        onClick={() =>
                                          updateQuestionSupport(q.id, (prev) => ({
                                            ...prev,
                                            suggestedVocabulary: (
                                              prev.suggestedVocabulary ?? []
                                            ).filter((_, idx) => idx !== vIdx),
                                          }))
                                        }
                                        className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
                                      >
                                        <IconX size={11} />
                                      </button>
                                    )}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </div>

                  {!isPart2 && !examReadonly && questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Xoá câu hỏi ${qNum}`}
                      onClick={() => handleRemoveQuestion(q.id)}
                      className="mt-0.5 text-muted-foreground hover:text-destructive"
                    >
                      <IconTrash size={14} />
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>

      <MediaPicker
        open={audioPickerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAudioPickerTarget(null)
        }}
        type="audio"
        onSelect={(asset) => {
          if (!audioPickerTarget) return
          setAudioNames((prev) => ({
            ...prev,
            [asset.id]: asset.originalName || "Audio đã chọn",
          }))
          if (audioPickerTarget.kind === "intro") {
            updateConfig({ introAudioMediaId: asset.id, introAudioUrl: asset.url })
          } else if (audioPickerTarget.kind === "question") {
            updateQuestion(audioPickerTarget.questionId, { mediaIds: [asset.id] })
          } else if (audioPickerTarget.kind === "sample") {
            updateQuestionSupport(audioPickerTarget.questionId, (prev) => ({
              ...prev,
              sampleAnswerAudioMediaId: asset.id,
            }))
          }
          setAudioPickerTarget(null)
        }}
      />
    </Card>
  )
}
