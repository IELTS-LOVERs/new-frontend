"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  IconBook,
  IconMusic,
  IconPlus,
  IconSparkles,
  IconTrash,
  type TablerIcon,
} from "@tabler/icons-react"
import { SKILL_LABEL } from "@/lib/format"
import type {
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
  MediaItem,
  SkillType,
} from "@/lib/api/types"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import { QuestionGroupEditor } from "@/features/questions/question-group-editor"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RichDocView } from "@/features/rich-text/render"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"

export interface ExamSectionEditorPanelProps {
  workspaceRef: React.RefObject<HTMLDivElement | null>
  focusMode: boolean
  exam: BuilderExam
  active: BuilderSection | undefined
  activeIndex: number
  activeMedia: MediaItem[]
  activeAudio: MediaItem[]
  activeImages: MediaItem[]
  examReadonly: boolean
  passagePreview: boolean
  onTogglePassagePreview: () => void
  numbering: Map<string, number>
  savingBankId: string | null
  skillIcon: Record<SkillType, TablerIcon>
  onRequestRemoveSection: (index: number) => void
  onUpdateSection: (index: number, patch: Partial<BuilderSection>) => void
  onUpdateSectionPart: (index: number, nextPart: number) => void
  onRemoveSectionMedia: (index: number, mediaId: string) => void
  onOpenMediaPicker: () => void
  onOpenImagePicker: () => void
  onOpenBank: () => void
  onOpenGroupTypePicker: () => void
  onUpdateGroup: (groupId: string, patch: Partial<BuilderQuestionGroup>) => void
  onRemoveGroup: (groupId: string) => void
  onAddQuestion: (groupId: string) => void
  onEnsureQuestionCount: (groupId: string, count: number) => void
  onRemoveQuestion: (groupId: string, questionId: string) => void
  onUpdateQuestion: (
    groupId: string,
    questionId: string,
    patch: Partial<BuilderQuestionItem>
  ) => void
  onSaveGroupToBank: (group: BuilderQuestionGroup) => void
}

