"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Separator } from "@/components/ui/separator"
import { MediaPicker } from "@/components/shared/media-picker"
import { AcceptedAnswersField } from "@/features/questions/accepted-answers-field"
import { QuestionGroupEditor } from "@/features/questions/question-group-editor"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import {
  QUESTION_GROUP_TYPE_LABEL,
  defaultGroupConfig,
  defaultGroupInstructions,
} from "@/lib/format"
import { cn, createClientId } from "@/lib/utils"
import {
  IconFileText,
  IconListCheck,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconWriting,
} from "@tabler/icons-react"
import { toast } from "sonner"
import type {
  IExamVocabularyItem,
  IImageMatchingItem,
  ILessonPostVocabulary,
  ISummaryWritingTask,
  QuestionGroup,
  QuestionGroupType,
  QuestionItem,
} from "@/lib/api/types"

export const OBJECTIVE_LESSON_GROUP_TYPES: readonly QuestionGroupType[] = [
  "multiple_choice_single",
  "multiple_choice_multiple",
  "true_false_not_given",
  "yes_no_not_given",
  "matching_features",
  "matching_headings",
  "matching_information",
  "matching_sentence_endings",
  "sentence_completion",
  "summary_completion",
  "summary_completion_options",
  "note_completion",
  "table_completion",
  "form_completion",
  "flow_chart_completion",
  "short_answer",
  "map_labelling",
  "diagram_labelling",
]

export function normalizeLessonQuestionGroups(
  groups?: QuestionGroup[] | null
): QuestionGroup[] {
  if (!groups) return []
  return groups.map((g, gIdx) => {
    const rawGroup = g as QuestionGroup & { _id?: string }
    const groupId = rawGroup.id || rawGroup._id || createClientId(`lgrp-${gIdx}`)
    return {
      ...rawGroup,
      id: groupId,
      instructions: rawGroup.instructions ?? "",
      config: rawGroup.config ?? {},
      questions: (rawGroup.questions ?? []).map((q, qIdx) => {
        const rawQ = q as QuestionItem & { _id?: string }
        return {
          ...rawQ,
          id: rawQ.id || rawQ._id || createClientId(`lq-${gIdx}-${qIdx}`),
          prompt: rawQ.prompt ?? "",
          acceptedAnswers: rawQ.acceptedAnswers ?? [],
          points: rawQ.points ?? 1,
        }
      }),
    }
  })
}

function buildGroupNumbering(groups: QuestionGroup[]): Map<string, number> {
  const map = new Map<string, number>()
  let counter = 0
  for (const group of groups) {
    for (const q of group.questions) {
      counter += 1
      map.set(q.id, counter)
    }
  }
  return map
}

function renumberGroups(groups: QuestionGroup[]): QuestionGroup[] {
  let counter = 0
  return groups.map((group) => ({
    ...group,
    questions: group.questions.map((q) => {
      counter += 1
      return { ...q, questionNumber: counter }
    }),
  }))
}

export interface ObjectiveGroupListEditorProps {
  title: string
  emptyText: string
  groups: QuestionGroup[]
  maxGroups: number
  maxQuestions: number
  allowedTypes?: readonly QuestionGroupType[]
  richMedia?: Record<string, string>
  disabled?: boolean
  onChange: (nextGroups: QuestionGroup[]) => void
}

