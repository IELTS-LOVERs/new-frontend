"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { IconCheck, IconPlus, IconRefresh } from "@tabler/icons-react"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { createClientId } from "@/lib/utils"
import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"
import { QuestionGroupEditor } from "./question-group-editor"
import { QuestionTypePickerDialog } from "./question-type-picker-dialog"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import type {
  BankQuestionGroup,
  CandidateSection,
  QuestionGroupType,
  SkillType,
} from "@/lib/api/types"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import {
  buildBankGroupPayload,
  emptyEditorGroup,
  ensureBankGroupQuestionCount,
  toEditorGroup,
  type EditorGroup,
} from "./bank-group-helpers"

export interface BankGroupFormProps {
  initial?: BankQuestionGroup | null
  lockedSkill?: SkillType
  lockedPart?: number
  submitLabel?: string
  onSave: (payload: CreateBankGroupPayload) => void
}

export function BankGroupForm({
  initial,
  lockedSkill,
  lockedPart,
  submitLabel = "Lưu vào ngân hàng",
  onSave,
}: BankGroupFormProps) {
  const [skill, setSkill] = React.useState<SkillType>(
    initial?.skill ?? lockedSkill ?? "reading"
  )
  const [part, setPart] = React.useState<number>(initial?.part ?? lockedPart ?? 1)
  const [group, setGroup] = React.useState<EditorGroup | null>(() =>
    initial ? toEditorGroup(initial) : null
  )
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const formRef = React.useRef<HTMLDivElement | null>(null)

  const numbering = React.useMemo(() => {
    const map = new Map<string, number>()
    ;(group?.questions ?? []).forEach((q, index) => map.set(q.id, index + 1))
    return map
  }, [group])

  const selectGroupType = (groupType: QuestionGroupType) => {
    setGroup(emptyEditorGroup(groupType))
    setPickerOpen(false)
  }

  const handleSubmit = () => {
    if (!group) {
      toast.error("Hãy chọn dạng câu hỏi cho nhóm.")
      return
    }
    if (group.questions.length === 0) {
      toast.error("Nhóm câu hỏi phải có ít nhất 1 câu.")
      return
    }
    onSave(buildBankGroupPayload(skill, part, group))
  }

  const pickerSection = {
    skill,
    part,
    title: SKILL_LABEL[skill],
    questions: [],
  } as CandidateSection

  return (
    <div ref={formRef} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Kỹ năng</Label>
          <Select
            value={skill}
            onValueChange={(v) => {
              const nextSkill = v as SkillType
              setSkill(nextSkill)
              const maxPart =
                nextSkill === "listening" ? 4 : nextSkill === "writing" ? 2 : 3
              setPart((prev) => Math.min(prev, maxPart))
            }}
            disabled={Boolean(lockedSkill)}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="listening">Listening</SelectItem>
                <SelectItem value="reading">Reading</SelectItem>
                <SelectItem value="writing">Writing</SelectItem>
                <SelectItem value="speaking">Speaking</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Part / Task</Label>
          <Select
            value={String(part)}
            onValueChange={(v) => setPart(Number(v))}
            disabled={Boolean(lockedPart)}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="1">Part / Task 1</SelectItem>
                <SelectItem value="2">Part / Task 2</SelectItem>
                {skill !== "writing" && <SelectItem value="3">Part 3</SelectItem>}
                {skill === "listening" && <SelectItem value="4">Part 4</SelectItem>}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">Dạng nhóm câu hỏi</Label>
          {group && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-[11px] text-muted-foreground"
              onClick={() => setPickerOpen(true)}
            >
              <IconRefresh size={12} /> Đổi dạng
            </Button>
          )}
        </div>
        {group ? (
          <Badge variant="secondary" className="font-medium">
            {QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}
          </Badge>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="w-full gap-1.5 border-dashed text-xs"
            onClick={() => setPickerOpen(true)}
          >
            <IconPlus size={14} /> Chọn dạng câu hỏi
          </Button>
        )}
      </div>

      {group && (
        <>
          <div className="flex justify-end">
            <RichTextFormatBar containerRef={formRef} />
          </div>
          <QuestionGroupEditor
            group={group}
            examReadonly={false}
            numbering={numbering}
            richMedia={group.richMedia}
            onUpdateGroup={(patch) => setGroup((prev) => (prev ? { ...prev, ...patch } : prev))}
            onRemoveGroup={() => setGroup(null)}
            onAddQuestion={() =>
              setGroup((prev) =>
                prev
                  ? {
                      ...prev,
                      questions: [
                        ...prev.questions,
                        {
                          id: createClientId("bank-q"),
                          questionNumber: prev.questions.length + 1,
                          prompt: "",
                          points: 1,
                          acceptedAnswers: [],
                        },
                      ],
                    }
                  : prev
              )
            }
            onRemoveQuestion={(qId) =>
              setGroup((prev) =>
                prev ? { ...prev, questions: prev.questions.filter((q) => q.id !== qId) } : prev
              )
            }
            onEnsureQuestionCount={(count) =>
              setGroup((prev) => (prev ? ensureBankGroupQuestionCount(prev, count) : prev))
            }
            onUpdateQuestion={(qId, patch) =>
              setGroup((prev) =>
                prev
                  ? {
                      ...prev,
                      questions: prev.questions.map((q) => (q.id === qId ? { ...q, ...patch } : q)),
                    }
                  : prev
              )
            }
          />
        </>
      )}

      <div className="sticky bottom-0 z-10 -mx-6 mt-4 -mb-6 flex justify-end gap-2 border-t border-border bg-popover/95 px-6 py-3 backdrop-blur-sm">
        <Button
          type="button"
          variant="default"
          size="sm"
          className="h-9 gap-1.5 text-xs font-semibold"
          disabled={!group || group.questions.length === 0}
          onClick={handleSubmit}
        >
          <IconCheck size={15} />
          {submitLabel}
        </Button>
      </div>

      <QuestionTypePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        activeSection={pickerSection}
        onSelectType={selectGroupType}
      />
    </div>
  )
}
