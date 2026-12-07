"use client"

import * as React from "react"
import { toast } from "sonner"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { QuestionGroupType } from "@/lib/api/types"
import type { GroupConfig } from "./group-config-types"
import {
  MCOptionsConfig,
  HeadingsPoolConfig,
  ParagraphLabelsConfig,
  FeaturesPoolConfig,
  EndingsPoolConfig,
  type MCOption,
  type PoolItem,
  type LabelItem,
} from "./pool-config-editor"
import {
  appendLabelItem,
  appendLetteredPoolItem,
  appendParagraphLabel,
  appendRomanPoolItem,
  removeLabelItem,
  removeLetteredPoolItem,
  removeLetteredPoolItemById,
  removeParagraphLabel,
  removeRomanPoolItem,
  updateLabelText,
  updatePoolItemText,
} from "./pool-helpers"
import { CompletionTemplatePanel } from "./completion-template-panel"
import { LabellingImagePanel } from "./group-image-panel"
import type { UseCompletionTemplateSyncResult } from "./use-completion-template-sync"

export function ShortAnswerConfigPanel({
  maxWords,
  allowNumbers,
  examReadonly,
  onUpdateConfig,
}: {
  maxWords?: number
  allowNumbers?: boolean
  examReadonly: boolean
  onUpdateConfig: (patch: Record<string, unknown>) => void
}) {
  const allowNumId = React.useId()
  return (
    <div className="flex items-center gap-4 rounded-lg border border-border bg-muted/15 p-2.5 text-xs">
      <div className="flex items-center gap-1.5">
        <Label className="text-xs font-semibold">Số từ tối đa:</Label>
        <Input
          type="number"
          min={1}
          max={5}
          value={maxWords ?? 3}
          disabled={examReadonly}
          onChange={(e) =>
            onUpdateConfig({ maxWords: Number(e.target.value) || 3 })
          }
          className="h-7 w-16 text-center font-mono text-xs"
        />
      </div>
      <div className="flex items-center gap-1.5 select-none">
        <Checkbox
          id={allowNumId}
          checked={allowNumbers ?? true}
          disabled={examReadonly}
          onCheckedChange={(checked) =>
            onUpdateConfig({ allowNumbers: checked === true })
          }
        />
        <Label htmlFor={allowNumId} className="cursor-pointer text-xs font-normal">
          Cho phép kèm chữ số (AND/OR A NUMBER)
        </Label>
      </div>
    </div>
  )
}

export function WritingTaskNotice({
  groupType,
}: {
  groupType: QuestionGroupType
}) {
  return (
    <div className="space-y-1 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
      <p className="font-semibold text-primary">
        {groupType === "writing_task_1"
          ? "Writing Task 1 — Tối thiểu 150 từ"
          : "Writing Task 2 — Tối thiểu 250 từ"}
      </p>
      <p>
        Nhập đề bài chi tiết vào câu hỏi bên dưới. Hệ thống sẽ tự động tính số
        từ khi học sinh làm bài.
      </p>
    </div>
  )
}

export function SpeakingPartNotice({
  groupType,
}: {
  groupType: QuestionGroupType
}) {
  const title =
    groupType === "speaking_part_2"
      ? "Speaking Part 2 — Cue Card (1 phút chuẩn bị, 2 phút nói)"
      : groupType === "speaking_part_3"
        ? "Speaking Part 3 — Thảo luận mở rộng"
        : "Speaking Part 1 — Phỏng vấn"
  return (
    <div className="space-y-1 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
      <p className="font-semibold text-primary">{title}</p>
      <p>
        Câu hỏi Speaking không yêu cầu đáp án đúng; học viên sẽ trả lời bằng
        ghi âm giọng nói.
      </p>
    </div>
  )
}

