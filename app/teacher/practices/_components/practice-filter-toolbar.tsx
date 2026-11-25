"use client"

import * as React from "react"
import { IconLayoutGrid, IconSearch } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  SKILL_TABS,
  SORT_OPTIONS,
  STATUS_TABS,
} from "../practice-list-helpers"

export interface PracticeFilterToolbarProps {
  skill: string
  onSkillChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  searchInput: string
  onSearchInputChange: (value: string) => void
  onSearchSubmit: (event: React.FormEvent) => void
  group: string
  groupOptions: string[]
  onGroupChange: (value: string) => void
  sort: string
  onSortChange: (value: string) => void
  grouped: boolean
  onToggleGrouped: () => void
  hasActiveFilters: boolean
  onClearFilters: () => void
}

export function PracticeFilterToolbar({
  skill,
  onSkillChange,
  status,
  onStatusChange,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  group,
  groupOptions,
  onGroupChange,
  sort,
  onSortChange,
  grouped,
  onToggleGrouped,
  hasActiveFilters,
  onClearFilters,
}: PracticeFilterToolbarProps) {
  return (
    <>
      <div className="flex items-center gap-6 border-b border-border px-1 overflow-x-auto select-none">
        {SKILL_TABS.map((tab) => {
          const active = skill === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onSkillChange(tab.value)}
              className={cn(
                "flex items-center gap-2 pb-3 pt-1 text-sm font-semibold transition-all cursor-pointer relative",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon size={17} className={active ? "text-primary" : ""} />
              <span>{tab.label}</span>
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          )
        })}
      </div>

      <Tabs
        value={status}
        onValueChange={onStatusChange}
        className="w-full"
      >
        <TabsList className="bg-muted/60 p-1">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="border-border">
        <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <form onSubmit={onSearchSubmit} className="relative flex-1">
              <IconSearch
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={searchInput}
                onChange={(event) => onSearchInputChange(event.target.value)}
                placeholder="Tìm theo tên bài / bộ đề..."
                maxLength={200}
                className="h-9 pl-9 text-xs"
              />
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={group} onValueChange={onGroupChange}>
                <SelectTrigger size="sm" className="w-44 text-xs">
                  <SelectValue placeholder="Nhóm bộ đề" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">
                    Tất cả nhóm
                  </SelectItem>
                  {groupOptions.map((option) => (
                    <SelectItem key={option} value={option} className="text-xs">
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sort} onValueChange={onSortChange}>
                <SelectTrigger size="sm" className="w-52 text-xs">
                  <SelectValue placeholder="Sắp xếp" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="text-xs"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <button
                type="button"
                onClick={onToggleGrouped}
                aria-pressed={grouped}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  grouped
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                <IconLayoutGrid size={13} />
                Hiển thị theo nhóm bộ đề
              </button>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={onClearFilters}
                >
                  Xoá bộ lọc
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
