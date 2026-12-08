"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { IconBookmarkPlus, IconTrash } from "@tabler/icons-react"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { toast } from "sonner"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import { MediaPicker } from "@/components/shared/media-picker"
import { CompletionAnswerTable } from "./group-editor/completion-answer-table"
import { QuestionItemList } from "./group-editor/question-item-list"
import {
  formatGroupQuestionRange,
  isTemplateCompletionGroupType,
  type GroupConfig,
  type QuestionGroupEditorProps,
} from "./group-editor/group-config-types"
import { DEFAULT_PARAGRAPH_LABELS } from "./group-editor/pool-helpers"
import { useCompletionTemplateSync } from "./group-editor/use-completion-template-sync"
import { GroupImagePanel } from "./group-editor/group-image-panel"
import { GroupTypeConfigPanel } from "./group-editor/group-type-config"

export {
  toRoman,
  type GroupConfig,
  type QuestionGroupEditorProps,
} from "./group-editor/group-config-types"

function QuestionGroupEditorInner({
  group,
  examReadonly,
  numbering,
  richMedia,
  onUpdateGroup,
  onRemoveGroup,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
  onEnsureQuestionCount,
  onSaveToBank,
  savingToBank = false,
}: QuestionGroupEditorProps & { richMedia?: Record<string, string> }) {
  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"
  const config = (group.config || {}) as GroupConfig
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false)

  const updateConfig = (patch: Record<string, unknown>) => {
    onUpdateGroup({ config: { ...config, ...patch } })
  }

  const isTemplateCompletion = isTemplateCompletionGroupType(group.groupType)
  const isSummaryWithOptions = group.groupType === "summary_completion_options"
  const useRichTemplateEditor =
    isTemplateCompletion &&
    group.groupType !== "table_completion" &&
    richEditorEnabled

  const templateSync = useCompletionTemplateSync({
    groupId: group.id,
    groupType: group.groupType,
    config,
    questions: group.questions,
    useRichTemplateEditor,
    onUpdateGroup,
  })

  const mcOptions: Array<{ id: string; text: string }> = config.options ?? []
  const headingsPool: Array<{ id: string; text: string }> =
    config.headingsPool ?? []
  const featuresPool: Array<{ id: string; text: string }> =
    config.featuresPool ?? []
  const endingsPool: Array<{ id: string; text: string }> =
    config.endingsPool ?? []
  const paragraphLabels: string[] =
    config.paragraphLabels ?? [...DEFAULT_PARAGRAPH_LABELS]
  const optionsPool: Array<{ id: string; text: string }> =
    config.optionsPool ?? []
  const labels: Array<{ id: string; label: string }> = config.labels ?? []

  const isLabelling =
    group.groupType === "map_labelling" ||
    group.groupType === "diagram_labelling"
  const groupImage = (group.media ?? []).find((m) => m.type === "image")
  const qRangeText = formatGroupQuestionRange(group.questions, numbering)

  return (
    <div className="rounded-lg border border-border bg-surface transition-all">
      {/* Group Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Badge
            variant="categoryBlue"
            className="text-xs font-semibold"
          >
            {QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}
          </Badge>
          <span className="font-sans text-xs font-semibold tabular-nums text-muted-foreground">
            {qRangeText}
          </span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            ({group.questions.length} câu)
          </span>
        </div>
        <div className="flex items-center gap-1">
          {onSaveToBank && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Lưu nhóm câu hỏi vào ngân hàng"
                  disabled={savingToBank || examReadonly}
                  className="text-muted-foreground hover:text-primary"
                  onClick={onSaveToBank}
                >
                  <IconBookmarkPlus size={14} aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {savingToBank ? "Đang lưu…" : "Lưu nhóm này vào ngân hàng câu hỏi"}
              </TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Xóa nhóm câu hỏi"
                disabled={examReadonly}
                className="text-muted-foreground hover:text-destructive"
                onClick={onRemoveGroup}
              >
                <IconTrash size={14} aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Xóa nhóm câu hỏi này</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 p-3.5">
        {/* Instructions */}
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium text-foreground">
            Hướng dẫn làm bài
          </Label>
          {richEditorEnabled ? (
            <RichTextEditor
              key={`group-instructions-${group.id}`}
              value={group.instructionsDoc ?? null}
              legacyText={group.instructions ?? ""}
              richMedia={richMedia}
              disabled={examReadonly}
              compact
              minHeight={72}
              placeholder="VD: Questions 1–6. Do the following statements agree with the information..."
              ariaLabel="Hướng dẫn nhóm"
              onChange={(doc, plainText) =>
                onUpdateGroup({
                  instructionsDoc: doc,
                  instructions: plainText,
                })
              }
            />
          ) : (
            <Textarea
              value={group.instructions}
              disabled={examReadonly}
              onChange={(e) => onUpdateGroup({ instructions: e.target.value })}
              rows={2}
              className="resize-y text-xs leading-relaxed"
              placeholder="VD: Questions 1–6. Do the following statements agree with the information..."
            />
          )}
        </div>

        {!isLabelling && (
          <GroupImagePanel
            groupImage={groupImage}
            imageMediaId={config.imageMediaId}
            examReadonly={examReadonly}
            onOpenMediaPicker={() => setMediaPickerOpen(true)}
            onRemoveImage={() =>
              onUpdateGroup({
                config: { ...config, imageMediaId: undefined },
                media: [],
              })
            }
          />
        )}

        <GroupTypeConfigPanel
          groupId={group.id}
          groupType={group.groupType}
          config={config}
          questionCount={group.questions.length}
          examReadonly={examReadonly}
          useRichTemplateEditor={useRichTemplateEditor}
          richMedia={richMedia}
          mcOptions={mcOptions}
          headingsPool={headingsPool}
          paragraphLabels={paragraphLabels}
          featuresPool={featuresPool}
          endingsPool={endingsPool}
          optionsPool={optionsPool}
          labels={labels}
          templateSync={templateSync}
          onUpdateConfig={updateConfig}
          onEnsureQuestionCount={onEnsureQuestionCount}
          onOpenMediaPicker={() => setMediaPickerOpen(true)}
        />

        {isTemplateCompletion ? (
          <CompletionAnswerTable
            group={group}
            numbering={numbering}
            examReadonly={examReadonly}
            isSummaryWithOptions={isSummaryWithOptions}
            optionsPool={optionsPool}
            richMedia={richMedia}
            onUpdateQuestion={onUpdateQuestion}
            onRemoveBlank={templateSync.handleRemoveBlankQuestion}
          />
        ) : (
          <QuestionItemList
            questions={group.questions}
            groupType={group.groupType}
            numbering={numbering}
            examReadonly={examReadonly}
            richMedia={richMedia}
            maxSelections={Number(config.maxSelections) || 2}
            mcOptions={mcOptions}
            headingsPool={headingsPool}
            paragraphLabels={paragraphLabels}
            featuresPool={featuresPool}
            endingsPool={endingsPool}
            optionsPool={optionsPool}
            labels={labels}
            onAddQuestion={onAddQuestion}
            onRemoveQuestion={onRemoveQuestion}
            onUpdateQuestion={onUpdateQuestion}
          />
        )}
      </div>

      {/* Media Picker Dialog */}
      <MediaPicker
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        type="image"
        onSelect={(item) => {
          onUpdateGroup({
            config: { ...config, imageMediaId: item.id },
            media: [
              {
                id: item.id,
                url: item.url,
                type: item.type,
                originalName: item.originalName,
              },
            ],
          })
          setMediaPickerOpen(false)
          toast.success(
            isLabelling ? "Đã chọn ảnh sơ đồ." : "Đã chọn ảnh cho nhóm."
          )
        }}
      />
    </div>
  )
}

export const QuestionGroupEditor = React.memo(
  QuestionGroupEditorInner,
  (prev, next) => {
    if (prev.examReadonly !== next.examReadonly) return false
    if (prev.savingToBank !== next.savingToBank) return false
    if (prev.numbering !== next.numbering) return false
    if (prev.richMedia !== next.richMedia) return false
    if (prev.group !== next.group) return false
    if (prev.onUpdateGroup !== next.onUpdateGroup) return false
    if (prev.onRemoveGroup !== next.onRemoveGroup) return false
    if (prev.onAddQuestion !== next.onAddQuestion) return false
    if (prev.onRemoveQuestion !== next.onRemoveQuestion) return false
    if (prev.onUpdateQuestion !== next.onUpdateQuestion) return false
    if (prev.onEnsureQuestionCount !== next.onEnsureQuestionCount) return false
    if (prev.onSaveToBank !== next.onSaveToBank) return false
    return true
  }
)