export function ObjectiveGroupListEditor({
  title,
  emptyText,
  groups,
  maxGroups,
  maxQuestions,
  allowedTypes = OBJECTIVE_LESSON_GROUP_TYPES,
  richMedia,
  disabled = false,
  onChange,
}: ObjectiveGroupListEditorProps) {
  const [selectedType, setSelectedType] = React.useState<QuestionGroupType>(
    allowedTypes[0] ?? "multiple_choice_single"
  )

  const totalQuestions = groups.reduce((sum, g) => sum + g.questions.length, 0)
  const numbering = React.useMemo(() => buildGroupNumbering(groups), [groups])

  const handleAddGroup = () => {
    if (groups.length >= maxGroups) {
      toast.error(`Tối đa ${maxGroups} nhóm câu hỏi cho mục này.`)
      return
    }
    if (totalQuestions >= maxQuestions) {
      toast.error(`Tổng số câu hỏi tối đa là ${maxQuestions} câu.`)
      return
    }
    const config = defaultGroupConfig(selectedType)
    const seededCount =
      selectedType === "multiple_choice_multiple"
        ? Math.max(2, Number(config?.maxSelections) || 2)
        : 1

    const newGroup: QuestionGroup = {
      id: createClientId("lgrp"),
      groupType: selectedType,
      instructions: defaultGroupInstructions(selectedType),
      config,
      questions: Array.from({ length: seededCount }, (_, i) => ({
        id: createClientId("lq"),
        questionNumber: totalQuestions + i + 1,
        prompt: "",
        points: 1,
        acceptedAnswers: [],
      })),
    }
    onChange(renumberGroups([...groups, newGroup]))
  }

  const updateGroup = (groupId: string, patch: Record<string, unknown>) => {
    onChange(
      groups.map((g) => (g.id === groupId ? ({ ...g, ...patch } as QuestionGroup) : g))
    )
  }

  const removeGroup = (groupId: string) => {
    onChange(renumberGroups(groups.filter((g) => g.id !== groupId)))
  }

  const addQuestion = (groupId: string) => {
    if (totalQuestions >= maxQuestions) {
      toast.error(`Tổng số câu hỏi tối đa là ${maxQuestions} câu.`)
      return
    }
    onChange(
      renumberGroups(
        groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                questions: [
                  ...g.questions,
                  {
                    id: createClientId("lq"),
                    questionNumber: totalQuestions + 1,
                    prompt: "",
                    points: 1,
                    acceptedAnswers: [],
                  },
                ],
              }
            : g
        )
      )
    )
  }

  const removeQuestion = (groupId: string, questionId: string) => {
    onChange(
      renumberGroups(
        groups.map((g) =>
          g.id === groupId
            ? { ...g, questions: g.questions.filter((q) => q.id !== questionId) }
            : g
        )
      )
    )
  }

  const updateQuestion = (
    groupId: string,
    questionId: string,
    patch: Partial<QuestionItem>
  ) => {
    onChange(
      groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              questions: g.questions.map((q) =>
                q.id === questionId ? { ...q, ...patch } : q
              ),
            }
          : g
      )
    )
  }

  const ensureQuestionCount = (groupId: string, count: number) => {
    const target = Math.max(1, Math.min(10, Math.round(count)))
    const currentGroup = groups.find((g) => g.id === groupId)
    if (!currentGroup) return
    const delta = target - currentGroup.questions.length
    if (totalQuestions + delta > maxQuestions) {
      toast.error(`Tổng số câu hỏi tối đa là ${maxQuestions} câu.`)
      return
    }
    onChange(
      renumberGroups(
        groups.map((g) => {
          if (g.id !== groupId) return g
          if (g.questions.length > target) {
            return { ...g, questions: g.questions.slice(0, target) }
          }
          const extra: QuestionItem[] = Array.from(
            { length: target - g.questions.length },
            (_, idx) => ({
              id: createClientId("lq"),
              questionNumber: totalQuestions + idx + 1,
              prompt: "",
              points: 1,
              acceptedAnswers: [],
            })
          )
          return { ...g, questions: [...g.questions, ...extra] }
        })
      )
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">{title}</span>
          <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
            {groups.length}/{maxGroups} nhóm · {totalQuestions}/{maxQuestions} câu
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedType}
            onValueChange={(v) => setSelectedType(v as QuestionGroupType)}
            disabled={disabled}
          >
            <SelectTrigger aria-label={`Chọn dạng câu hỏi cho ${title}`} className="h-8 w-56 bg-surface text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {allowedTypes.map((type) => (
                  <SelectItem key={type} value={type} className="text-xs">
                    {QUESTION_GROUP_TYPE_LABEL[type] || type}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || groups.length >= maxGroups || totalQuestions >= maxQuestions}
            onClick={handleAddGroup}
            className="h-8 text-xs"
          >
            <IconPlus data-icon="inline-start" aria-hidden />
            Thêm nhóm câu hỏi
          </Button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-bg-subtle px-4 py-5 text-center text-xs text-muted-foreground">
          {emptyText}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((group) => (
            <QuestionGroupEditor
              key={group.id}
              group={group}
              examReadonly={disabled}
              numbering={numbering}
              richMedia={richMedia}
              onUpdateGroup={(patch) => updateGroup(group.id, patch)}
              onRemoveGroup={() => removeGroup(group.id)}
              onAddQuestion={() => addQuestion(group.id)}
              onRemoveQuestion={(qId) => removeQuestion(group.id, qId)}
              onUpdateQuestion={(qId, patch) => updateQuestion(group.id, qId, patch)}
              onEnsureQuestionCount={(count) => ensureQuestionCount(group.id, count)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function LessonSwitch({
  id,
  checked,
  disabled,
  onCheckedChange,
  ariaLabel,
}: {
  id: string
  checked: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
  ariaLabel?: string
}) {
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      disabled={disabled}
      aria-label={ariaLabel}
      onCheckedChange={onCheckedChange}
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-border-strong/60"
      )}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block size-4 rounded-full bg-surface shadow-xs ring-0 transition-transform",
          checked ? "translate-x-4" : "translate-x-0"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export interface PostVocabularyEditorProps {
  hasListening: boolean
  hasReading: boolean
  cards: IExamVocabularyItem[]
  value: ILessonPostVocabulary
  richMedia?: Record<string, string>
  disabled?: boolean
  onChange: (next: ILessonPostVocabulary) => void
}

const MAX_IMAGE_MATCHING_ITEMS = 20
const MAX_OUTLINE_HINTS = 6
const MAX_TARGET_CARDS = 15

export function PostVocabularyEditor({
  hasListening,
  hasReading,
  cards,
  value,
  richMedia,
  disabled = false,
  onChange,
}: PostVocabularyEditorProps) {
  const [imagePickerItemIndex, setImagePickerItemIndex] = React.useState<number | null>(null)
  const [addingImageMatching, setAddingImageMatching] = React.useState(false)

  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"

  const imageMatching = value.imageMatching ?? { showWordBank: true, items: [] }
  const miniReading = value.miniReading
  const exerciseGroups = value.exerciseGroups ?? []
  const summaryWriting = value.summaryWriting

  const updateImageMatching = (patch: Partial<NonNullable<ILessonPostVocabulary["imageMatching"]>>) => {
    const next = { ...imageMatching, ...patch }
    onChange({
      ...value,
      imageMatching:
        next.items.length === 0 && next.showWordBank === true && !value.imageMatching
          ? undefined
          : next,
    })
  }

  const handleUpdateImageItem = (index: number, patch: Partial<IImageMatchingItem>) => {
    const nextItems = imageMatching.items.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    )
    updateImageMatching({ items: nextItems })
  }

  const handleRemoveImageItem = (index: number) => {
    const nextItems = imageMatching.items.filter((_, i) => i !== index)
    onChange({
      ...value,
      imageMatching:
        nextItems.length > 0 ? { ...imageMatching, items: nextItems } : undefined,
    })
  }

  const handleEnableSummary = () => {
    const defaultSummary: ISummaryWritingTask = {
      promptDoc: null,
      promptText: "",
      minWords: 100,
      maxWords: 120,
      outlineHints: [],
      targetCardIds: [],
    }
    onChange({ ...value, summaryWriting: defaultSummary })
  }

  const updateSummary = (patch: Partial<ISummaryWritingTask>) => {
    if (!summaryWriting) return
    onChange({
      ...value,
      summaryWriting: { ...summaryWriting, ...patch },
    })
  }

  const cardsWithId = cards.filter((c) => Boolean(c._id))

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Image-Word Matching */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconPhoto size={16} className="text-primary" aria-hidden />
            <div>
              <h4 className="text-xs font-semibold text-foreground">
                Ghép từ – ảnh ({imageMatching.items.length}/{MAX_IMAGE_MATCHING_ITEMS})
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {hasListening
                  ? "Học viên nhìn ảnh và nhập/chọn từ vựng tương ứng từ Bước 1."
                  : "Tùy chọn bài tập ghép hình ảnh với từ vựng."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <LessonSwitch
                id="img-match-wordbank"
                checked={imageMatching.showWordBank}
                disabled={disabled}
                ariaLabel="Hiển thị ngân hàng từ gợi ý"
                onCheckedChange={(checked) => updateImageMatching({ showWordBank: checked })}
              />
              <Label htmlFor="img-match-wordbank" className="cursor-pointer text-xs">
                Hiển thị ngân hàng từ gợi ý
              </Label>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || imageMatching.items.length >= MAX_IMAGE_MATCHING_ITEMS}
              onClick={() => setAddingImageMatching(true)}
              className="h-8 text-xs"
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              Thêm ảnh ghép từ
            </Button>
          </div>
        </div>

        {imageMatching.items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-bg-subtle px-4 py-5 text-center text-xs text-muted-foreground">
            Chưa có mục ghép từ – ảnh nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {imageMatching.items.map((item, idx) => (
              <div
                key={item._id ?? `img-match-${idx}`}
                className="flex flex-col gap-2.5 rounded-lg border border-border bg-bg-subtle p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={`Ảnh ghép từ #${idx + 1}`}
                        className="size-14 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <div className="flex size-14 items-center justify-center rounded-lg border border-border bg-surface text-[10px] font-mono text-muted-foreground">
                        #{idx + 1}
                      </div>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() => setImagePickerItemIndex(idx)}
                      className="h-7 text-xs"
                    >
                      Đổi ảnh
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={disabled}
                    aria-label={`Xóa ảnh ghép từ ${idx + 1}`}
                    onClick={() => handleRemoveImageItem(idx)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash size={14} />
                  </Button>
                </div>

                {cardsWithId.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] text-muted-foreground">
                      Liên kết thẻ từ vựng (tùy chọn)
                    </Label>
                    <Select
                      value={item.cardId ?? "__none__"}
                      disabled={disabled}
                      onValueChange={(val) => {
                        const cardId = val === "__none__" ? null : val
                        const matched = cardsWithId.find((c) => c._id === cardId)
                        const nextAnswers =
                          item.acceptedAnswers.length === 0 && matched?.word
                            ? [matched.word]
                            : item.acceptedAnswers
                        handleUpdateImageItem(idx, {
                          cardId,
                          acceptedAnswers: nextAnswers,
                        })
                      }}
                    >
                      <SelectTrigger className="h-8 bg-surface text-xs">
                        <SelectValue placeholder="Chọn thẻ từ..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="__none__" className="text-xs">
                            Không liên kết thẻ
                          </SelectItem>
                          {cardsWithId.map((c) => (
                            <SelectItem key={c._id!} value={c._id!} className="text-xs">
                              {c.word} — {c.meaning}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <Label className="text-[11px] text-muted-foreground">
                    Đáp án chấp nhận <span className="text-destructive">*</span>
                  </Label>
                  <AcceptedAnswersField
                    answers={item.acceptedAnswers}
                    disabled={disabled}
                    compact
                    placeholder="VD: sustainable"
                    onCommit={(next) =>
                      handleUpdateImageItem(idx, { acceptedAnswers: next })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Mini Reading */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconFileText size={16} className="text-primary" aria-hidden />
            <div>
              <h4 className="text-xs font-semibold text-foreground">
                Bài đọc ngắn ôn tập từ (Mini-Reading)
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Đoạn đọc ngắn chứa từ mục tiêu kèm tối đa 3 nhóm câu hỏi khách quan (≤ 15 câu).
              </p>
            </div>
          </div>

          {miniReading ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onChange({ ...value, miniReading: undefined })}
              className="h-8 text-xs text-destructive"
            >
              <IconTrash data-icon="inline-start" aria-hidden />
              Xóa Mini-Reading
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...value,
                  miniReading: { passageDoc: null, passageText: "", questionGroups: [] },
                })
              }
              className="h-8 text-xs"
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              Thêm Mini-Reading
            </Button>
          )}
        </div>

        {miniReading && (
          <div className="flex flex-col gap-4 border-t border-border pt-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Nội dung đoạn đọc ngắn</Label>
              {richEditorEnabled ? (
                <RichTextEditor
                  value={miniReading.passageDoc ?? null}
                  legacyText={miniReading.passageText ?? ""}
                  richMedia={richMedia}
                  disabled={disabled}
                  minHeight={140}
                  placeholder="Nhập đoạn văn ngắn sử dụng các từ vựng trọng tâm..."
                  ariaLabel="Nội dung bài đọc ngắn"
                  onChange={(doc, plainText) =>
                    onChange({
                      ...value,
                      miniReading: {
                        ...miniReading,
                        passageDoc: doc,
                        passageText: plainText,
                      },
                    })
                  }
                />
              ) : (
                <textarea
                  rows={5}
                  disabled={disabled}
                  value={miniReading.passageText ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      miniReading: {
                        ...miniReading,
                        passageText: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-md border border-input bg-surface p-2.5 text-xs"
                />
              )}
            </div>

            <ObjectiveGroupListEditor
              title="Nhóm câu hỏi Mini-Reading"
              emptyText="Thêm ít nhất 1 nhóm câu hỏi khách quan cho Mini-Reading."
              groups={miniReading.questionGroups}
              maxGroups={3}
              maxQuestions={15}
              richMedia={richMedia}
              disabled={disabled}
              onChange={(nextGroups) =>
                onChange({
                  ...value,
                  miniReading: { ...miniReading, questionGroups: nextGroups },
                })
              }
            />
          </div>
        )}
      </div>

      {/* 3. Reading Exercise Groups */}
      {(hasReading || exerciseGroups.length > 0) && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2">
            <IconListCheck size={16} className="text-primary" aria-hidden />
            <div>
              <h4 className="text-xs font-semibold text-foreground">
                Bài tập vận dụng Reading (Follow-up Exercises)
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Tối đa 4 nhóm câu hỏi khách quan (≤ 30 câu) để luyện tập lại ngữ cảnh &amp; từ vựng.
              </p>
            </div>
          </div>

          <Separator />

          <ObjectiveGroupListEditor
            title="Danh sách nhóm bài tập"
            emptyText="Chưa có nhóm bài tập vận dụng nào."
            groups={exerciseGroups}
            maxGroups={4}
            maxQuestions={30}
            richMedia={richMedia}
            disabled={disabled}
            onChange={(nextGroups) =>
              onChange({
                ...value,
                exerciseGroups: nextGroups.length > 0 ? nextGroups : undefined,
              })
            }
          />
        </div>
      )}

      {/* 4. Reading Summary Writing */}
      {(hasReading || Boolean(summaryWriting)) && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconWriting size={16} className="text-primary" aria-hidden />
              <div>
                <h4 className="text-xs font-semibold text-foreground">
                  Viết tóm tắt bài đọc (Summary Writing)
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Học viên viết tóm tắt theo dải từ mục tiêu (mặc định 100–120 từ) kèm checklist từ vựng.
                </p>
              </div>
            </div>

            {summaryWriting ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => onChange({ ...value, summaryWriting: undefined })}
                className="h-8 text-xs text-destructive"
              >
                <IconTrash data-icon="inline-start" aria-hidden />
                Xóa bài viết tóm tắt
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={handleEnableSummary}
                className="h-8 text-xs"
              >
                <IconPlus data-icon="inline-start" aria-hidden />
                Thêm bài viết tóm tắt
              </Button>
            )}
          </div>

          {summaryWriting && (
            <div className="flex flex-col gap-4 border-t border-border pt-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Yêu cầu đề bài tóm tắt</Label>
                {richEditorEnabled ? (
                  <RichTextEditor
                    value={summaryWriting.promptDoc ?? null}
                    legacyText={summaryWriting.promptText}
                    richMedia={richMedia}
                    disabled={disabled}
                    compact
                    minHeight={96}
                    placeholder="VD: Summarize the main causes and impacts discussed in the passage in 100–120 words..."
                    ariaLabel="Yêu cầu viết tóm tắt"
                    onChange={(doc, plainText) =>
                      updateSummary({
                        promptDoc: doc,
                        promptText: plainText,
                      })
                    }
                  />
                ) : (
                  <textarea
                    rows={3}
                    maxLength={2000}
                    disabled={disabled}
                    value={summaryWriting.promptText}
                    onChange={(e) => updateSummary({ promptText: e.target.value })}
                    className="w-full rounded-md border border-input bg-surface p-2.5 text-xs"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="summary-min-words" className="text-xs font-medium">
                    Số từ tối thiểu (30–300)
                  </Label>
                  <Input
                    id="summary-min-words"
                    type="number"
                    min={30}
                    max={300}
                    disabled={disabled}
                    value={summaryWriting.minWords}
                    onChange={(e) =>
                      updateSummary({ minWords: Number(e.target.value) || 100 })
                    }
                    className="h-9 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="summary-max-words" className="text-xs font-medium">
                    Số từ tối đa (≥ tối thiểu, tối đa 400)
                  </Label>
                  <Input
                    id="summary-max-words"
                    type="number"
                    min={30}
                    max={400}
                    disabled={disabled}
                    value={summaryWriting.maxWords}
                    onChange={(e) =>
                      updateSummary({ maxWords: Number(e.target.value) || 120 })
                    }
                    className="h-9 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              {/* Outline hints */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">
                    Gợi ý bố cục ({summaryWriting.outlineHints.length}/{MAX_OUTLINE_HINTS})
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      disabled || summaryWriting.outlineHints.length >= MAX_OUTLINE_HINTS
                    }
                    onClick={() =>
                      updateSummary({
                        outlineHints: [...summaryWriting.outlineHints, ""],
                      })
                    }
                    className="h-7 text-xs"
                  >
                    <IconPlus data-icon="inline-start" aria-hidden />
                    Thêm gợi ý
                  </Button>
                </div>
                {summaryWriting.outlineHints.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Chưa có gợi ý bố cục (VD: Câu 1: Nêu chủ đề chính của bài đọc...).
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {summaryWriting.outlineHints.map((hint, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={hint}
                          maxLength={200}
                          disabled={disabled}
                          placeholder={`Gợi ý ${idx + 1}...`}
                          onChange={(e) =>
                            updateSummary({
                              outlineHints: summaryWriting.outlineHints.map((h, i) =>
                                i === idx ? e.target.value : h
                              ),
                            })
                          }
                          className="h-8 flex-1 text-xs"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={disabled}
                          aria-label={`Xóa gợi ý ${idx + 1}`}
                          onClick={() =>
                            updateSummary({
                              outlineHints: summaryWriting.outlineHints.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Target Vocabulary Card IDs */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">
                    Từ vựng mục tiêu cần dùng trong bài tóm tắt (
                    {summaryWriting.targetCardIds.length}/{MAX_TARGET_CARDS})
                  </Label>
                </div>
                {cardsWithId.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border bg-bg-subtle px-3 py-2.5 text-xs text-muted-foreground">
                    Hãy thêm và lưu thẻ từ vựng ở Bước 1 trước để chọn làm từ mục tiêu (tối đa 15 từ).
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {cardsWithId.map((card) => {
                      const cardId = card._id!
                      const checked = summaryWriting.targetCardIds.includes(cardId)
                      return (
                        <label
                          key={cardId}
                          className={cn(
                            "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
                            checked
                              ? "border-primary/50 bg-primary-soft/60"
                              : "border-border bg-bg-subtle hover:bg-muted"
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            disabled={disabled}
                            onCheckedChange={(nextChecked) => {
                              if (nextChecked === true) {
                                if (summaryWriting.targetCardIds.length >= MAX_TARGET_CARDS) {
                                  toast.error(`Chọn tối đa ${MAX_TARGET_CARDS} từ mục tiêu.`)
                                  return
                                }
                                updateSummary({
                                  targetCardIds: [...summaryWriting.targetCardIds, cardId],
                                })
                              } else {
                                updateSummary({
                                  targetCardIds: summaryWriting.targetCardIds.filter(
                                    (id) => id !== cardId
                                  ),
                                })
                              }
                            }}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-foreground">
                              {card.word}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {card.meaning}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MediaPicker for adding or changing Image-Matching item */}
      <MediaPicker
        open={addingImageMatching || imagePickerItemIndex !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setAddingImageMatching(false)
            setImagePickerItemIndex(null)
          }
        }}
        type="image"
        onSelect={(asset) => {
          if (addingImageMatching) {
            const nextItem: IImageMatchingItem = {
              imageMediaId: asset.id,
              imageUrl: asset.url,
              acceptedAnswers: [],
            }
            updateImageMatching({
              items: [...imageMatching.items, nextItem],
            })
            setAddingImageMatching(false)
          } else if (imagePickerItemIndex !== null) {
            handleUpdateImageItem(imagePickerItemIndex, {
              imageMediaId: asset.id,
              imageUrl: asset.url,
            })
            setImagePickerItemIndex(null)
          }
        }}
      />
    </div>
  )
}
