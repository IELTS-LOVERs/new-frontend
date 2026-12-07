"use client"

import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { MediaPicker } from "@/components/shared/media-picker"
import { useExamAudioPlayer } from "@/features/exam-engine/hooks/use-audio-player"
import {
  VocabularyCardDialog,
  VOCABULARY_POS_LABELS,
} from "@/features/exams/components/vocabulary-card-dialog"
import { isValidObjectId } from "@/features/exams/lib/exam-builder-helpers"
import {
  LESSON_STEP_LABEL,
  computeLessonSteps,
} from "@/features/lesson-flow/lib/lesson-steps"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"
import {
  updateExamLessonApi,
  type LessonQuestionGroupPayload,
  type UpdateExamLessonPayload,
  type UpdateExamLessonResponse,
} from "@/lib/api/exams"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import { formatDuration } from "@/lib/format"
import type {
  BuilderExam,
  BuilderSection,
  IDictationSegment,
  IExamPostSubmissionResources,
  IExamVocabularyItem,
  ILessonPostVocabulary,
  IPracticeFlow,
  IWritingCollocation,
  IWritingSupport,
  QuestionGroup,
  RichDoc,
  VocabularyPartOfSpeech,
} from "@/lib/api/types"
import {
  IconAlertCircle,
  IconArrowRight,
  IconBook,
  IconClock,
  IconCopy,
  IconDeviceFloppy,
  IconEdit,
  IconHeadphones,
  IconInfoCircle,
  IconMusic,
  IconPhoto,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconSparkles,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { DictationSegmentEditor } from "./dictation-segment-editor"
import {
  LessonSwitch,
  ObjectiveGroupListEditor,
  PostVocabularyEditor,
  normalizeLessonQuestionGroups,
} from "./post-vocabulary-editor"

const MAX_VOCAB_CARDS = 40

const POS_BADGE_VARIANT: Record<
  VocabularyPartOfSpeech,
  "categoryBlue" | "categoryGreen" | "categoryOrange" | "categoryPurple" | "categoryTeal" | "categoryYellow" | "categoryPink" | "categoryCyan" | "categoryGray"
> = {
  noun: "categoryBlue",
  verb: "categoryGreen",
  adjective: "categoryOrange",
  adverb: "categoryPurple",
  phrase: "categoryTeal",
  phrasal_verb: "categoryCyan",
  idiom: "categoryPink",
  preposition: "categoryYellow",
  conjunction: "categoryGray",
  other: "categoryGray",
}

function cloneCards(cards?: IExamVocabularyItem[] | null): IExamVocabularyItem[] {
  return (cards ?? []).map((c) => {
    const raw = c as IExamVocabularyItem & { id?: string }
    const resolvedId = raw._id || raw.id
    return {
      ...raw,
      ...(resolvedId && isValidObjectId(resolvedId) ? { _id: resolvedId } : {}),
      examples: raw.examples ? [...raw.examples] : undefined,
      synonyms: raw.synonyms ? [...raw.synonyms] : undefined,
      antonyms: raw.antonyms ? [...raw.antonyms] : undefined,
    }
  })
}

function toLessonGroupPayload(groups: QuestionGroup[]): LessonQuestionGroupPayload[] {
  return groups.map((g) => ({
    ...(isValidObjectId(g.id) ? { _id: g.id } : {}),
    groupType: g.groupType,
    instructions: g.instructions ?? "",
    ...(g.instructionsDoc ? { instructionsDoc: g.instructionsDoc } : {}),
    config: g.config ?? {},
    questions: g.questions.map((q) => ({
      ...(isValidObjectId(q.id) ? { _id: q.id } : {}),
      questionNumber: q.questionNumber,
      prompt: q.prompt ?? "",
      ...(q.promptDoc ? { promptDoc: q.promptDoc } : {}),
      acceptedAnswers: (q.acceptedAnswers ?? []).map((a) => a.trim()).filter(Boolean),
      points: q.points ?? 1,
      ...(q.explanation ? { explanation: q.explanation } : {}),
      ...(q.explanationDoc ? { explanationDoc: q.explanationDoc } : {}),
      ...(q.mediaIds ? { mediaIds: q.mediaIds } : {}),
    })),
  }))
}

function validateGroupsHaveAnswers(groups: QuestionGroup[], sectionLabel: string): string | null {
  for (const g of groups) {
    if (g.groupType === "writing_task_1" || g.groupType === "writing_task_2") {
      return `${sectionLabel}: Chỉ hỗ trợ dạng câu hỏi khách quan.`
    }
    if (g.questions.length === 0) {
      return `${sectionLabel}: Mỗi nhóm câu hỏi cần ít nhất 1 câu.`
    }
    for (const q of g.questions) {
      const valid = (q.acceptedAnswers ?? []).filter((a) => a.trim().length > 0)
      if (valid.length === 0) {
        return `${sectionLabel}: Câu #${q.questionNumber} chưa có đáp án đúng.`
      }
    }
  }
  return null
}

function IntroPreviewPlayer({
  label,
  audioUrl,
  seconds,
  disabled,
  canPersist = true,
  onChangeSeconds,
}: {
  label: string
  audioUrl: string
  seconds: number | null
  disabled?: boolean
  canPersist?: boolean
  onChangeSeconds: (next: number | null) => void
}) {
  const player = useExamAudioPlayer(audioUrl, { mode: "practice" })

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-bg-subtle p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <IconMusic size={14} className="text-primary" aria-hidden />
          {label}
        </span>
        {typeof seconds === "number" && seconds > 0 && (
          <Badge variant="info" className="font-mono text-[11px] tabular-nums">
            Mốc Intro: {formatDuration(seconds)} ({seconds}s)
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
        <button
          type="button"
          onClick={player.togglePlay}
          disabled={disabled || player.error !== null}
          aria-label={player.isPlaying ? "Tạm dừng" : "Phát"}
          className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {player.isPlaying ? <IconPlayerPause size={15} /> : <IconPlayerPlay size={15} />}
        </button>

        <input
          type="range"
          min={0}
          max={player.duration > 0 ? player.duration : 0}
          step={0.1}
          value={Math.min(player.position, player.duration || 0)}
          onChange={(e) => player.seek(Number(e.target.value))}
          disabled={disabled || player.duration <= 0}
          aria-label={`Tua ${label}`}
          className="h-6 min-w-28 flex-1 cursor-pointer accent-primary"
        />

        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {formatDuration(player.position)} ({player.position.toFixed(1)}s) /{" "}
          {formatDuration(player.duration)}
        </span>
      </div>

      {!canPersist && (
        <p className="text-[11px] text-[var(--warning)]">
          Hãy bấm &quot;Lưu thay đổi&quot; trên thanh tiêu đề trước khi gắn mốc Intro cho phần thi mới tạo.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Label className="text-xs text-muted-foreground">Mốc kết thúc Intro (giây):</Label>
        <Input
          type="number"
          min={0}
          max={600}
          step="0.5"
          disabled={disabled || !canPersist}
          value={seconds ?? ""}
          placeholder="0"
          onChange={(e) => {
            const raw = e.target.value.trim()
            if (!raw) {
              onChangeSeconds(null)
              return
            }
            const parsed = Math.min(600, Math.max(0, Number(raw)))
            onChangeSeconds(Number.isFinite(parsed) ? parsed : null)
          }}
          className="h-8 w-24 bg-surface font-mono text-xs tabular-nums"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || !canPersist}
          onClick={() =>
            onChangeSeconds(Math.min(600, Math.round(player.position * 10) / 10))
          }
          className="h-8 text-xs"
        >
          <IconClock data-icon="inline-start" aria-hidden />
          Đặt mốc kết thúc Intro = vị trí hiện tại
        </Button>
        {typeof seconds === "number" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || !canPersist}
            onClick={() => onChangeSeconds(null)}
            className="h-8 text-xs text-muted-foreground hover:text-destructive"
          >
            Xóa mốc
          </Button>
        )}
      </div>
    </div>
  )
}

export interface LessonContentPanelProps {
  exam: BuilderExam
  resources?: IExamPostSubmissionResources
  disabled?: boolean
  onLessonSynced: (updated: UpdateExamLessonResponse) => void
}

export function LessonContentPanel({
  exam,
  resources,
  disabled = false,
  onLessonSynced,
}: LessonContentPanelProps) {
  const queryClient = useQueryClient()
  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"

  const listeningSections = React.useMemo(
    () => exam.sections.filter((s) => s.skill === "listening"),
    [exam.sections]
  )
  const hasListening = listeningSections.length > 0
  const hasReading = exam.sections.some((s) => s.skill === "reading")
  const hasWriting = exam.sections.some((s) => s.skill === "writing")

  const [writingSupport, setWritingSupport] = React.useState<IWritingSupport>(() => ({
    collocations: (exam.lessonContent?.writingSupport?.collocations ?? []).map((c) => ({
      ...c,
      ...(c._id && isValidObjectId(c._id) ? { _id: c._id } : {}),
    })),
    outlineTips: {
      task1: [...(exam.lessonContent?.writingSupport?.outlineTips?.task1 ?? [])],
      task2: [...(exam.lessonContent?.writingSupport?.outlineTips?.task2 ?? [])],
    },
  }))

  // Local draft state synced from exam
  const [swapStep3And4, setSwapStep3And4] = React.useState<boolean>(
    Boolean(exam.practiceFlow?.swapStep3And4)
  )
  const [listeningIntroEndSeconds, setListeningIntroEndSeconds] = React.useState<
    number | null
  >(exam.practiceFlow?.listeningIntroEndSeconds ?? null)
  const [sectionIntros, setSectionIntros] = React.useState<Record<string, number | null>>(
    () => {
      const map: Record<string, number | null> = {}
      for (const s of exam.sections) {
        if (s.skill === "listening" && s.id && typeof s.audioIntroEndSeconds === "number") {
          map[s.id] = s.audioIntroEndSeconds
        }
      }
      return map
    }
  )

  // Step 1: Pre-vocabulary / Lead-in
  const [introDoc, setIntroDoc] = React.useState<RichDoc | null>(
    exam.lessonContent?.preVocabulary?.introDoc ?? null
  )
  const [introText, setIntroText] = React.useState<string>(
    exam.lessonContent?.preVocabulary?.introText ?? ""
  )
  const [introImageMediaId, setIntroImageMediaId] = React.useState<string | null>(
    exam.lessonContent?.preVocabulary?.introImageMediaId ?? null
  )
  const [introImageUrl, setIntroImageUrl] = React.useState<string | null>(
    exam.lessonContent?.preVocabulary?.introImageUrl ?? null
  )
  const [introImagePickerOpen, setIntroImagePickerOpen] = React.useState(false)
  const [cards, setCards] = React.useState<IExamVocabularyItem[]>(() =>
    cloneCards(exam.lessonContent?.preVocabulary?.cards)
  )
  const [cardDialogOpen, setCardDialogOpen] = React.useState(false)
  const [editingCardIndex, setEditingCardIndex] = React.useState<number | null>(null)
  const [warmupGroups, setWarmupGroups] = React.useState<QuestionGroup[]>(() =>
    normalizeLessonQuestionGroups(exam.lessonContent?.preVocabulary?.warmupGroups)
  )

  // Step 3: Dictation
  const [dictationSegments, setDictationSegments] = React.useState<IDictationSegment[]>(
    () =>
      (exam.lessonContent?.dictation?.segments ?? []).map((seg) => ({
        ...seg,
        blanks: (seg.blanks ?? []).map((b) => ({
          key: b.key,
          acceptedAnswers: [...b.acceptedAnswers],
        })),
      }))
  )

  // Step 5: Post-vocabulary / Follow-up
  const [postVocabulary, setPostVocabulary] = React.useState<ILessonPostVocabulary>(() => {
    const pv = exam.lessonContent?.postVocabulary
    return {
      ...(pv?.imageMatching
        ? {
            imageMatching: {
              showWordBank: pv.imageMatching.showWordBank,
              items: pv.imageMatching.items.map((it) => ({
                ...it,
                acceptedAnswers: [...it.acceptedAnswers],
              })),
            },
          }
        : {}),
      ...(pv?.miniReading
        ? {
            miniReading: {
              passageDoc: pv.miniReading.passageDoc ?? null,
              passageText: pv.miniReading.passageText ?? "",
              questionGroups: normalizeLessonQuestionGroups(pv.miniReading.questionGroups),
            },
          }
        : {}),
      ...(pv?.exerciseGroups
        ? {
            exerciseGroups: normalizeLessonQuestionGroups(pv.exerciseGroups),
          }
        : {}),
      ...(pv?.summaryWriting
        ? {
            summaryWriting: {
              ...pv.summaryWriting,
              outlineHints: [...pv.summaryWriting.outlineHints],
              targetCardIds: [...pv.summaryWriting.targetCardIds],
            },
          }
        : {}),
    }
  })

  const syncLocalStateFromResponse = React.useCallback(
    (res: UpdateExamLessonResponse) => {
      setSwapStep3And4(Boolean(res.practiceFlow?.swapStep3And4))
      setListeningIntroEndSeconds(res.practiceFlow?.listeningIntroEndSeconds ?? null)

      const nextSectionIntros: Record<string, number | null> = {}
      for (const entry of res.audioIntroBySection ?? []) {
        nextSectionIntros[entry.sectionId] = entry.seconds
      }
      setSectionIntros(nextSectionIntros)

      const pre = res.lessonContent?.preVocabulary
      setIntroDoc(pre?.introDoc ?? null)
      setIntroText(pre?.introText ?? "")
      const nextIntroImgId = pre?.introImageMediaId
        ? String(pre.introImageMediaId)
        : null
      setIntroImageMediaId(nextIntroImgId)
      setIntroImageUrl((prevUrl) => {
        if (pre?.introImageUrl) return pre.introImageUrl
        if (nextIntroImgId && nextIntroImgId === introImageMediaId) return prevUrl
        return null
      })

      setCards((prevCards) => {
        const prevAudioByMedia = new Map<string, string>()
        const prevImageByMedia = new Map<string, string>()
        for (const prev of prevCards) {
          if (prev.audioMediaId && prev.audioUrl) {
            prevAudioByMedia.set(prev.audioMediaId, prev.audioUrl)
          }
          if (prev.imageMediaId && prev.imageUrl) {
            prevImageByMedia.set(prev.imageMediaId, prev.imageUrl)
          }
        }
        return cloneCards(pre?.cards).map((c) => ({
          ...c,
          ...(!c.audioUrl && c.audioMediaId && prevAudioByMedia.has(c.audioMediaId)
            ? { audioUrl: prevAudioByMedia.get(c.audioMediaId) }
            : {}),
          ...(!c.imageUrl && c.imageMediaId && prevImageByMedia.has(c.imageMediaId)
            ? { imageUrl: prevImageByMedia.get(c.imageMediaId) }
            : {}),
        }))
      })
      setWarmupGroups(normalizeLessonQuestionGroups(pre?.warmupGroups))

      setDictationSegments(
        (res.lessonContent?.dictation?.segments ?? []).map((seg) => ({
          ...seg,
          ...(seg._id ? { _id: String(seg._id) } : {}),
          sectionId: String(seg.sectionId),
          blanks: (seg.blanks ?? []).map((b) => ({
            key: b.key,
            acceptedAnswers: [...b.acceptedAnswers],
          })),
        }))
      )

      const pv = res.lessonContent?.postVocabulary
      setPostVocabulary((prevPost) => {
        const prevImgUrlByMedia = new Map<string, string>()
        for (const it of prevPost.imageMatching?.items ?? []) {
          if (it.imageMediaId && it.imageUrl) {
            prevImgUrlByMedia.set(it.imageMediaId, it.imageUrl)
          }
        }
        return {
          ...(pv?.imageMatching
            ? {
                imageMatching: {
                  showWordBank: pv.imageMatching.showWordBank,
                  items: (pv.imageMatching.items ?? []).map((it) => {
                    const imgId = String(it.imageMediaId)
                    const resolvedUrl = it.imageUrl ?? prevImgUrlByMedia.get(imgId) ?? null
                    return {
                      ...(it._id ? { _id: String(it._id) } : {}),
                      ...(it.cardId ? { cardId: String(it.cardId) } : {}),
                      imageMediaId: imgId,
                      ...(resolvedUrl ? { imageUrl: resolvedUrl } : {}),
                      acceptedAnswers: [...(it.acceptedAnswers ?? [])],
                    }
                  }),
                },
              }
            : {}),
          ...(pv?.miniReading
            ? {
                miniReading: {
                  passageDoc: pv.miniReading.passageDoc ?? null,
                  passageText: pv.miniReading.passageText ?? "",
                  questionGroups: normalizeLessonQuestionGroups(
                    pv.miniReading.questionGroups
                  ),
                },
              }
            : {}),
          ...(pv?.exerciseGroups
            ? {
                exerciseGroups: normalizeLessonQuestionGroups(pv.exerciseGroups),
              }
            : {}),
          ...(pv?.summaryWriting
            ? {
                summaryWriting: {
                  ...pv.summaryWriting,
                  outlineHints: [...(pv.summaryWriting.outlineHints ?? [])],
                  targetCardIds: (pv.summaryWriting.targetCardIds ?? []).map((id) =>
                    String(id)
                  ),
                },
              }
            : {}),
        }
      })

      const ws = res.lessonContent?.writingSupport
      setWritingSupport({
        collocations: (ws?.collocations ?? []).map((c) => {
          const raw = c as IWritingCollocation & { id?: string }
          const resolvedId = raw._id || raw.id
          return {
            ...raw,
            ...(resolvedId && isValidObjectId(resolvedId) ? { _id: resolvedId } : {}),
          }
        }),
        outlineTips: {
          task1: [...(ws?.outlineTips?.task1 ?? [])],
          task2: [...(ws?.outlineTips?.task2 ?? [])],
        },
      })
    },
    [introImageMediaId]
  )

  const saveMutation = useMutation({
    mutationFn: (payload: UpdateExamLessonPayload) =>
      updateExamLessonApi(exam.id, payload),
    onSuccess: (res) => {
      syncLocalStateFromResponse(res)
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(exam.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.detail(exam.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.lesson.all })
      onLessonSynced(res)
      toast.success("Đã lưu học liệu luyện tập!")
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể lưu học liệu luyện tập."))
    },
  })

  // Compute live preview of active steps
  const previewSteps = React.useMemo(() => {
    const effectivePostResources = resources ?? exam.postSubmissionResources ?? undefined
    return computeLessonSteps(
      {
        kind: exam.kind,
        listeningAudioMediaId: exam.listeningAudioMediaId,
        sections: exam.sections,
        postSubmissionResources: effectivePostResources,
        practiceFlow: { swapStep3And4 },
        lessonContent: {
          preVocabulary: {
            introDoc,
            introText,
            introImageMediaId,
            cards,
            warmupGroups,
          },
          dictation: { segments: dictationSegments },
          postVocabulary,
        },
      },
      {
        hasExplanations: exam.sections.some((s) =>
          (s.questionGroups ?? []).some((g) =>
            g.questions.some((q) => Boolean(q.explanation?.trim()) || !isRichDocEmpty(q.explanationDoc))
          )
        ),
      }
    )
  }, [
    cards,
    dictationSegments,
    exam.kind,
    exam.listeningAudioMediaId,
    exam.postSubmissionResources,
    exam.sections,
    introDoc,
    introImageMediaId,
    introText,
    postVocabulary,
    resources,
    swapStep3And4,
    warmupGroups,
  ])

  if (exam.kind !== "practice") {
    return null
  }

  const postVocabItems =
    resources?.vocabularyItems ?? exam.postSubmissionResources?.vocabularyItems ?? []

  const handleImportFromPostResources = () => {
    if (postVocabItems.length === 0) {
      toast.info("Bảng từ vựng sau nộp hiện chưa có từ nào.")
      return
    }
    const existingWords = new Set(cards.map((c) => c.word.trim().toLowerCase()))
    const toAdd: IExamVocabularyItem[] = []
    for (const item of postVocabItems) {
      const normalized = item.word.trim().toLowerCase()
      if (!normalized || existingWords.has(normalized)) continue
      if (cards.length + toAdd.length >= MAX_VOCAB_CARDS) break
      existingWords.add(normalized)
      toAdd.push({
        ...(item._id && isValidObjectId(item._id) ? { _id: item._id } : {}),
        word: item.word.trim(),
        phonetic: item.phonetic,
        partOfSpeech: item.partOfSpeech,
        meaning: item.meaning,
        meaningEn: item.meaningEn,
        contextSentence: item.contextSentence,
        examples: item.examples ? [...item.examples] : undefined,
        synonyms: item.synonyms ? [...item.synonyms] : undefined,
        antonyms: item.antonyms ? [...item.antonyms] : undefined,
        audioMediaId: item.audioMediaId,
        audioUrl: item.audioUrl,
        imageMediaId: item.imageMediaId,
        imageUrl: item.imageUrl,
      })
    }
    if (toAdd.length === 0) {
      toast.info("Tất cả từ vựng sau nộp đã có trong danh sách hoặc đã đạt giới hạn 40 thẻ.")
      return
    }
    setCards((prev) => [...prev, ...toAdd])
    toast.success(`Đã nhập ${toAdd.length} thẻ từ vựng từ học liệu sau nộp.`)
  }

  const handleSaveLesson = () => {
    // Validate client-side before PATCH
    const warmupErr = validateGroupsHaveAnswers(warmupGroups, "Warm-up Bước 1")
    if (warmupErr) {
      toast.error(warmupErr)
      return
    }

    if (hasListening) {
      for (let i = 0; i < dictationSegments.length; i += 1) {
        const seg = dictationSegments[i]
        if (!isValidObjectId(seg.sectionId)) {
          toast.error(`Đoạn dictation #${i + 1}: Vui lòng lưu phần nghe trước.`)
          return
        }
        if (!seg.clozeText.trim()) {
          toast.error(`Đoạn dictation #${i + 1}: Nội dung lời thoại không được để trống.`)
          return
        }
        if (seg.endSec <= seg.startSec) {
          toast.error(`Đoạn dictation #${i + 1}: Thời điểm kết thúc phải lớn hơn bắt đầu.`)
          return
        }
        for (const blank of seg.blanks) {
          if (blank.acceptedAnswers.filter((a) => a.trim().length > 0).length === 0) {
            toast.error(`Đoạn dictation #${i + 1} ({{${blank.key}}}): Cần ít nhất 1 đáp án.`)
            return
          }
        }
      }
    }

    if (postVocabulary.imageMatching) {
      for (let i = 0; i < postVocabulary.imageMatching.items.length; i += 1) {
        const it = postVocabulary.imageMatching.items[i]
        if (it.acceptedAnswers.filter((a) => a.trim().length > 0).length === 0) {
          toast.error(`Ghép từ – ảnh #${i + 1}: Cần ít nhất 1 đáp án đúng.`)
          return
        }
      }
    }

    if (postVocabulary.miniReading) {
      const miniErr = validateGroupsHaveAnswers(
        postVocabulary.miniReading.questionGroups,
        "Mini-Reading"
      )
      if (miniErr) {
        toast.error(miniErr)
        return
      }
    }

    if (postVocabulary.exerciseGroups?.length) {
      const exErr = validateGroupsHaveAnswers(
        postVocabulary.exerciseGroups,
        "Bài tập vận dụng"
      )
      if (exErr) {
        toast.error(exErr)
        return
      }
    }

    if (postVocabulary.summaryWriting) {
      const sw = postVocabulary.summaryWriting
      if (sw.minWords < 30 || sw.minWords > 300) {
        toast.error("Số từ tối thiểu của Summary phải trong khoảng 30–300.")
        return
      }
      if (sw.maxWords < sw.minWords || sw.maxWords > 400) {
        toast.error("Số từ tối đa phải >= số từ tối thiểu và <= 400.")
        return
      }
    }

    const hasPreContent =
      cards.length > 0 ||
      Boolean(introText.trim()) ||
      !isRichDocEmpty(introDoc) ||
      Boolean(introImageMediaId) ||
      warmupGroups.length > 0

    const hasPostImageMatching = (postVocabulary.imageMatching?.items.length ?? 0) > 0
    const hasPostMiniReading = Boolean(postVocabulary.miniReading)
    const hasPostExercises = (postVocabulary.exerciseGroups?.length ?? 0) > 0
    const hasPostSummary = Boolean(postVocabulary.summaryWriting)
    const hasPostContent =
      hasPostImageMatching || hasPostMiniReading || hasPostExercises || hasPostSummary

    const cleanCollocations = writingSupport.collocations
      .map((c) => ({
        ...(c._id && isValidObjectId(c._id) ? { _id: c._id } : {}),
        phrase: c.phrase.trim(),
        ...(c.meaningVi?.trim() ? { meaningVi: c.meaningVi.trim() } : {}),
        ...(c.example?.trim() ? { example: c.example.trim() } : {}),
        ...(c.topic?.trim() ? { topic: c.topic.trim() } : {}),
      }))
      .filter((c) => c.phrase.length > 0)
    const cleanTask1Tips = (writingSupport.outlineTips?.task1 ?? [])
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6)
    const cleanTask2Tips = (writingSupport.outlineTips?.task2 ?? [])
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6)
    const hasWritingSupport =
      cleanCollocations.length > 0 || cleanTask1Tips.length > 0 || cleanTask2Tips.length > 0

    for (let i = 0; i < writingSupport.collocations.length; i += 1) {
      if (!writingSupport.collocations[i].phrase.trim()) {
        toast.error(`Collocation #${i + 1}: Cụm từ không được để trống.`)
        return
      }
    }

    const audioIntroBySection = listeningSections
      .filter((s): s is BuilderSection & { id: string } => isValidObjectId(s.id))
      .map((s) => ({
        sectionId: s.id,
        seconds: sectionIntros[s.id] ?? null,
      }))

    const practiceFlow: IPracticeFlow = {
      swapStep3And4,
      listeningIntroEndSeconds: exam.listeningAudioMediaId
        ? listeningIntroEndSeconds
        : null,
    }

    const payload: UpdateExamLessonPayload = {
      practiceFlow,
      ...(audioIntroBySection.length > 0 ? { audioIntroBySection } : {}),
      lessonContent:
        !hasPreContent &&
        dictationSegments.length === 0 &&
        !hasPostContent &&
        !hasWritingSupport
          ? null
          : {
              preVocabulary: hasPreContent
                ? {
                    introDoc: !isRichDocEmpty(introDoc) ? introDoc : null,
                    introText: introText.trim() || null,
                    introImageMediaId: introImageMediaId || null,
                    cards: cards.map((c) => ({
                      ...(c._id && isValidObjectId(c._id) ? { _id: c._id } : {}),
                      word: c.word.trim(),
                      ...(c.phonetic?.trim() ? { phonetic: c.phonetic.trim() } : {}),
                      ...(c.partOfSpeech ? { partOfSpeech: c.partOfSpeech } : {}),
                      meaning: c.meaning.trim(),
                      ...(c.meaningEn?.trim() ? { meaningEn: c.meaningEn.trim() } : {}),
                      ...(c.contextSentence?.trim()
                        ? { contextSentence: c.contextSentence.trim() }
                        : {}),
                      ...(c.examples?.length ? { examples: c.examples } : {}),
                      ...(c.synonyms?.length ? { synonyms: c.synonyms } : {}),
                      ...(c.antonyms?.length ? { antonyms: c.antonyms } : {}),
                      ...(c.audioMediaId ? { audioMediaId: c.audioMediaId } : {}),
                      ...(c.imageMediaId ? { imageMediaId: c.imageMediaId } : {}),
                    })),
                    warmupGroups:
                      warmupGroups.length > 0 ? toLessonGroupPayload(warmupGroups) : null,
                  }
                : null,
              dictation:
                hasListening && dictationSegments.length > 0
                  ? {
                      segments: dictationSegments.map((seg, i) => ({
                        ...(seg._id && isValidObjectId(seg._id) ? { _id: seg._id } : {}),
                        sectionId: seg.sectionId,
                        order: i + 1,
                        ...(seg.speaker?.trim() ? { speaker: seg.speaker.trim() } : {}),
                        startSec: seg.startSec,
                        endSec: seg.endSec,
                        clozeText: seg.clozeText,
                        blanks: seg.blanks.map((b) => ({
                          key: b.key,
                          acceptedAnswers: b.acceptedAnswers
                            .map((a) => a.trim())
                            .filter(Boolean),
                        })),
                      })),
                    }
                  : null,
              postVocabulary: hasPostContent
                ? {
                    imageMatching: hasPostImageMatching
                      ? {
                          showWordBank:
                            postVocabulary.imageMatching?.showWordBank ?? true,
                          items: (postVocabulary.imageMatching?.items ?? []).map((it) => ({
                            ...(it._id && isValidObjectId(it._id) ? { _id: it._id } : {}),
                            ...(it.cardId && isValidObjectId(it.cardId)
                              ? { cardId: it.cardId }
                              : {}),
                            imageMediaId: it.imageMediaId,
                            acceptedAnswers: it.acceptedAnswers
                              .map((a) => a.trim())
                              .filter(Boolean),
                          })),
                        }
                      : null,
                    miniReading: hasPostMiniReading
                      ? {
                          passageDoc: !isRichDocEmpty(postVocabulary.miniReading?.passageDoc)
                            ? postVocabulary.miniReading?.passageDoc
                            : null,
                          passageText:
                            postVocabulary.miniReading?.passageText?.trim() || null,
                          questionGroups: toLessonGroupPayload(
                            postVocabulary.miniReading?.questionGroups ?? []
                          ),
                        }
                      : null,
                    exerciseGroups: hasPostExercises
                      ? toLessonGroupPayload(postVocabulary.exerciseGroups ?? [])
                      : null,
                    summaryWriting: hasPostSummary && postVocabulary.summaryWriting
                      ? {
                          promptDoc: !isRichDocEmpty(
                            postVocabulary.summaryWriting.promptDoc
                          )
                            ? postVocabulary.summaryWriting.promptDoc
                            : null,
                          promptText:
                            postVocabulary.summaryWriting.promptText.trim(),
                          minWords: postVocabulary.summaryWriting.minWords,
                          maxWords: postVocabulary.summaryWriting.maxWords,
                          outlineHints: postVocabulary.summaryWriting.outlineHints
                            .map((h) => h.trim())
                            .filter(Boolean),
                          targetCardIds:
                            postVocabulary.summaryWriting.targetCardIds.filter((id) =>
                              isValidObjectId(id)
                            ),
                        }
                      : null,
                  }
                : null,
              writingSupport: hasWritingSupport
                ? {
                    collocations: cleanCollocations,
                    outlineTips:
                      cleanTask1Tips.length > 0 || cleanTask2Tips.length > 0
                        ? {
                            ...(cleanTask1Tips.length > 0 ? { task1: cleanTask1Tips } : {}),
                            ...(cleanTask2Tips.length > 0 ? { task2: cleanTask2Tips } : {}),
                          }
                        : null,
                  }
                : null,
            },
    }

    saveMutation.mutate(payload)
  }

  const editingCard =
    editingCardIndex !== null ? cards[editingCardIndex] ?? null : null

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5 pb-12">
      {/* Top Action & Preview Bar */}
      <Card className="border-border">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <IconSparkles size={16} className="text-primary" aria-hidden />
              <h2 className="font-heading text-base font-bold text-foreground">
                Học liệu luyện tập nhiều bước
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>Luồng học viên sẽ thấy:</span>
              {previewSteps.map((step, idx) => (
                <React.Fragment key={step}>
                  {idx > 0 && <IconArrowRight size={12} aria-hidden />}
                  <Badge
                    variant={step === "attempt" ? "info" : "categoryBlue"}
                    className="text-[11px]"
                  >
                    {idx + 1}. {LESSON_STEP_LABEL[step]}
                  </Badge>
                </React.Fragment>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={disabled || saveMutation.isPending}
            isLoading={saveMutation.isPending}
            onClick={handleSaveLesson}
            className="shrink-0 font-semibold"
          >
            <IconDeviceFloppy data-icon="inline-start" aria-hidden />
            {saveMutation.isPending ? "Đang lưu..." : "Lưu học liệu luyện tập"}
          </Button>
        </CardContent>
      </Card>

      {!hasListening && !hasReading && (
        <Alert className="border-border bg-surface">
          <IconInfoCircle className="text-primary" aria-hidden />
          <AlertDescription className="text-xs text-muted-foreground">
            {hasWriting
              ? "Đề Writing luyện tập hỗ trợ cấu hình Collocations và Gợi ý dàn ý ngay bên dưới (hiển thị trong Writing Studio 3 cột)."
              : "Quy trình học liệu luyện tập nhiều bước chỉ kích hoạt cho đề có phần thi Listening hoặc Reading."}
          </AlertDescription>
        </Alert>
      )}

      {hasWriting && (
        <Card className="border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
              <IconSparkles size={16} className="text-primary" aria-hidden />
              Hỗ trợ viết (Writing Support: Collocations &amp; Gợi ý dàn ý)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="text-xs font-semibold">
                    Collocations theo chủ đề ({writingSupport.collocations.length}/80)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Học viên có thể xem và chèn trực tiếp vào bài viết từ cột Công cụ bên phải.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || writingSupport.collocations.length >= 80}
                  onClick={() =>
                    setWritingSupport((prev) => ({
                      ...prev,
                      collocations: [
                        ...prev.collocations,
                        { phrase: "", meaningVi: "", example: "", topic: "" },
                      ],
                    }))
                  }
                  className="h-8 text-xs"
                >
                  <IconPlus data-icon="inline-start" aria-hidden />
                  Thêm collocation
                </Button>
              </div>

              {writingSupport.collocations.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-bg-subtle px-4 py-5 text-center text-xs text-muted-foreground">
                  Chưa có collocation nào. Nếu để trống, tab Collocations sẽ ẩn trong Writing Studio.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {writingSupport.collocations.map((col, idx) => (
                    <div
                      key={col._id ?? `col-${idx}`}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-bg-subtle p-3 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4">
                        <Label className="text-[11px] text-muted-foreground">
                          Cụm từ / Collocation *
                        </Label>
                        <Input
                          value={col.phrase}
                          disabled={disabled}
                          maxLength={120}
                          placeholder="VD: witness a sharp surge"
                          onChange={(e) =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              collocations: prev.collocations.map((item, i) =>
                                i === idx ? { ...item, phrase: e.target.value } : item
                              ),
                            }))
                          }
                          className="mt-1 h-8 bg-surface text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Label className="text-[11px] text-muted-foreground">Chủ đề</Label>
                        <Input
                          value={col.topic ?? ""}
                          disabled={disabled}
                          maxLength={40}
                          placeholder="VD: Trends"
                          onChange={(e) =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              collocations: prev.collocations.map((item, i) =>
                                i === idx ? { ...item, topic: e.target.value } : item
                              ),
                            }))
                          }
                          className="mt-1 h-8 bg-surface text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <Label className="text-[11px] text-muted-foreground">Nghĩa tiếng Việt</Label>
                        <Input
                          value={col.meaningVi ?? ""}
                          disabled={disabled}
                          maxLength={300}
                          placeholder="chứng kiến sự tăng mạnh"
                          onChange={(e) =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              collocations: prev.collocations.map((item, i) =>
                                i === idx ? { ...item, meaningVi: e.target.value } : item
                              ),
                            }))
                          }
                          className="mt-1 h-8 bg-surface text-xs"
                        />
                      </div>
                      <div className="flex items-end justify-end sm:col-span-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={disabled}
                          aria-label={`Xóa collocation ${idx + 1}`}
                          onClick={() =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              collocations: prev.collocations.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                      <div className="sm:col-span-12">
                        <Input
                          value={col.example ?? ""}
                          disabled={disabled}
                          maxLength={300}
                          placeholder="Câu ví dụ (tuỳ chọn)..."
                          onChange={(e) =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              collocations: prev.collocations.map((item, i) =>
                                i === idx ? { ...item, example: e.target.value } : item
                              ),
                            }))
                          }
                          className="h-8 bg-surface text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(["task1", "task2"] as const).map((taskKey) => {
                const tips = writingSupport.outlineTips?.[taskKey] ?? []
                return (
                  <div key={taskKey} className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold">
                        Gợi ý dàn ý {taskKey === "task1" ? "Task 1" : "Task 2"} ({tips.length}/6)
                      </Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled || tips.length >= 6}
                        onClick={() =>
                          setWritingSupport((prev) => ({
                            ...prev,
                            outlineTips: {
                              ...(prev.outlineTips ?? {}),
                              [taskKey]: [...tips, ""],
                            },
                          }))
                        }
                        className="h-7 text-[11px]"
                      >
                        <IconPlus className="size-3" aria-hidden />
                        Thêm gợi ý
                      </Button>
                    </div>
                    {tips.map((tip, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <Input
                          value={tip}
                          disabled={disabled}
                          maxLength={300}
                          placeholder={`Gợi ý #${idx + 1}...`}
                          onChange={(e) =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              outlineTips: {
                                ...(prev.outlineTips ?? {}),
                                [taskKey]: tips.map((t, i) => (i === idx ? e.target.value : t)),
                              },
                            }))
                          }
                          className="h-8 bg-surface text-xs"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={disabled}
                          aria-label={`Xóa gợi ý ${taskKey} ${idx + 1}`}
                          onClick={() =>
                            setWritingSupport((prev) => ({
                              ...prev,
                              outlineTips: {
                                ...(prev.outlineTips ?? {}),
                                [taskKey]: tips.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Flow Order + Skip Intro */}
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
            <IconHeadphones size={16} className="text-primary" aria-hidden />
            Thứ tự bước &amp; Mốc Skip Intro
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-4">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-bg-subtle px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="swap-step-3-4" className="cursor-pointer text-xs font-semibold">
                Cho học viên xem học liệu / làm ôn tập trước, rồi mới nghe điền lời thoại
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {hasListening
                  ? "Đảo vị trí giữa bước Nghe điền lời thoại (Dictation) và Học liệu & giải thích."
                  : "Đảo vị trí giữa bước Học liệu & giải thích và Ôn tập & vận dụng (Follow-up)."}
              </p>
            </div>
            <LessonSwitch
              id="swap-step-3-4"
              checked={swapStep3And4}
              disabled={disabled}
              onCheckedChange={setSwapStep3And4}
              ariaLabel="Cho học viên xem học liệu / làm ôn tập trước, rồi mới nghe điền lời thoại"
            />
          </div>

          {hasListening && (
            <div className="flex flex-col gap-3">
              {exam.listeningAudio?.url ? (
                <IntroPreviewPlayer
                  label="Audio chung toàn bài Listening"
                  audioUrl={exam.listeningAudio.url}
                  seconds={listeningIntroEndSeconds}
                  disabled={disabled}
                  onChangeSeconds={setListeningIntroEndSeconds}
                />
              ) : (
                listeningSections.map((sec) => {
                  const audioMedia = sec.media?.find(
                    (m) => m.type === "audio" && Boolean(m.url)
                  )
                  if (!audioMedia?.url) return null
                  const canPersist = isValidObjectId(sec.id)
                  const currentSec =
                    sec.id && sectionIntros[sec.id] !== undefined
                      ? sectionIntros[sec.id]
                      : null
                  return (
                    <IntroPreviewPlayer
                      key={sec.id ?? sec.part}
                      label={`Part ${sec.part}: ${sec.title}`}
                      audioUrl={audioMedia.url}
                      seconds={currentSec}
                      disabled={disabled}
                      canPersist={canPersist}
                      onChangeSeconds={(next) => {
                        if (!sec.id) return
                        setSectionIntros((prev) => ({ ...prev, [sec.id!]: next }))
                      }}
                    />
                  )
                })
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 1: Pre-Vocabulary & Lead-in */}
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
            <IconBook size={16} className="text-primary" aria-hidden />
            Bước 1: Từ vựng &amp; Dẫn nhập (Pre-Vocabulary / Lead-in)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-4">
          {/* Lead-in Image (especially for Reading) */}
          {(hasReading || Boolean(introImageMediaId)) && (
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconPhoto size={15} className="text-primary" aria-hidden />
                  <Label className="text-xs font-semibold">Ảnh dẫn nhập (Lead-in)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => setIntroImagePickerOpen(true)}
                    className="h-8 text-xs"
                  >
                    <IconPhoto data-icon="inline-start" aria-hidden />
                    {introImageMediaId ? "Đổi ảnh dẫn nhập" : "Chọn ảnh dẫn nhập"}
                  </Button>
                  {introImageMediaId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      onClick={() => {
                        setIntroImageMediaId(null)
                        setIntroImageUrl(null)
                      }}
                      className="h-8 text-xs text-destructive"
                    >
                      <IconTrash data-icon="inline-start" aria-hidden />
                      Xóa ảnh
                    </Button>
                  )}
                </div>
              </div>
              {introImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={introImageUrl}
                  alt="Ảnh dẫn nhập bài học"
                  className="max-h-44 w-auto self-start rounded-lg border border-border object-contain"
                />
              ) : introImageMediaId ? (
                <Badge variant="info" className="self-start font-mono text-[11px]">
                  Đã chọn ảnh ({introImageMediaId.slice(-6)})
                </Badge>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Tùy chọn thêm ảnh minh họa khơi gợi kiến thức nền cho học viên trước khi làm bài.
                </p>
              )}
            </div>
          )}

          {/* Intro RichText */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold">Đoạn dẫn nhập / Ngữ cảnh</Label>
            {richEditorEnabled ? (
              <RichTextEditor
                value={introDoc}
                legacyText={introText}
                richMedia={exam.richMedia}
                disabled={disabled}
                compact
                minHeight={110}
                placeholder="Nhập đoạn giới thiệu chủ đề hoặc câu hỏi gợi mở..."
                ariaLabel="Đoạn dẫn nhập Bước 1"
                onChange={(doc, plainText) => {
                  setIntroDoc(doc)
                  setIntroText(plainText)
                }}
              />
            ) : (
              <textarea
                rows={4}
                disabled={disabled}
                value={introText}
                onChange={(e) => setIntroText(e.target.value)}
                className="w-full rounded-md border border-input bg-surface p-2.5 text-xs"
              />
            )}
          </div>

          <Separator />

          {/* Vocabulary Cards */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs font-semibold">
                  Thẻ từ vựng trọng tâm ({cards.length}/{MAX_VOCAB_CARDS})
                </Label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || cards.length >= MAX_VOCAB_CARDS}
                  onClick={handleImportFromPostResources}
                  className="h-8 text-xs"
                >
                  <IconCopy data-icon="inline-start" aria-hidden />
                  Nhập nhanh từ bảng từ vựng sau nộp
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={disabled || cards.length >= MAX_VOCAB_CARDS}
                  onClick={() => {
                    setEditingCardIndex(-1)
                    setCardDialogOpen(true)
                  }}
                  className="h-8 text-xs"
                >
                  <IconPlus data-icon="inline-start" aria-hidden />
                  Thêm thẻ từ
                </Button>
              </div>
            </div>

            {cards.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-bg-subtle px-4 py-6 text-center text-xs text-muted-foreground">
                Chưa có thẻ từ vựng nào cho Bước 1. Bấm &quot;Thêm thẻ từ&quot; hoặc nhập nhanh từ bảng
                từ vựng sau nộp.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {cards.map((card, idx) => (
                  <div
                    key={card._id ?? `card-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-xl border border-border bg-bg-subtle p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-heading text-sm font-bold text-foreground">
                          {card.word}
                        </span>
                        {card.phonetic && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {card.phonetic}
                          </span>
                        )}
                        {card.partOfSpeech && (
                          <Badge variant={POS_BADGE_VARIANT[card.partOfSpeech] ?? "categoryGray"}>
                            {VOCABULARY_POS_LABELS[card.partOfSpeech]?.split(" (")[0] ??
                              card.partOfSpeech}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-text-secondary">{card.meaning}</p>
                      {card.contextSentence && (
                        <p className="line-clamp-2 italic text-[11px] text-muted-foreground">
                          {card.contextSentence}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled}
                        aria-label={`Sửa thẻ ${card.word}`}
                        onClick={() => {
                          setEditingCardIndex(idx)
                          setCardDialogOpen(true)
                        }}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <IconEdit size={14} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled}
                        aria-label={`Xóa thẻ ${card.word}`}
                        onClick={() =>
                          setCards((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <IconTrash size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Warm-up Groups (Objective only, max 3 groups, max 20 questions) */}
          <ObjectiveGroupListEditor
            title="Bài tập khởi động làm quen từ (Warm-up)"
            emptyText="Chưa có bài tập khởi động (tối đa 3 nhóm, 20 câu hỏi khách quan)."
            groups={warmupGroups}
            maxGroups={3}
            maxQuestions={20}
            richMedia={exam.richMedia}
            disabled={disabled}
            onChange={setWarmupGroups}
          />
        </CardContent>
      </Card>

      {/* Step 3: Dictation (Listening only) */}
      {hasListening && (
        <Card className="border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
              <IconAlertCircle size={16} className="text-primary" aria-hidden />
              Bước 3: Nghe điền lời thoại (Dictation Cloze)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <DictationSegmentEditor
              listeningSections={listeningSections}
              sharedAudioUrl={exam.listeningAudio?.url ?? null}
              segments={dictationSegments}
              disabled={disabled}
              onChange={setDictationSegments}
            />
          </CardContent>
        </Card>
      )}

      {/* Step 5 / Follow-up: Post-Vocabulary */}
      {(hasListening || hasReading) && (
        <Card className="border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
              <IconSparkles size={16} className="text-primary" aria-hidden />
              Bước 5 / Follow-up: Ôn tập &amp; Vận dụng
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <PostVocabularyEditor
              hasListening={hasListening}
              hasReading={hasReading}
              cards={cards}
              value={postVocabulary}
              richMedia={exam.richMedia}
              disabled={disabled}
              onChange={setPostVocabulary}
            />
          </CardContent>
        </Card>
      )}

      <VocabularyCardDialog
        open={cardDialogOpen}
        onOpenChange={(nextOpen) => {
          setCardDialogOpen(nextOpen)
          if (!nextOpen) setEditingCardIndex(null)
        }}
        card={editingCardIndex !== null && editingCardIndex >= 0 ? editingCard : null}
        onSave={(savedCard) => {
          if (editingCardIndex !== null && editingCardIndex >= 0) {
            setCards((prev) =>
              prev.map((c, i) => (i === editingCardIndex ? savedCard : c))
            )
          } else {
            if (cards.length >= MAX_VOCAB_CARDS) {
              toast.error(`Tối đa ${MAX_VOCAB_CARDS} thẻ từ vựng.`)
              return
            }
            setCards((prev) => [...prev, savedCard])
          }
          setCardDialogOpen(false)
          setEditingCardIndex(null)
        }}
      />

      <MediaPicker
        open={introImagePickerOpen}
        onOpenChange={setIntroImagePickerOpen}
        type="image"
        onSelect={(asset) => {
          setIntroImageMediaId(asset.id)
          setIntroImageUrl(asset.url)
          setIntroImagePickerOpen(false)
        }}
      />
    </div>
  )
}
