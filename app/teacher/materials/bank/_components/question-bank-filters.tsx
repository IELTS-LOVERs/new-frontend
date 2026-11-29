"use client"

import { IconSearch } from "@tabler/icons-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { QuestionGroupType } from "@/lib/api/types"
import { QUESTION_GROUP_CATEGORIES, QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"

const SKILL_TABS = [
  { value: "all", label: "Tất cả" },
  { value: "listening", label: "Listening" },
  { value: "reading", label: "Reading" },
  { value: "writing", label: "Writing" },
]

const GROUP_TYPES: QuestionGroupType[] = QUESTION_GROUP_CATEGORIES.flatMap(
  (c) => c.types
)

export interface QuestionBankFiltersProps {
  input: string
  part: string
  effectiveType: string
  scope: string
  skill: string
  onInputChange: (val: string) => void
  onPartChange: (val: string) => void
  onTypeChange: (val: string) => void
  onScopeChange: (val: "mine" | "all") => void
  onSkillChange: (val: string) => void
}

export function QuestionBankFilters({
  input,
  part,
  effectiveType,
  scope,
  skill,
  onInputChange,
  onPartChange,
  onTypeChange,
  onScopeChange,
  onSkillChange,
}: QuestionBankFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <IconSearch
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Tìm theo hướng dẫn / nội dung câu hỏi..."
            className="h-8 pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={part} onValueChange={onPartChange}>
            <SelectTrigger size="sm" className="w-36" aria-label="Phần thi">
              <SelectValue placeholder="Phần thi" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Mọi phần thi</SelectItem>
                {[1, 2, 3, 4].map((p) => (
                  <SelectItem key={p} value={String(p)}>
                    Phần thi {p}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select value={effectiveType} onValueChange={onTypeChange}>
            <SelectTrigger size="sm" className="w-52" aria-label="Dạng câu">
              <SelectValue placeholder="Dạng câu" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Mọi dạng câu</SelectItem>
                {GROUP_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {QUESTION_GROUP_TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={scope === "all" ? "all" : "mine"}
            onValueChange={(next) => {
              if (next === "mine" || next === "all") onScopeChange(next)
            }}
            aria-label="Phạm vi câu hỏi"
          >
            <ToggleGroupItem value="mine" className="text-xs">
              Của tôi
            </ToggleGroupItem>
            <ToggleGroupItem value="all" className="text-xs">
              Tất cả
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <Tabs value={skill} onValueChange={onSkillChange}>
        <TabsList>
          {SKILL_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
