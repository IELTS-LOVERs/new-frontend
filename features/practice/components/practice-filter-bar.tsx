"use client"

import * as React from "react"
import {
  IconAdjustmentsHorizontal,
  IconHistory,
  IconRotate,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { BookOpen, Headphones, NotebookPen } from "kubai-icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type {
  PracticeCatalogSortMode,
  PracticeCollectionOption,
  PracticeQuestionTypeOption,
  PracticeStatusFilter,
} from "@/features/practice/hooks/use-practice-catalog"
import {
  PRACTICE_PART_OPTIONS,
  PRACTICE_STATUS_OPTIONS,
  type PracticeSkill,
} from "@/features/practice/lib/practice-skill"
import { cn } from "@/lib/utils"

export interface PracticeFilterBarProps {
  activeSkill: PracticeSkill
  speakingTabActive: boolean
  onSelectSkill: (skill: PracticeSkill) => void
  onSelectSpeaking: () => void
  subPart: number
  onSelectSubPart: (part: number) => void
  questionType: string
  questionTypeOptions: PracticeQuestionTypeOption[]
  onSelectQuestionType: (type: string) => void
  collectionName: string
  collectionOptions: PracticeCollectionOption[]
  onSelectCollectionName: (collection: string) => void
  statusFilter: PracticeStatusFilter
  onSelectStatusFilter: (status: PracticeStatusFilter) => void
  searchInput: string
  onSearchInputChange: (value: string) => void
  onSearchSubmit: (e?: React.FormEvent) => void
  onClearSearch: () => void
  sortMode: PracticeCatalogSortMode
  effectiveSortMode: PracticeCatalogSortMode
  onSortModeChange: (mode: PracticeCatalogSortMode) => void
  displayCount: number
  activeFilterCount: number
  onResetFilters: () => void
  onOpenHistory: () => void
}