export function ExamSectionEditorPanel({
  workspaceRef,
  focusMode,
  exam,
  active,
  activeIndex,
  activeMedia,
  activeAudio,
  activeImages,
  examReadonly,
  passagePreview,
  onTogglePassagePreview,
  numbering,
  savingBankId,
  skillIcon,
  onRequestRemoveSection,
  onUpdateSection,
  onUpdateSectionPart,
  onRemoveSectionMedia,
  onOpenMediaPicker,
  onOpenImagePicker,
  onOpenBank,
  onOpenGroupTypePicker,
  onUpdateGroup,
  onRemoveGroup,
  onAddQuestion,
  onEnsureQuestionCount,
  onRemoveQuestion,
  onUpdateQuestion,
  onSaveGroupToBank,
}: ExamSectionEditorPanelProps) {
  return (
    <div ref={workspaceRef} className="min-w-0 space-y-4">
      {!focusMode && (
        <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background/95 px-3 py-2 backdrop-blur-md">
          <RichTextFormatBar containerRef={workspaceRef} disabled={examReadonly} />
          <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
            Bôi đen chữ trong ô soạn thảo rồi bấm định dạng
          </span>
        </div>
      )}
      {!active ? (
        <Card className="border-dashed border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <IconBook size={32} className="text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chưa có phần nào. Thêm một phần từ cột bên trái để bắt đầu.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-border">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                {React.createElement(skillIcon[active.skill], {
                  size: 16,
                  className: "text-primary",
                })}
                <CardTitle className="font-heading text-sm font-bold">
                  {SKILL_LABEL[active.skill]} · {active.title}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={examReadonly}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => onRequestRemoveSection(activeIndex)}
                >
                  <IconTrash size={15} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
                <div className="space-y-1.5">
                  <Label className="text-xs">Tiêu đề phần</Label>
                  <Input
                    value={active.title}
                    disabled={examReadonly}
                    onChange={(e) => onUpdateSection(activeIndex, { title: e.target.value })}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {active.skill === "reading"
                      ? "Số Passage"
                      : active.skill === "listening"
                        ? "Số Part"
                        : "Số Task"}
                  </Label>
                  <Select
                    value={String(active.part)}
                    disabled={examReadonly}
                    onValueChange={(value) => onUpdateSectionPart(activeIndex, Number(value))}
                  >
                    <SelectTrigger aria-label="Chọn phần thi" className="w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {Array.from({ length: MAX_PARTS[active.skill] }, (_, idx) => idx + 1).map(
                          (num) => {
                            const usedByOther = exam.sections.some(
                              (s, idx) =>
                                idx !== activeIndex && s.skill === active.skill && s.part === num
                            )
                            const label =
                              active.skill === "reading"
                                ? `Passage ${num}`
                                : active.skill === "listening"
                                  ? `Part ${num}`
                                  : `Task ${num}`
                            return (
                              <SelectItem key={num} value={String(num)} disabled={usedByOther}>
                                {label}
                                {usedByOther ? " (đã có)" : ""}
                              </SelectItem>
                            )
                          }
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Hướng dẫn</Label>
                {RICH_EDITOR_ENABLED ? (
                  <RichTextEditor
                    key={`section-instructions-${active.id ?? activeIndex}`}
                    value={active.instructionsDoc ?? null}
                    legacyText={active.instructions ?? ""}
                    disabled={examReadonly}
                    compact
                    minHeight={72}
                    placeholder="VD: Questions 1–10. Complete the notes below..."
                    ariaLabel="Hướng dẫn của phần"
                    onChange={(doc, plainText) =>
                      onUpdateSection(activeIndex, {
                        instructionsDoc: doc,
                        instructions: plainText,
                      })
                    }
                  />
                ) : (
                  <Textarea
                    value={active.instructions ?? ""}
                    disabled={examReadonly}
                    onChange={(e) =>
                      onUpdateSection(activeIndex, { instructions: e.target.value })
                    }
                    placeholder="VD: Questions 1–10. Complete the notes below..."
                    rows={2}
                    className="resize-none text-sm"
                  />
                )}
              </div>

              {active.skill === "listening" && (
                <div className="space-y-2">
                  <Label className="text-xs">Audio của phần</Label>
                  <div className="space-y-2">
                    {activeAudio.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2"
                      >
                        <IconMusic size={16} className="text-primary" />
                        <span className="flex-1 truncate text-xs font-medium">
                          {m.originalName}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={examReadonly}
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => onRemoveSectionMedia(activeIndex, m.id)}
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    ))}
                    {activeAudio.length === 0 &&
                      activeMedia.length === 0 &&
                      (active.mediaIds ?? []).length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {active.mediaIds!.length} tệp audio đã gắn (id:{" "}
                          {active.mediaIds!.join(", ")})
                        </p>
                      )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={examReadonly}
                      className="gap-1.5 text-xs"
                      onClick={onOpenMediaPicker}
                    >
                      <IconPlus size={13} /> Chọn audio từ thư viện
                    </Button>
                  </div>
                </div>
              )}

              {active.skill === "reading" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Nội dung bài đọc (đánh nhãn đoạn A / B / C)</Label>
                    <button
                      type="button"
                      className="text-[11px] font-medium text-primary hover:underline"
                      onClick={onTogglePassagePreview}
                    >
                      {passagePreview ? "Chỉnh sửa" : "Xem trước"}
                    </button>
                  </div>
                  {passagePreview ? (
                    <div className="rounded-xl border border-border bg-card p-4">
                      {active.passageDoc ? (
                        <RichDocView doc={active.passageDoc} />
                      ) : (
                        <div className="prose prose-sm max-w-none leading-relaxed">
                          {(active.passageText ?? "").split(/\n{2,}/).map((para, i) => (
                            <p key={i} className="whitespace-pre-line text-sm">
                              <RichText text={para} />
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : RICH_EDITOR_ENABLED ? (
                    <RichTextEditor
                      key={`section-passage-${active.id ?? activeIndex}`}
                      value={active.passageDoc ?? null}
                      legacyText={active.passageText ?? ""}
                      disabled={examReadonly}
                      minHeight={280}
                      placeholder={
                        "Paragraph A\nNội dung đoạn A...\n\nParagraph B\nNội dung đoạn B..."
                      }
                      ariaLabel="Nội dung bài đọc"
                      onChange={(doc, plainText) =>
                        onUpdateSection(activeIndex, {
                          passageDoc: doc,
                          passageText: plainText,
                        })
                      }
                    />
                  ) : (
                    <Textarea
                      value={active.passageText ?? ""}
                      disabled={examReadonly}
                      onChange={(e) =>
                        onUpdateSection(activeIndex, { passageText: e.target.value })
                      }
                      placeholder={
                        "Paragraph A\nNội dung đoạn A...\n\nParagraph B\nNội dung đoạn B..."
                      }
                      rows={10}
                      className="resize-y text-sm leading-relaxed"
                    />
                  )}
                </div>
              )}

              {active.skill === "writing" && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
                  Writing sử dụng câu hỏi dạng <span className="font-mono">writing_task_1</span> /{" "}
                  <span className="font-mono">writing_task_2</span>. Thêm chúng ở danh sách câu
                  hỏi bên dưới.
                </div>
              )}

              {/* Section illustration (all skills) */}
              <div className="space-y-2">
                <Label className="text-xs">Ảnh minh hoạ của phần</Label>
                <div className="space-y-2">
                  {activeImages.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.url}
                        alt={m.originalName || "Ảnh minh hoạ"}
                        className="h-12 w-16 shrink-0 rounded-md border border-border object-cover"
                      />
                      <span className="flex-1 truncate text-xs font-medium">
                        {m.originalName || "Ảnh minh hoạ"}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={examReadonly}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => onRemoveSectionMedia(activeIndex, m.id)}
                      >
                        <IconTrash size={14} />
                      </Button>
                    </div>
                  ))}
                  {activeImages.length === 0 &&
                    activeMedia.length === 0 &&
                    (active.mediaIds ?? []).length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {active.mediaIds!.length} tệp đã gắn (id: {active.mediaIds!.join(", ")})
                      </p>
                    )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={examReadonly}
                    className="gap-1.5 text-xs"
                    onClick={onOpenImagePicker}
                  >
                    <IconPlus size={13} /> Chọn ảnh minh hoạ
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Question Groups */}
          <Card className="border-border">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <CardTitle className="font-heading text-sm font-bold">
                Nhóm câu hỏi (
                {(active.questionGroups ?? []).reduce(
                  (acc, g) => acc + g.questions.length,
                  0
                )}{" "}
                câu trong {(active.questionGroups ?? []).length} nhóm)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={examReadonly}
                  onClick={onOpenBank}
                  className="gap-1.5 text-xs"
                >
                  <IconSparkles size={13} /> Từ ngân hàng
                </Button>
                <Button
                  size="sm"
                  disabled={examReadonly}
                  onClick={onOpenGroupTypePicker}
                  className="gap-1.5 text-xs"
                >
                  <IconPlus size={13} /> Thêm nhóm câu hỏi
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-3">
              {(active.questionGroups ?? []).length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <IconAlertTriangle size={26} className="text-[var(--warning)]" />
                  <p className="text-sm text-muted-foreground">
                    Phần này chưa có nhóm câu hỏi. Thêm từ ngân hàng hoặc tạo nhóm mới.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(active.questionGroups ?? []).map((group) => (
                    <QuestionGroupEditor
                      key={group.id}
                      group={group}
                      examReadonly={examReadonly}
                      numbering={numbering}
                      onUpdateGroup={(patch) => onUpdateGroup(group.id, patch)}
                      onRemoveGroup={() => onRemoveGroup(group.id)}
                      onAddQuestion={() => onAddQuestion(group.id)}
                      onEnsureQuestionCount={(count) =>
                        onEnsureQuestionCount(group.id, count)
                      }
                      onRemoveQuestion={(qId) => onRemoveQuestion(group.id, qId)}
                      onUpdateQuestion={(qId, patch) =>
                        onUpdateQuestion(group.id, qId, patch)
                      }
                      onSaveToBank={() => onSaveGroupToBank(group)}
                      savingToBank={savingBankId === group.id}
                    />
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={examReadonly}
                    onClick={onOpenGroupTypePicker}
                    className="w-full gap-1.5 text-xs"
                  >
                    <IconPlus size={13} /> Thêm nhóm câu hỏi mới
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
