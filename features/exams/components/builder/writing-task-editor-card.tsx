"use client"

import * as React from "react"
import {
  IconBallpen,
  IconFileText,
  IconPhoto,
  IconRestore,
  IconTrash,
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
  WRITING_TASK_1_TYPES,
  WRITING_TASK_2_TYPES,
} from "@/lib/format"
import type {
  BuilderExam,
  BuilderSection,
  MediaItem,
  RichDoc,
  SampleVisibility,
  SkillType,
  WritingTaskType,
} from "@/lib/api/types"
import { MediaPicker } from "@/components/shared/media-picker"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import {
  defaultWritingInstructions,
  ensureWritingSectionGroup,
} from "@/features/exams/lib/writing-authoring"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RichDocView } from "@/features/rich-text/render"
import { partitionWritingInstructions } from "@/features/exam-engine/lib/writing-layout"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { ExamImage } from "@/features/exam-engine/components/exam-media"

const UNSET_SUBTYPE = "__unset__"

export interface WritingTaskEditorCardProps {
  exam: BuilderExam
  active: BuilderSection
  activeIndex: number
  activeImages: MediaItem[]
  examReadonly: boolean
  passagePreview: boolean
  onTogglePassagePreview: () => void
  skillIcon: Record<SkillType, TablerIcon>
  onRequestRemoveSection: (index: number) => void
  onUpdateSection: (index: number, patch: Partial<BuilderSection>) => void
  onUpdateSectionPart: (index: number, nextPart: number) => void
  onRemoveSectionMedia: (index: number, mediaId: string) => void
  onOpenImagePicker: () => void
}