export function PracticeFilterBar({
  activeSkill,
  speakingTabActive,
  onSelectSkill,
  onSelectSpeaking,
  subPart,
  onSelectSubPart,
  questionType,
  questionTypeOptions,
  onSelectQuestionType,
  collectionName,
  collectionOptions,
  onSelectCollectionName,
  statusFilter,
  onSelectStatusFilter,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  effectiveSortMode,
  onSortModeChange,
  displayCount,
  activeFilterCount,
  onResetFilters,
  onOpenHistory,
}: PracticeFilterBarProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false)
  const partOptions = PRACTICE_PART_OPTIONS[activeSkill]
  const currentTabValue = speakingTabActive ? "speaking" : activeSkill

  const handleSkillChange = (value: string) => {
    if (!value) return
    if (value === "speaking") {
      onSelectSpeaking()
      return
    }
    if (value === "reading" || value === "listening" || value === "writing") {
      onSelectSkill(value)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Row 1: Skill Tabs + Search + History */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={currentTabValue}
            onValueChange={handleSkillChange}
            aria-label="Chọn kỹ năng luyện tập"
            className="shrink-0 bg-surface"
          >
            <ToggleGroupItem
              value="reading"
              className="gap-1.5 px-2.5 text-xs sm:px-3 sm:text-sm"
            >
              <BookOpen variant="color" color="#0F766E" className="size-4 shrink-0" aria-hidden />
              <span>Reading</span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="listening"
              className="gap-1.5 px-2.5 text-xs sm:px-3 sm:text-sm"
            >
              <Headphones variant="color" color="#1749B8" className="size-4 shrink-0" aria-hidden />
              <span>Listening</span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="writing"
              className="gap-1.5 px-2.5 text-xs sm:px-3 sm:text-sm"
            >
              <NotebookPen variant="color" color="#B83B14" className="size-4 shrink-0" aria-hidden />
              <span>Writing</span>
            </ToggleGroupItem>
          </ToggleGroup>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenHistory}
            className="shrink-0 px-2.5 lg:hidden"
          >
            <IconHistory data-icon="inline-start" aria-hidden />
            <span>Lịch sử</span>
          </Button>
        </div>

        {!speakingTabActive && (
          <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
            <form
              onSubmit={onSearchSubmit}
              className="flex min-w-0 flex-1 items-center gap-2 lg:flex-initial"
            >
              <InputGroup className="h-9 min-w-0 flex-1 rounded-md bg-surface lg:w-64">
                <InputGroupAddon align="inline-start">
                  <IconSearch aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                  type="text"
                  value={searchInput}
                  onChange={(e) => onSearchInputChange(e.target.value)}
                  placeholder="Tìm đề luyện tập..."
                  aria-label="Tìm đề luyện tập"
                  maxLength={200}
                  className="text-xs"
                />
                {searchInput && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-xs"
                      onClick={onClearSearch}
                      aria-label="Xóa từ khóa"
                    >
                      <IconX aria-hidden />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>

              {/* Mobile / Tablet Filter Sheet Trigger (Desktop uses left sidebar) */}
              <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 shrink-0 rounded-md lg:hidden"
                  >
                    <IconAdjustmentsHorizontal data-icon="inline-start" aria-hidden />
                    <span>Bộ lọc</span>
                    {activeFilterCount > 0 && (
                      <Badge
                        variant="default"
                        className="px-1.5 py-0 text-[11px] tabular-nums"
                      >
                        {activeFilterCount}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:max-w-sm">
                  <SheetHeader className="border-b border-border pb-4">
                    <SheetTitle>Bộ lọc kho tự luyện</SheetTitle>
                    <SheetDescription>
                      Lọc bài luyện tập theo phần thi, dạng câu hỏi, bộ đề và trạng thái.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="flex-1 overflow-y-auto px-5 py-4">
                    <FieldGroup>
                      <Field>
                        <FieldLabel>
                          {activeSkill === "reading"
                            ? "Passage"
                            : activeSkill === "listening"
                              ? "Part"
                              : "Task"}
                        </FieldLabel>
                        <Select
                          value={String(subPart)}
                          onValueChange={(val) => onSelectSubPart(Number(val))}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {partOptions.map((opt) => (
                                <SelectItem key={opt.value} value={String(opt.value)}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel>
                          {activeSkill === "writing" ? "Dạng bài Writing" : "Dạng câu hỏi"}
                        </FieldLabel>
                        <Select
                          value={questionType || "all"}
                          onValueChange={(val) =>
                            onSelectQuestionType(val === "all" ? "" : val)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">
                                {activeSkill === "writing"
                                  ? "Tất cả dạng bài Writing"
                                  : "Tất cả dạng câu hỏi"}
                              </SelectItem>
                              {questionTypeOptions.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel>Bộ đề</FieldLabel>
                        <Select
                          value={collectionName || "all"}
                          onValueChange={(val) =>
                            onSelectCollectionName(val === "all" ? "" : val)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">Tất cả bộ đề</SelectItem>
                              {collectionOptions.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel>Trạng thái</FieldLabel>
                        <Select
                          value={statusFilter}
                          onValueChange={(val) =>
                            onSelectStatusFilter(val as PracticeStatusFilter)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">Tất cả trạng thái</SelectItem>
                              <SelectItem value="not_started">Chưa làm</SelectItem>
                              <SelectItem value="in_progress">Đang làm</SelectItem>
                              <SelectItem value="completed">Đã làm</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel>Sắp xếp</FieldLabel>
                        <Select
                          value={effectiveSortMode}
                          onValueChange={(val) =>
                            onSortModeChange(val as PracticeCatalogSortMode)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {activeSkill !== "writing" && (
                                <SelectItem value="group">Theo nhóm bộ đề</SelectItem>
                              )}
                              <SelectItem value="curriculum">Theo thứ tự bộ đề</SelectItem>
                              <SelectItem value="title_asc">Theo tên (A → Z)</SelectItem>
                              <SelectItem value="title_desc">Theo tên (Z → A)</SelectItem>
                              <SelectItem value="date_desc">Mới đăng gần đây</SelectItem>
                              <SelectItem value="date_asc">Ngày đăng: Cũ nhất</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </FieldGroup>
                  </div>

                  <SheetFooter className="border-t border-border sm:flex-row sm:justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        onResetFilters()
                        setMobileSheetOpen(false)
                      }}
                    >
                      <IconRotate data-icon="inline-start" aria-hidden />
                      Đặt lại bộ lọc
                    </Button>
                    <Button type="button" onClick={() => setMobileSheetOpen(false)}>
                      Áp dụng
                    </Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </form>

            <Button
              type="button"
              variant="outline"
              onClick={onOpenHistory}
              className="hidden h-9 shrink-0 rounded-md lg:inline-flex"
            >
              <IconHistory data-icon="inline-start" aria-hidden />
              <span>Lịch sử luyện tập</span>
            </Button>
          </div>
        )}
      </div>

      {/* Row 2: Status Quick-Tabs + Result Count + Sort */}
      {!speakingTabActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 text-xs">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Trạng thái làm bài">
            {PRACTICE_STATUS_OPTIONS.map((opt) => {
              const active = statusFilter === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectStatusFilter(opt.value)}
                  className={cn(
                    "relative rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-item-hover hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              )
            })}

            {activeFilterCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="ml-1 h-7 px-2 text-xs text-primary"
              >
                <IconRotate data-icon="inline-start" aria-hidden />
                Đặt lại bộ lọc ({activeFilterCount})
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-muted-foreground tabular-nums">
              Hiển thị <strong className="text-foreground">{displayCount}</strong> bài
            </span>

            <div className="hidden items-center gap-1.5 lg:flex">
              <Select
                value={questionType || "all"}
                onValueChange={(val) =>
                  onSelectQuestionType(val === "all" ? "" : val)
                }
              >
                <SelectTrigger size="sm" className="w-48 bg-surface text-xs">
                  <SelectValue
                    placeholder={
                      activeSkill === "writing" ? "Dạng bài Writing" : "Dạng câu hỏi"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all" className="text-xs">
                      {activeSkill === "writing"
                        ? "Tất cả dạng bài Writing"
                        : "Tất cả dạng câu hỏi"}
                    </SelectItem>
                    {questionTypeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <span className="text-muted-foreground">Sắp xếp:</span>
              <Select
                value={effectiveSortMode}
                onValueChange={(value) =>
                  onSortModeChange(value as PracticeCatalogSortMode)
                }
              >
                <SelectTrigger size="sm" className="w-44 bg-surface text-xs">
                  <SelectValue placeholder="Sắp xếp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="group" className="text-xs">
                      Theo nhóm bộ đề
                    </SelectItem>
                    <SelectItem value="curriculum" className="text-xs">
                      Theo thứ tự bộ đề
                    </SelectItem>
                    <SelectItem value="title_asc" className="text-xs">
                      Theo tên (A → Z)
                    </SelectItem>
                    <SelectItem value="title_desc" className="text-xs">
                      Theo tên (Z → A)
                    </SelectItem>
                    <SelectItem value="date_desc" className="text-xs">
                      Mới đăng gần đây
                    </SelectItem>
                    <SelectItem value="date_asc" className="text-xs">
                      Ngày đăng: Cũ nhất
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
