"use client"

import * as React from "react"
import type { Editor } from "@tiptap/react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { IconPlus } from "@tabler/icons-react"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import type { QuestionGroupType, RichDoc } from "@/lib/api/types"
import { OptionsPoolConfig, type PoolItem } from "./pool-config-editor"
import { TemplateLivePreview } from "./template-live-preview"
import type { GroupConfig } from "./group-config-types"

export interface CompletionTemplatePanelProps {
  groupId: string
  groupType: QuestionGroupType
  config: GroupConfig
  examReadonly: boolean
  isSummaryOptions: boolean
  useRichTemplateEditor: boolean
  richMedia?: Record<string, string>
  optionsPool: PoolItem[]
  templateValue: string
  templateDocValue: RichDoc | null
  nextBlank: number
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  tableTemplateContainerRef: React.RefObject<HTMLDivElement | null>
  templateEditorRef: React.MutableRefObject<Editor | null>
  onUpdateConfig: (patch: Record<string, unknown>) => void
  onAddOptionsPoolItem: () => void
  onRemoveOptionsPoolItem: (index: number) => void
  onUpdateOptionsPoolItemText: (index: number, text: string) => void
  onInsertBlank: () => void
  onInsertTableTemplate: () => void
  onTemplatePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void
}

export function CompletionTemplatePanel({
  groupId,
  groupType,
  config,
  examReadonly,
  isSummaryOptions,
  useRichTemplateEditor,
  richMedia,
  optionsPool,
  templateValue,
  templateDocValue,
  nextBlank,
  textareaRef,
  tableTemplateContainerRef,
  templateEditorRef,
  onUpdateConfig,
  onAddOptionsPoolItem,
  onRemoveOptionsPoolItem,
  onUpdateOptionsPoolItemText,
  onInsertBlank,
  onInsertTableTemplate,
  onTemplatePaste,
}: CompletionTemplatePanelProps) {
  const allowNumId = React.useId()
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/15 p-3">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <Label className="text-xs font-semibold">
            Giới hạn số từ:
          </Label>
          <Input
            type="number"
            min={1}
            max={5}
            value={config.maxWords ?? 2}
            disabled={examReadonly}
            onChange={(e) =>
              onUpdateConfig({ maxWords: Number(e.target.value) || 2 })
            }
            className="h-7 w-16 text-center font-mono text-xs"
          />
        </div>

        {!isSummaryOptions && (
          <div className="flex items-center gap-1.5 text-xs select-none">
            <Checkbox
              id={allowNumId}
              checked={config.allowNumbers ?? true}
              disabled={examReadonly}
              onCheckedChange={(checked) =>
                onUpdateConfig({ allowNumbers: checked === true })
              }
            />
            <Label htmlFor={allowNumId} className="cursor-pointer text-xs font-normal">
              Cho phép kèm chữ số (AND/OR A NUMBER)
            </Label>
          </div>
        )}
      </div>

      {/* Word Bank Pool for Summary with Options */}
      {isSummaryOptions && (
        <OptionsPoolConfig
          optionsPool={optionsPool}
          allowChangeAnswer={Boolean(config.allowChangeAnswer ?? true)}
          examReadonly={examReadonly}
          onAddOptionsPoolItem={onAddOptionsPoolItem}
          onRemoveOptionsPoolItem={onRemoveOptionsPoolItem}
          onUpdateOptionsPoolItemText={onUpdateOptionsPoolItemText}
          onToggleAllowChangeAnswer={(allowed) =>
            onUpdateConfig({ allowChangeAnswer: allowed })
          }
        />
      )}

      {/* Template Editor */}
      <div className="space-y-1.5 border-t border-border pt-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <Label className="text-xs font-semibold">
              Mẫu đoạn văn tóm tắt / Ghi chú
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Đặt con trỏ vào vị trí cần điền rồi bấm{" "}
              <span className="font-semibold text-primary">
                + Chèn ô trống
              </span>
              . Hệ thống tự sinh thẻ{" "}
              <code className="rounded bg-muted px-1 font-mono font-bold text-primary">
                [X]
              </code>{" "}
              và đồng bộ đáp án bên dưới ngay lập tức.
            </p>
          </div>
          {!examReadonly && !useRichTemplateEditor && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {groupType === "table_completion" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onInsertTableTemplate}
                  onMouseDown={(e) => e.preventDefault()}
                  className="h-7 gap-1.5 text-xs"
                >
                  <IconPlus size={12} /> Chèn khung Bảng mẫu
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={onInsertBlank}
                onMouseDown={(e) => e.preventDefault()}
                className="h-7 gap-1.5 border-primary/30 text-xs text-primary hover:bg-primary/5"
              >
                <IconPlus size={12} /> Chèn ô trống [{nextBlank}]
              </Button>
            </div>
          )}
        </div>
        {useRichTemplateEditor ? (
          <RichTextEditor
            key={`template-doc-${groupId}`}
            value={templateDocValue}
            legacyText={templateValue}
            richMedia={richMedia}
            disabled={examReadonly}
            minHeight={150}
            placeholder={
              "Complete the notes below:\n- Ancient people discovered tea in [1] around 2700 BC.\n- The leaves were initially used for [2] purposes."
            }
            ariaLabel="Đoạn văn tóm tắt / Ghi chú"
            onEditorReady={(editor) => {
              templateEditorRef.current = editor
            }}
            toolbarExtra={
              !examReadonly ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onInsertBlank}
                  className="h-8 gap-1 border-primary/30 px-2.5 text-xs text-primary hover:bg-primary/5"
                >
                  <IconPlus size={12} /> Chèn ô trống [{nextBlank}]
                </Button>
              ) : undefined
            }
            onChange={(doc, plainText) =>
              onUpdateConfig({ templateDoc: doc, template: plainText })
            }
          />
        ) : (
          <div ref={tableTemplateContainerRef} className="space-y-1.5">
            <RichTextFormatBar
              containerRef={tableTemplateContainerRef}
              disabled={examReadonly}
              className="rounded-lg border border-border bg-card px-2 py-1"
            />
            <Textarea
              ref={textareaRef}
              value={config.template ?? ""}
              disabled={examReadonly}
              onChange={(e) => onUpdateConfig({ template: e.target.value })}
              onPaste={onTemplatePaste}
              rows={5}
              className="resize-y font-mono text-xs leading-relaxed"
              placeholder={
                groupType === "table_completion"
                  ? "| Country | Capital | Note |\n| --- | --- | --- |\n| France | [1] | [2] |\n| Japan | [3] | [4] |"
                  : "Complete the notes below:\n- Ancient people discovered tea in [1] around 2700 BC.\n- The leaves were initially used for [2] purposes."
              }
            />
          </div>
        )}
        {(templateValue.trim().length > 0 || Boolean(templateDocValue)) && (
          <TemplateLivePreview
            template={templateValue}
            templateDoc={templateDocValue}
            groupType={groupType}
            richMedia={richMedia}
          />
        )}
      </div>
    </div>
  )
}
