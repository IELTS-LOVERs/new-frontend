"use client"

import * as React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { IconBook, type TablerIcon } from "@tabler/icons-react"
import type {
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
  MediaItem,
  SkillType,
} from "@/lib/api/types"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import { SectionMetaCard } from "./section-meta-card"
import { SectionGroupsSection } from "./section-groups-section"
import { WritingTaskEditorCard } from "./writing-task-editor-card"
import { SpeakingSectionEditorCard } from "./speaking-section-editor-card"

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
    <div ref={workspaceRef} className="flex min-w-0 flex-col gap-4">
      {!focusMode && (
        <div className="sticky top-12 z-20 flex flex-wrap items-center gap-2 border-b border-border bg-surface/95 py-2 backdrop-blur-xs">
          <RichTextFormatBar containerRef={workspaceRef} disabled={examReadonly} />
          <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
            Bôi đen chữ trong ô soạn thảo rồi bấm định dạng
          </span>
        </div>
      )}
      {!active ? (
        <Card className="border-dashed border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBook size={32} className="text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chưa có phần nào. Thêm một phần từ cột bên trái để bắt đầu.
            </p>
          </CardContent>
        </Card>
      ) : active.skill === "writing" ? (
        <WritingTaskEditorCard
          exam={exam}
          active={active}
          activeIndex={activeIndex}
          activeImages={activeImages}
          examReadonly={examReadonly}
          passagePreview={passagePreview}
          onTogglePassagePreview={onTogglePassagePreview}
          skillIcon={skillIcon}
          onRequestRemoveSection={onRequestRemoveSection}
          onUpdateSection={onUpdateSection}
          onUpdateSectionPart={onUpdateSectionPart}
          onRemoveSectionMedia={onRemoveSectionMedia}
          onOpenImagePicker={onOpenImagePicker}
        />
      ) : active.skill === "speaking" ? (
        <SpeakingSectionEditorCard
          exam={exam}
          active={active}
          activeIndex={activeIndex}
          examReadonly={examReadonly}
          numbering={numbering}
          skillIcon={skillIcon}
          onRequestRemoveSection={onRequestRemoveSection}
          onUpdateSection={onUpdateSection}
          onUpdateSectionPart={onUpdateSectionPart}
        />
      ) : (
        <>
          <SectionMetaCard
            exam={exam}
            active={active}
            activeIndex={activeIndex}
            activeMedia={activeMedia}
            activeAudio={activeAudio}
            activeImages={activeImages}
            examReadonly={examReadonly}
            passagePreview={passagePreview}
            onTogglePassagePreview={onTogglePassagePreview}
            skillIcon={skillIcon}
            onRequestRemoveSection={onRequestRemoveSection}
            onUpdateSection={onUpdateSection}
            onUpdateSectionPart={onUpdateSectionPart}
            onRemoveSectionMedia={onRemoveSectionMedia}
            onOpenMediaPicker={onOpenMediaPicker}
            onOpenImagePicker={onOpenImagePicker}
          />
          <SectionGroupsSection
            active={active}
            examReadonly={examReadonly}
            numbering={numbering}
            richMedia={exam.richMedia}
            savingBankId={savingBankId}
            onOpenBank={onOpenBank}
            onOpenGroupTypePicker={onOpenGroupTypePicker}
            onUpdateGroup={onUpdateGroup}
            onRemoveGroup={onRemoveGroup}
            onAddQuestion={onAddQuestion}
            onEnsureQuestionCount={onEnsureQuestionCount}
            onRemoveQuestion={onRemoveQuestion}
            onUpdateQuestion={onUpdateQuestion}
            onSaveGroupToBank={onSaveGroupToBank}
          />
        </>
      )}
    </div>
  )
}
