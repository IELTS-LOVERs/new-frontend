"use client"

import * as React from "react"
import { IconCheck, IconChevronDown, IconFilter, IconX } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import type { PracticeQuestionTypeOption } from "@/features/practice/hooks/use-practice-catalog"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import type { QuestionGroupType } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface QuestionTypeGroupDef {
  label: string
  items: Array<{
    value: QuestionGroupType
    label: string
    skills: Array<"reading" | "listening">
  }>
}

const QUESTION_TYPE_GROUPS: QuestionTypeGroupDef[] = [
  {
    label: "Trắc nghiệm",
    items: [
      {
        value: "multiple_choice_single",
        label: "Trắc nghiệm 1 đáp án · Multiple choice",
        skills: ["reading", "listening"],
      },
      {
        value: "multiple_choice_multiple",
        label: "Trắc nghiệm nhiều đáp án · Multiple choice (nhiều)",
        skills: ["reading", "listening"],
      },
      {
        value: "true_false_not_given",
        label: "True / False / Not Given",
        skills: ["reading"],
      },
      {
        value: "yes_no_not_given",
        label: "Yes / No / Not Given",
        skills: ["reading"],
      },
    ],
  },
  {
    label: "Matching",
    items: [
      {
        value: "matching_headings",
        label: "Nối tiêu đề · Matching Headings",
        skills: ["reading"],
      },
      {
        value: "matching_information",
        label: "Nối thông tin · Matching Information",
        skills: ["reading"],
      },
      {
        value: "matching_features",
        label: "Nối đặc điểm · Matching Features",
        skills: ["reading", "listening"],
      },
      {
        value: "matching_sentence_endings",
        label: "Nối vế câu · Sentence Endings",
        skills: ["reading"],
      },
    ],
  },
  {
    label: "Completion",
    items: [
      {
        value: "sentence_completion",
        label: "Hoàn thành câu · Sentence Completion",
        skills: ["reading", "listening"],
      },
      {
        value: "note_completion",
        label: "Hoàn thành ghi chú · Note Completion",
        skills: ["reading", "listening"],
      },
      {
        value: "table_completion",
        label: "Hoàn thành bảng · Table Completion",
        skills: ["reading", "listening"],
      },
      {
        value: "summary_completion",
        label: "Hoàn thành tóm tắt · Summary Completion",
        skills: ["reading", "listening"],
      },
      {
        value: "summary_completion_options",
        label: "Tóm tắt có từ cho sẵn · Summary Word List",
        skills: ["reading"],
      },
      {
        value: "form_completion",
        label: "Điền biểu mẫu · Form Completion",
        skills: ["listening"],
      },
      {
        value: "flow_chart_completion",
        label: "Hoàn thành sơ đồ · Flow-chart Completion",
        skills: ["reading", "listening"],
      },
    ],
  },
  {
    label: "Labelling",
    items: [
      {
        value: "map_labelling",
        label: "Gán nhãn bản đồ · Map Labelling",
        skills: ["listening"],
      },
      {
        value: "diagram_labelling",
        label: "Gán nhãn biểu đồ · Diagram Labelling",
        skills: ["reading", "listening"],
      },
    ],
  },
  {
    label: "Short answer",
    items: [
      {
        value: "short_answer",
        label: "Trả lời ngắn · Short-answer Questions",
        skills: ["reading", "listening"],
      },
    ],
  },
]

export interface QuestionTypeMultiSelectProps {
  skill: PracticeSkill
  selectedTypes: string[]
  onChange: (types: string[]) => void
  options?: PracticeQuestionTypeOption[]
  disabled?: boolean
  className?: string
}

export function QuestionTypeMultiSelect({
  skill,
  selectedTypes,
  onChange,
  options,
  disabled = false,
  className,
}: QuestionTypeMultiSelectProps) {
  const [open, setOpen] = React.useState(false)

  const selectedSet = React.useMemo(
    () => new Set(selectedTypes),
    [selectedTypes]
  )

  const visibleGroups = React.useMemo(() => {
    const targetSkill: "reading" | "listening" =
      skill === "listening" ? "listening" : "reading"

    const groups = QUESTION_TYPE_GROUPS.map((group) => ({
      label: group.label,
      items: group.items.filter((item) => item.skills.includes(targetSkill)),
    })).filter((group) => group.items.length > 0)

    if (options && options.length > 0) {
      const knownValues = new Set(
        groups.flatMap((g) => g.items.map((item) => item.value as string))
      )
      const extras = options.filter((opt) => !knownValues.has(opt.value))
      if (extras.length > 0) {
        groups.push({
          label: "Khác",
          items: extras.map((opt) => ({
            value: opt.value as QuestionGroupType,
            label: opt.label,
            skills: [targetSkill],
          })),
        })
      }
    }

    return groups
  }, [skill, options])

  const handleToggle = (value: string) => {
    if (selectedSet.has(value)) {
      onChange(selectedTypes.filter((item) => item !== value))
    } else {
      onChange([...selectedTypes, value])
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-expanded={open}
          aria-label="Dạng câu hỏi"
          className={cn(
            "h-8 justify-between gap-1.5 rounded-md bg-surface px-2.5 text-xs font-normal",
            selectedTypes.length > 0 && "border-primary/40 bg-primary-soft/50 text-primary",
            className
          )}
        >
          <span className="flex items-center gap-1.5 truncate">
            <IconFilter className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span>Dạng câu hỏi</span>
          </span>
          {selectedTypes.length > 0 ? (
            <Badge
              variant="default"
              data-testid="question-type-selected-count"
              className="px-1.5 py-0 text-[10.5px] tabular-nums"
            >
              {selectedTypes.length}
            </Badge>
          ) : (
            <IconChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <Command>
          <CommandInput placeholder="Tìm dạng câu hỏi..." />
          <CommandList>
            <CommandEmpty>Không tìm thấy dạng câu hỏi phù hợp.</CommandEmpty>
            {visibleGroups.map((group, idx) => (
              <React.Fragment key={group.label}>
                {idx > 0 && <CommandSeparator />}
                <CommandGroup heading={group.label}>
                  {group.items.map((item) => {
                    const checked = selectedSet.has(item.value)
                    return (
                      <CommandItem
                        key={item.value}
                        value={`${item.label} ${item.value}`}
                        onSelect={() => handleToggle(item.value)}
                        className="gap-2 text-xs"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border-strong bg-surface"
                          )}
                        >
                          {checked && <IconCheck className="size-3" stroke={2.5} />}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              </React.Fragment>
            ))}
          </CommandList>
          {selectedTypes.length > 0 && (
            <div className="flex items-center justify-between border-t border-border px-2.5 py-1.5">
              <span className="text-[11px] text-muted-foreground tabular-nums">
                Đã chọn {selectedTypes.length} dạng
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange([])}
                className="h-6 px-2 text-[11px] text-primary"
              >
                <IconX className="size-3" aria-hidden />
                Xóa chọn
              </Button>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  )
}
