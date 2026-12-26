"use client"

import * as React from "react"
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
import { IconTrash, type TablerIcon } from "@tabler/icons-react"
import { SKILL_LABEL } from "@/lib/format"
import type {
  BuilderExam,
  BuilderSection,
  MediaItem,
  SkillType,
} from "@/lib/api/types"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RichDocView } from "@/features/rich-text/render"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { SectionMediaList } from "./section-media-list"

export interface SectionMetaCardProps {
  exam: BuilderExam
  active: BuilderSection
  activeIndex: number
  activeMedia: MediaItem[]
  activeAudio: MediaItem[]
  activeImages: MediaItem[]
  examReadonly: boolean
  passagePreview: boolean
  onTogglePassagePreview: () => void
  skillIcon: Record<SkillType, TablerIcon>
  onRequestRemoveSection: (index: number) => void
  onUpdateSection: (index: number, patch: Partial<BuilderSection>) => void
  onUpdateSectionPart: (index: number, nextPart: number) => void
  onRemoveSectionMedia: (index: number, mediaId: string) => void
  onOpenMediaPicker: () => void
  onOpenImagePicker: () => void
}

export function SectionMetaCard({
  exam,
  active,
  activeIndex,
  activeMedia,
  activeAudio,
  activeImages,
  examReadonly,
  passagePreview,
  onTogglePassagePreview,
  skillIcon,
  onRequestRemoveSection,
  onUpdateSection,
  onUpdateSectionPart,
  onRemoveSectionMedia,
  onOpenMediaPicker,
  onOpenImagePicker,
}: SectionMetaCardProps) {
  return (
    <Card className="border-border">
      <CardHeader className="items-center border-b border-border pb-3">
        <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
          {React.createElement(skillIcon[active.skill], {
            size: 16,
            className: "shrink-0 text-primary",
          })}
          <span className="truncate">
            {SKILL_LABEL[active.skill]} · {active.title}
          </span>
        </CardTitle>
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
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Tiêu đề phần</Label>
            <Input
              value={active.title}
              disabled={examReadonly}
              onChange={(e) => onUpdateSection(activeIndex, { title: e.target.value })}
              className="h-9 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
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

        <div className="flex flex-col gap-1.5">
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
                onUpdateSection(activeIndex, {
                  instructions: e.target.value,
                  instructionsDoc: null,
                })
              }
              placeholder="VD: Questions 1–10. Complete the notes below..."
              rows={2}
              className="resize-none text-sm"
            />
          )}
        </div>

        {active.skill === "reading" && (
          <div className="flex flex-col gap-2">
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
              <div className="rounded-lg border border-border bg-surface p-4">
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
                  onUpdateSection(activeIndex, {
                    passageText: e.target.value,
                    passageDoc: null,
                  })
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
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
            Writing sử dụng câu hỏi dạng <span className="font-mono">writing_task_1</span> /{" "}
            <span className="font-mono">writing_task_2</span>. Thêm chúng ở danh sách câu
            hỏi bên dưới.
          </div>
        )}

        <SectionMediaList
          active={active}
          activeIndex={activeIndex}
          activeMedia={activeMedia}
          activeAudio={activeAudio}
          activeImages={activeImages}
          examReadonly={examReadonly}
          onRemoveSectionMedia={onRemoveSectionMedia}
          onOpenMediaPicker={onOpenMediaPicker}
          onOpenImagePicker={onOpenImagePicker}
        />
      </CardContent>
    </Card>
  )
}