export interface GroupTypeConfigPanelProps {
  groupId: string
  groupType: QuestionGroupType
  config: GroupConfig
  questionCount: number
  examReadonly: boolean
  useRichTemplateEditor: boolean
  richMedia?: Record<string, string>
  mcOptions: MCOption[]
  headingsPool: PoolItem[]
  paragraphLabels: string[]
  featuresPool: PoolItem[]
  endingsPool: PoolItem[]
  optionsPool: PoolItem[]
  labels: LabelItem[]
  templateSync: UseCompletionTemplateSyncResult
  onUpdateConfig: (patch: Record<string, unknown>) => void
  onEnsureQuestionCount?: (count: number) => void
  onOpenMediaPicker: () => void
}

export function GroupTypeConfigPanel({
  groupId,
  groupType,
  config,
  questionCount,
  examReadonly,
  useRichTemplateEditor,
  richMedia,
  mcOptions,
  headingsPool,
  paragraphLabels,
  featuresPool,
  endingsPool,
  optionsPool,
  labels,
  templateSync,
  onUpdateConfig,
  onEnsureQuestionCount,
  onOpenMediaPicker,
}: GroupTypeConfigPanelProps) {
  const isMCSingle = groupType === "multiple_choice_single"
  const isMCMultiple = groupType === "multiple_choice_multiple"
  const isHeadings = groupType === "matching_headings"
  const isInfo = groupType === "matching_information"
  const isFeatures = groupType === "matching_features"
  const isEndings = groupType === "matching_sentence_endings"
  const isSummaryOptions = groupType === "summary_completion_options"
  const isLabelling =
    groupType === "map_labelling" || groupType === "diagram_labelling"
  const isCompletion = [
    "sentence_completion",
    "note_completion",
    "table_completion",
    "summary_completion",
    "form_completion",
    "flow_chart_completion",
  ].includes(groupType)
  const isShortAnswer = groupType === "short_answer"
  const isWriting = groupType.startsWith("writing_task")
  const isSpeaking = groupType.startsWith("speaking_part_")

  return (
    <>
      {(isMCSingle || isMCMultiple) && (
        <MCOptionsConfig
          options={mcOptions}
          isMultiple={isMCMultiple}
          maxSelections={Number(config.maxSelections) || 2}
          questionCount={questionCount}
          examReadonly={examReadonly}
          onAddOption={() =>
            onUpdateConfig({ options: appendLetteredPoolItem(mcOptions) })
          }
          onRemoveOption={(optId) => {
            const result = removeLetteredPoolItemById(mcOptions, optId, 2)
            if (!result.removed) {
              toast.error("Cần ít nhất 2 lựa chọn.")
              return
            }
            onUpdateConfig({ options: result.items })
          }}
          onUpdateOptionText={(idx, text) =>
            onUpdateConfig({ options: updatePoolItemText(mcOptions, idx, text) })
          }
          onUpdateMaxSelections={(val) => onUpdateConfig({ maxSelections: val })}
          onEnsureQuestionCount={onEnsureQuestionCount}
        />
      )}

      {isHeadings && (
        <HeadingsPoolConfig
          headingsPool={headingsPool}
          examReadonly={examReadonly}
          onAddHeading={() =>
            onUpdateConfig({ headingsPool: appendRomanPoolItem(headingsPool) })
          }
          onRemoveHeading={(idx) =>
            onUpdateConfig({
              headingsPool: removeRomanPoolItem(headingsPool, idx),
            })
          }
          onUpdateHeadingText={(idx, text) =>
            onUpdateConfig({
              headingsPool: updatePoolItemText(headingsPool, idx, text),
            })
          }
        />
      )}

      {isInfo && (
        <ParagraphLabelsConfig
          paragraphLabels={paragraphLabels}
          allowReuse={Boolean(config.allowReuse ?? true)}
          examReadonly={examReadonly}
          onAddParagraph={() =>
            onUpdateConfig({
              paragraphLabels: appendParagraphLabel(paragraphLabels),
            })
          }
          onRemoveParagraph={(idx) =>
            onUpdateConfig({
              paragraphLabels: removeParagraphLabel(paragraphLabels, idx),
            })
          }
          onToggleAllowReuse={(allowed) =>
            onUpdateConfig({ allowReuse: allowed })
          }
        />
      )}

      {isFeatures && (
        <FeaturesPoolConfig
          featuresPool={featuresPool}
          allowReuse={Boolean(config.allowReuse ?? true)}
          examReadonly={examReadonly}
          onAddFeature={() =>
            onUpdateConfig({
              featuresPool: appendLetteredPoolItem(featuresPool),
            })
          }
          onRemoveFeature={(idx) =>
            onUpdateConfig({
              featuresPool: removeLetteredPoolItem(featuresPool, idx),
            })
          }
          onUpdateFeatureText={(idx, text) =>
            onUpdateConfig({
              featuresPool: updatePoolItemText(featuresPool, idx, text),
            })
          }
          onToggleAllowReuse={(allowed) =>
            onUpdateConfig({ allowReuse: allowed })
          }
        />
      )}

      {isEndings && (
        <EndingsPoolConfig
          endingsPool={endingsPool}
          examReadonly={examReadonly}
          onAddEnding={() =>
            onUpdateConfig({ endingsPool: appendLetteredPoolItem(endingsPool) })
          }
          onRemoveEnding={(idx) =>
            onUpdateConfig({
              endingsPool: removeLetteredPoolItem(endingsPool, idx),
            })
          }
          onUpdateEndingText={(idx, text) =>
            onUpdateConfig({
              endingsPool: updatePoolItemText(endingsPool, idx, text),
            })
          }
        />
      )}

      {(isCompletion || isSummaryOptions) && (
        <CompletionTemplatePanel
          groupId={groupId}
          groupType={groupType}
          config={config}
          examReadonly={examReadonly}
          isSummaryOptions={isSummaryOptions}
          useRichTemplateEditor={useRichTemplateEditor}
          richMedia={richMedia}
          optionsPool={optionsPool}
          templateValue={templateSync.templateValue}
          templateDocValue={templateSync.templateDocValue}
          nextBlank={templateSync.nextBlank}
          textareaRef={templateSync.textareaRef}
          tableTemplateContainerRef={templateSync.tableTemplateContainerRef}
          templateEditorRef={templateSync.templateEditorRef}
          onUpdateConfig={onUpdateConfig}
          onAddOptionsPoolItem={() =>
            onUpdateConfig({ optionsPool: appendLetteredPoolItem(optionsPool) })
          }
          onRemoveOptionsPoolItem={(idx) =>
            onUpdateConfig({
              optionsPool: removeLetteredPoolItem(optionsPool, idx),
            })
          }
          onUpdateOptionsPoolItemText={(idx, text) =>
            onUpdateConfig({
              optionsPool: updatePoolItemText(optionsPool, idx, text),
            })
          }
          onInsertBlank={templateSync.handleInsertBlank}
          onInsertTableTemplate={templateSync.handleInsertTableTemplate}
          onTemplatePaste={templateSync.handleTemplatePaste}
        />
      )}

      {isLabelling && (
        <LabellingImagePanel
          imageMediaId={config.imageMediaId}
          labels={labels}
          examReadonly={examReadonly}
          onOpenMediaPicker={onOpenMediaPicker}
          onAddLabel={() =>
            onUpdateConfig({ labels: appendLabelItem(labels) })
          }
          onRemoveLabel={(idx) =>
            onUpdateConfig({ labels: removeLabelItem(labels, idx) })
          }
          onUpdateLabelText={(idx, label) =>
            onUpdateConfig({ labels: updateLabelText(labels, idx, label) })
          }
        />
      )}

      {isShortAnswer && (
        <ShortAnswerConfigPanel
          maxWords={config.maxWords}
          allowNumbers={config.allowNumbers}
          examReadonly={examReadonly}
          onUpdateConfig={onUpdateConfig}
        />
      )}

      {isWriting && <WritingTaskNotice groupType={groupType} />}
      {isSpeaking && <SpeakingPartNotice groupType={groupType} />}
    </>
  )
}
