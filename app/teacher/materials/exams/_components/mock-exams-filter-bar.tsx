"use client"

import * as React from "react"
import { IconSearch } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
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
import { STATUS_TABS } from "@/features/exams/lib/exam-list-helpers"
import type { SkillType } from "@/lib/api/types"

export interface MockExamsFilterBarProps {
  status: "all" | "draft" | "published" | "closed"
  kind: "mock" | "practice" | "all"
  skill: "all" | SkillType
  searchInput: string
  hasActiveFilters: boolean
  onStatusChange: (status: string) => void
  onKindChange: (kind: string) => void
  onSkillChange: (skill: string) => void
  onSearchInputChange: (val: string) => void
  onSearchSubmit: (e: React.FormEvent) => void
  onClearFilters: () => void
}

export function MockExamsFilterBar({
  status,
  kind,
  skill,
  searchInput,
  hasActiveFilters,
  onStatusChange,
  onKindChange,
  onSkillChange,
  onSearchInputChange,
  onSearchSubmit,
  onClearFilters,
}: MockExamsFilterBarProps) {
  return (
    <div className="flex flex-col gap-3">
      <Tabs value={status} onValueChange={onStatusChange}>
        <TabsList>
          {STATUS_TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="text-xs">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={onSearchSubmit} className="relative min-w-0 flex-1 sm:max-w-sm">
          <IconSearch
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Tìm theo tên đề hoặc bộ đề..."
            aria-label="Tìm kiếm đề thi"
            maxLength={200}
            className="h-8 pl-9 text-xs"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={kind} onValueChange={onKindChange}>
            <SelectTrigger size="sm" className="w-44 text-xs" aria-label="Loại học liệu">
              <SelectValue placeholder="Loại học liệu" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="mock" className="text-xs">
                  Đề thi (Mock)
                </SelectItem>
                <SelectItem value="practice" className="text-xs">
                  Bài luyện tập
                </SelectItem>
                <SelectItem value="all" className="text-xs">
                  Tất cả loại
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={skill} onValueChange={onSkillChange}>
            <SelectTrigger size="sm" className="w-40 text-xs" aria-label="Kỹ năng">
              <SelectValue placeholder="Tất cả kỹ năng" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all" className="text-xs">
                  Tất cả kỹ năng
                </SelectItem>
                <SelectItem value="listening" className="text-xs">
                  Listening
                </SelectItem>
                <SelectItem value="reading" className="text-xs">
                  Reading
                </SelectItem>
                <SelectItem value="writing" className="text-xs">
                  Writing
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={onClearFilters}>
              Xoá bộ lọc
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
