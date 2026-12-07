"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { IconAlertTriangle, IconPlus, IconSparkles } from "@tabler/icons-react"
import type {
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
} from "@/lib/api/types"
import { QuestionGroupEditor } from "@/features/questions/question-group-editor"

export interface SectionGroupsSectionProps {
  active: BuilderSection
  examReadonly: boolean
  numbering: Map<string, number>
  richMedia?: Record<string, string>
  savingBankId: string | null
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

export function SectionGroupsSection({
  active,
  examReadonly,
  numbering,
  richMedia,
  savingBankId,
  onOpenBank,
  onOpenGroupTypePicker,
  onUpdateGroup,
  onRemoveGroup,
  onAddQuestion,
  onEnsureQuestionCount,
  onRemoveQuestion,
  onUpdateQuestion,
  onSaveGroupToBank,
}: SectionGroupsSectionProps) {
  const groups = active.questionGroups ?? []
  const totalQuestions = groups.reduce((acc, g) => acc + g.questions.length, 0)

  return (
    <section className="flex flex-col gap-3 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-bold text-foreground">
          Nhóm câu hỏi (
          <span className="font-sans tabular-nums">{totalQuestions}</span> câu trong{" "}
          <span className="font-sans tabular-nums">{groups.length}</span> nhóm)
        </h2>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={examReadonly}
            onClick={onOpenBank}
            className="text-xs"
          >
            <IconSparkles data-icon="inline-start" aria-hidden />
            Từ ngân hàng
          </Button>
          <Button
            variant="default"
            size="sm"
            disabled={examReadonly}
            onClick={onOpenGroupTypePicker}
            className="text-xs"
          >
            <IconPlus data-icon="inline-start" aria-hidden />
            Thêm nhóm câu hỏi
          </Button>
        </div>
      </div>

      <Separator />

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-surface py-10 text-center">
          <IconAlertTriangle size={24} className="text-[var(--warning)]" />
          <p className="text-sm text-muted-foreground">
            Phần này chưa có nhóm câu hỏi. Thêm từ ngân hàng hoặc tạo nhóm mới.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((group) => (
            <QuestionGroupEditor
              key={group.id}
              group={group}
              examReadonly={examReadonly}
              numbering={numbering}
              richMedia={richMedia}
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
            className="w-full text-xs"
          >
            <IconPlus data-icon="inline-start" aria-hidden />
            Thêm nhóm câu hỏi mới
          </Button>
        </div>
      )}
    </section>
  )
}