export function WritingTaskEditorCard({
  exam,
  active,
  activeIndex,
  activeImages,
  examReadonly,
  passagePreview,
  onTogglePassagePreview,
  skillIcon,
  onRequestRemoveSection,
  onUpdateSection,
  onUpdateSectionPart,
  onRemoveSectionMedia,
  onOpenImagePicker,
}: WritingTaskEditorCardProps) {
  const synced = ensureWritingSectionGroup(active)
  const group = synced.questionGroups?.[0]
  const question = group?.questions?.[0]
  const isTask2 = synced.part === 2
  const subtypeOptions = isTask2 ? WRITING_TASK_2_TYPES : WRITING_TASK_1_TYPES
  const currentSubtype =
    (group?.config?.writingTaskType as WritingTaskType | null | undefined) ?? ""
  const promptText = question?.prompt ?? synced.passageText ?? ""
  const promptDoc = question?.promptDoc ?? synced.passageDoc ?? null
  const instructions = synced.instructions ?? ""
  const sampleAnswer = (group?.config?.sampleAnswer as string | undefined) ?? ""
  const sampleAnswerDoc = (group?.config?.sampleAnswerDoc as RichDoc | null | undefined) ?? null
  const sampleAnswerImageMediaId =
    (group?.config?.sampleAnswerImageMediaId as string | null | undefined) ?? null
  const sampleAnswerImageUrl =
    (group?.config?.sampleAnswerImageUrl as string | null | undefined) ??
    (sampleAnswerImageMediaId ? exam.richMedia?.[sampleAnswerImageMediaId] : undefined) ??
    null
  const sampleVisibility =
    (group?.config?.sampleVisibility as SampleVisibility | undefined) ?? "after_submit"

  const [sampleImgPickerOpen, setSampleImgPickerOpen] = React.useState(false)
  const [samplePreviewImgUrl, setSamplePreviewImgUrl] = React.useState<string | null>(null)
  const resolvedSampleImageUrl = sampleAnswerImageUrl ?? samplePreviewImgUrl

  const commitWritingFields = (opts: {
    prompt?: string
    promptDoc?: RichDoc | null
    instructions?: string
    writingTaskType?: WritingTaskType | null
    sampleAnswer?: string
    sampleAnswerDoc?: RichDoc | null
    sampleAnswerImageMediaId?: string | null
    sampleVisibility?: SampleVisibility
  }) => {
    const base = ensureWritingSectionGroup(active)
    const grp = base.questionGroups![0]
    const q = grp.questions[0]

    const nextPrompt = opts.prompt !== undefined ? opts.prompt : q.prompt
    const nextPromptDoc = opts.promptDoc !== undefined ? opts.promptDoc : q.promptDoc
    const nextInstr =
      opts.instructions !== undefined ? opts.instructions : base.instructions ?? ""
    const nextSubtype =
      opts.writingTaskType !== undefined
        ? opts.writingTaskType
        : ((grp.config?.writingTaskType as WritingTaskType | null | undefined) ?? null)
    const nextSampleAnswer =
      opts.sampleAnswer !== undefined
        ? opts.sampleAnswer
        : ((grp.config?.sampleAnswer as string | undefined) ?? "")
    const nextSampleAnswerDoc =
      opts.sampleAnswerDoc !== undefined
        ? opts.sampleAnswerDoc
        : ((grp.config?.sampleAnswerDoc as RichDoc | null | undefined) ?? null)
    const nextSampleImgId =
      opts.sampleAnswerImageMediaId !== undefined
        ? opts.sampleAnswerImageMediaId
        : ((grp.config?.sampleAnswerImageMediaId as string | null | undefined) ?? null)
    const nextSampleVisibility =
      opts.sampleVisibility !== undefined
        ? opts.sampleVisibility
        : ((grp.config?.sampleVisibility as SampleVisibility | undefined) ?? "after_submit")

    onUpdateSection(activeIndex, {
      instructions: nextInstr,
      passageText: nextPrompt,
      passageDoc: nextPromptDoc,
      questionGroups: [
        {
          ...grp,
          instructions: nextInstr,
          config: {
            ...(grp.config ?? {}),
            minWords: isTask2 ? 250 : 150,
            writingTaskType: nextSubtype,
            sampleAnswer: nextSampleAnswer,
            sampleAnswerDoc: nextSampleAnswerDoc,
            sampleAnswerImageMediaId: nextSampleImgId,
            sampleVisibility: nextSampleVisibility,
          },
          questions: [
            {
              ...q,
              prompt: nextPrompt,
              promptDoc: nextPromptDoc,
            },
          ],
        },
      ],
    })
  }

  return (
    <Card className="border-border">
      <CardHeader className="items-center border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
            {React.createElement(skillIcon[active.skill] ?? IconBallpen, {
              size: 16,
              className: "shrink-0 text-primary",
            })}
            <span className="truncate">Writing · {active.title}</span>
          </CardTitle>
          <Badge variant="outline" className="hidden font-mono text-[10px] sm:inline-flex">
            {isTask2 ? "Task 2 · ≥ 250 từ" : "Task 1 · ≥ 150 từ"}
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="flex flex-col gap-1.5 sm:col-span-5">
            <Label htmlFor="writing-section-title" className="text-xs font-medium">
              Tiêu đề phần
            </Label>
            <Input
              id="writing-section-title"
              value={active.title}
              disabled={examReadonly}
              onChange={(e) => onUpdateSection(activeIndex, { title: e.target.value })}
              placeholder={isTask2 ? "Writing Task 2" : "Writing Task 1"}
              className="h-9 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-3">
            <Label htmlFor="writing-section-part" className="text-xs font-medium">
              Số Task
            </Label>
            <Select
              value={String(active.part)}
              disabled={examReadonly}
              onValueChange={(value) => onUpdateSectionPart(activeIndex, Number(value))}
            >
              <SelectTrigger id="writing-section-part" aria-label="Chọn số Task" className="w-full text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {Array.from({ length: MAX_PARTS.writing }, (_, idx) => idx + 1).map((num) => {
                    const usedByOther = exam.sections.some(
                      (s, idx) => idx !== activeIndex && s.skill === "writing" && s.part === num
                    )
                    return (
                      <SelectItem key={num} value={String(num)} disabled={usedByOther}>
                        Task {num}
                        {usedByOther ? " (đã có)" : ""}
                      </SelectItem>
                    )
                  })}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-4">
            <Label htmlFor="writing-task-subtype" className="text-xs font-medium">
              Dạng bài Writing
            </Label>
            <Select
              value={currentSubtype || UNSET_SUBTYPE}
              disabled={examReadonly}
              onValueChange={(value) =>
                commitWritingFields({
                  writingTaskType:
                    value === UNSET_SUBTYPE ? null : (value as WritingTaskType),
                })
              }
            >
              <SelectTrigger
                id="writing-task-subtype"
                aria-label="Chọn dạng bài Writing"
                className="w-full text-sm"
              >
                <SelectValue placeholder="Chọn dạng bài" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={UNSET_SUBTYPE}>Chưa phân loại</SelectItem>
                  {subtypeOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Đề bài</Label>
            <button
              type="button"
              className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
              onClick={onTogglePassagePreview}
            >
              {passagePreview ? "Chỉnh sửa" : "Xem trước hiển thị"}
            </button>
          </div>

          {isTask2 && !passagePreview && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Hệ thống tự đóng khung chuẩn IELTS quanh đề bài:{" "}
              <span className="italic">
                &ldquo;Write about the following topic: … Give reasons for your answer…&rdquo;
              </span>
            </p>
          )}

          {passagePreview ? (
            (() => {
              const previewLayout = partitionWritingInstructions(
                isTask2 ? "task2" : "task1",
                instructions
              )
              return (
                <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4 text-sm leading-relaxed">
                  <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
                    <p className="font-heading text-xs font-bold text-foreground">
                      {isTask2 ? "Writing Task 2" : "Writing Task 1"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {previewLayout.headerGuidance}
                    </p>
                  </div>
                  {previewLayout.leadIn && (
                    <p className="text-xs font-medium text-foreground">
                      {previewLayout.leadIn}
                    </p>
                  )}
                  <div className="rounded-md border border-border bg-surface p-3 font-medium text-foreground">
                    {promptDoc ? (
                      <RichDocView doc={promptDoc} richMedia={exam.richMedia} />
                    ) : promptText ? (
                      <p className="whitespace-pre-line">
                        <RichText text={promptText} />
                      </p>
                    ) : (
                      <span className="text-muted-foreground">Chưa nhập đề bài.</span>
                    )}
                  </div>
                  {previewLayout.afterPrompt && (
                    <p className="whitespace-pre-line text-xs text-muted-foreground">
                      {previewLayout.afterPrompt}
                    </p>
                  )}
                </div>
              )
            })()
          ) : RICH_EDITOR_ENABLED ? (
            <RichTextEditor
              key={`writing-prompt-${active.id ?? activeIndex}-${active.part}`}
              value={promptDoc}
              legacyText={promptText}
              richMedia={exam.richMedia}
              disabled={examReadonly}
              minHeight={180}
              placeholder={
                isTask2
                  ? "Nhập câu hỏi nghị luận Task 2 (VD: Some people think that...)..."
                  : "Nhập mô tả biểu đồ / bản đồ / quy trình Task 1 (VD: The chart below shows...)..."
              }
              ariaLabel="Đề bài Writing"
              onChange={(doc, plainText) =>
                commitWritingFields({
                  prompt: plainText,
                  promptDoc: doc,
                })
              }
            />
          ) : (
            <Textarea
              value={promptText}
              disabled={examReadonly}
              onChange={(e) =>
                commitWritingFields({
                  prompt: e.target.value,
                  promptDoc: null,
                })
              }
              rows={6}
              placeholder={
                isTask2
                  ? "Nhập câu hỏi nghị luận Task 2..."
                  : "Nhập đề bài mô tả Task 1..."
              }
              className="resize-y text-sm leading-relaxed"
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="writing-instructions" className="text-xs font-medium">
              Hướng dẫn
            </Label>
            {!examReadonly && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                onClick={() =>
                  commitWritingFields({
                    instructions: defaultWritingInstructions(synced.part),
                  })
                }
              >
                <IconRestore className="size-3" aria-hidden />
                Khôi phục chuẩn IELTS
              </Button>
            )}
          </div>
          <Textarea
            id="writing-instructions"
            value={instructions}
            disabled={examReadonly}
            onChange={(e) =>
              commitWritingFields({
                instructions: e.target.value,
              })
            }
            rows={isTask2 ? 4 : 3}
            className="resize-y text-xs leading-relaxed"
          />
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Label className="text-xs font-semibold">
                Hình ảnh minh hoạ {isTask2 ? "(tuỳ chọn)" : "(biểu đồ / bản đồ / quy trình)"}
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {isTask2
                  ? "Đa số đề Task 2 chỉ có đề chữ; có thể đính kèm ảnh nếu cần."
                  : "Biểu đồ, bảng số liệu, map hoặc diagram cho Task 1."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={examReadonly}
              className="h-8 gap-1.5 text-xs"
              onClick={onOpenImagePicker}
            >
              <IconPhoto className="size-3.5" aria-hidden />
              <span>{activeImages.length > 0 ? "Thêm / đổi ảnh" : "Chọn / tải ảnh lên"}</span>
            </Button>
          </div>

          {activeImages.length > 0 && (
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              {activeImages.map((img) => (
                <div
                  key={img.id}
                  className="group relative flex flex-col gap-1.5 rounded-md border border-border bg-surface p-2"
                >
                  <ExamImage
                    src={img.url}
                    alt={img.originalName || "Hình ảnh minh hoạ Writing"}
                    className="mx-auto max-h-52 w-auto rounded object-contain"
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="truncate">{img.originalName || "Ảnh minh hoạ"}</span>
                    {!examReadonly && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-1.5 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onRemoveSectionMedia(activeIndex, img.id)}
                      >
                        Xoá
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconFileText className="size-4 text-primary" aria-hidden />
              <div>
                <Label className="text-xs font-semibold">Bài mẫu tham khảo (Sample Answer)</Label>
                <p className="text-[11px] text-muted-foreground">
                  Tuỳ chỉnh bài mẫu và thời điểm hiển thị cho học viên.
                </p>
              </div>
            </div>

            <div className="w-full sm:w-56">
              <Select
                value={sampleVisibility}
                disabled={examReadonly}
                onValueChange={(value) =>
                  commitWritingFields({ sampleVisibility: value as SampleVisibility })
                }
              >
                <SelectTrigger aria-label="Chế độ hiển thị bài mẫu" className="h-8 bg-surface text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="after_submit">Sau khi nộp bài</SelectItem>
                    <SelectItem value="during_practice">Hiện khi luyện tập</SelectItem>
                    <SelectItem value="hidden">Ẩn hoàn toàn</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          {RICH_EDITOR_ENABLED ? (
            <RichTextEditor
              key={`writing-sample-${active.id ?? activeIndex}-${active.part}`}
              value={sampleAnswerDoc}
              legacyText={sampleAnswer}
              richMedia={exam.richMedia}
              disabled={examReadonly}
              compact
              minHeight={140}
              placeholder="Nhập bài mẫu tham khảo cho Writing..."
              ariaLabel="Bài mẫu Writing"
              onChange={(doc, plainText) =>
                commitWritingFields({
                  sampleAnswer: plainText,
                  sampleAnswerDoc: doc,
                })
              }
            />
          ) : (
            <Textarea
              aria-label="Bài mẫu Writing"
              value={sampleAnswer}
              disabled={examReadonly}
              onChange={(e) =>
                commitWritingFields({
                  sampleAnswer: e.target.value,
                  sampleAnswerDoc: null,
                })
              }
              rows={5}
              placeholder="Nhập bài mẫu tham khảo cho Writing..."
              className="resize-y text-sm leading-relaxed"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
            <div className="flex items-center gap-2">
              <Label className="text-xs font-medium">Ảnh minh hoạ bài mẫu (tuỳ chọn)</Label>
              {sampleAnswerImageMediaId && !resolvedSampleImageUrl && (
                <Badge variant="info" className="font-mono text-[10px]">
                  ID: {sampleAnswerImageMediaId.slice(-6)}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={examReadonly}
                className="h-8 gap-1.5 text-xs"
                onClick={() => setSampleImgPickerOpen(true)}
              >
                <IconPhoto className="size-3.5" aria-hidden />
                <span>{sampleAnswerImageMediaId ? "Đổi ảnh bài mẫu" : "Chọn ảnh bài mẫu"}</span>
              </Button>
              {sampleAnswerImageMediaId && !examReadonly && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-destructive"
                  onClick={() => {
                    setSamplePreviewImgUrl(null)
                    commitWritingFields({ sampleAnswerImageMediaId: null })
                  }}
                >
                  Xoá ảnh
                </Button>
              )}
            </div>
          </div>

          {resolvedSampleImageUrl && (
            <div className="rounded-md border border-border bg-surface p-2">
              <ExamImage
                src={resolvedSampleImageUrl}
                alt="Ảnh minh hoạ bài mẫu Writing"
                className="mx-auto max-h-48 w-auto rounded object-contain"
              />
            </div>
          )}
        </div>
      </CardContent>

      <MediaPicker
        open={sampleImgPickerOpen}
        onOpenChange={setSampleImgPickerOpen}
        type="image"
        onSelect={(asset) => {
          setSamplePreviewImgUrl(asset.url)
          commitWritingFields({ sampleAnswerImageMediaId: asset.id })
          setSampleImgPickerOpen(false)
        }}
      />
    </Card>
  )
}
