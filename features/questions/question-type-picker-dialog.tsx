"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  IconBallpen,
  IconBook,
  IconChecklist,
  IconCircleCheck,
  IconHeadphones,
  IconInfoCircle,
  IconLayoutGrid,
  IconMicrophone,
  IconSearch,
  IconStar,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import {
  QUESTION_GROUP_CATEGORIES,
  QUESTION_GROUP_TYPE_LABEL,
  SKILL_LABEL,
  removeAccents,
} from "@/lib/format"
import type { CandidateSection, QuestionGroupType } from "@/lib/api/types"
import {
  CATEGORY_ICON,
  QUESTION_TYPE_DETAILS,
  type QuestionTypeMeta,
} from "./question-type-meta"
import {
  QuestionTypePickerGrid,
  type QuestionTypeGroup,
} from "./question-type-picker-grid"

export interface QuestionTypePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeSection?: CandidateSection
  onSelectType: (type: QuestionGroupType) => void
}

export function QuestionTypePickerDialog(props: QuestionTypePickerDialogProps) {
  return (
    <QuestionTypePickerBody key={props.open ? "open" : "closed"} {...props} />
  )
}

function QuestionTypePickerBody({
  open,
  onOpenChange,
  activeSection,
  onSelectType,
}: QuestionTypePickerDialogProps) {
  const [search, setSearch] = React.useState("")
  const [selectedFilter, setSelectedFilter] = React.useState<string>(() =>
    activeSection?.skill ? "recommended" : "all"
  )
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const activeSkill = activeSection?.skill

  React.useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      searchInputRef.current?.focus()
    }, 50)
    return () => clearTimeout(timer)
  }, [open])

  const allItems: QuestionTypeMeta[] = React.useMemo(() => {
    const list: QuestionTypeMeta[] = []
    QUESTION_GROUP_CATEGORIES.forEach((cat) => {
      cat.types.forEach((type) => {
        const details = QUESTION_TYPE_DETAILS[type]
        list.push({
          type,
          label: QUESTION_GROUP_TYPE_LABEL[type],
          category: cat.label,
          categoryIcon: CATEGORY_ICON[cat.label] ?? IconChecklist,
          description: details?.description ?? "",
          skills: details?.skills ?? [],
          icon: details?.icon ?? IconCircleCheck,
          keywords: details?.keywords ?? [],
        })
      })
    })
    return list
  }, [])

  const filteredItems = React.useMemo(() => {
    const q = removeAccents(search.trim())

    return allItems.filter((item) => {
      if (q) {
        const matchLabel = removeAccents(item.label).includes(q)
        const matchDesc = removeAccents(item.description).includes(q)
        const matchCat = removeAccents(item.category).includes(q)
        const matchType = item.type.includes(q.replace(/\s+/g, "_"))
        const matchKw = item.keywords.some((kw) => removeAccents(kw).includes(q))
        if (!matchLabel && !matchDesc && !matchCat && !matchType && !matchKw) {
          return false
        }
      }

      if (selectedFilter === "recommended") {
        if (activeSkill) {
          return item.skills.includes(activeSkill)
        }
        return true
      }
      if (selectedFilter !== "all") {
        return item.category === selectedFilter
      }
      return true
    })
  }, [allItems, search, selectedFilter, activeSkill])

  const groupedItems = React.useMemo(() => {
    if (search.trim()) return null

    const groups: QuestionTypeGroup[] = []

    QUESTION_GROUP_CATEGORIES.forEach((cat) => {
      const itemsInCat = filteredItems.filter((item) => item.category === cat.label)
      if (itemsInCat.length > 0) {
        groups.push({
          label: cat.label,
          icon: CATEGORY_ICON[cat.label] ?? IconChecklist,
          items: itemsInCat,
        })
      }
    })

    return groups
  }, [filteredItems, search])

  const filterOptions = React.useMemo(() => {
    const options: Array<{
      id: string
      label: string
      count?: number
      icon?: TablerIcon
    }> = []

    if (activeSkill) {
      const recCount = allItems.filter((i) => i.skills.includes(activeSkill)).length
      options.push({
        id: "recommended",
        label: `Phù hợp ${SKILL_LABEL[activeSkill]}`,
        count: recCount,
        icon: IconStar,
      })
    }

    options.push({
      id: "all",
      label: "Tất cả",
      count: allItems.length,
      icon: IconLayoutGrid,
    })

    QUESTION_GROUP_CATEGORIES.forEach((cat) => {
      const catCount = allItems.filter((i) => i.category === cat.label).length
      options.push({
        id: cat.label,
        label: cat.label,
        count: catCount,
        icon: CATEGORY_ICON[cat.label] ?? IconChecklist,
      })
    })

    return options
  }, [activeSkill, allItems])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden bg-surface p-0 sm:max-w-3xl">
        <div className="flex flex-col gap-3 border-b border-border px-6 pt-5 pb-4">
          <DialogHeader className="pr-10">
            <div className="flex items-center gap-2">
              <DialogTitle className="font-heading text-lg font-bold text-foreground">
                Chọn dạng câu hỏi
              </DialogTitle>
              {activeSection && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {activeSkill === "reading" && <IconBook size={12} />}
                  {activeSkill === "listening" && <IconHeadphones size={12} />}
                  {activeSkill === "writing" && <IconBallpen size={12} />}
                  {activeSkill === "speaking" && <IconMicrophone size={12} />}
                  <span>{activeSection.title}</span>
                </span>
              )}
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Mỗi nhóm câu hỏi sẽ có chung hướng dẫn, giới hạn từ và dạng bài.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm dạng bài (vd: Trắc nghiệm, True/False, Điền từ, Tóm tắt...)"
              className="h-9 w-full rounded-md border border-input bg-surface pr-9 pl-9 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-2 focus-visible:outline-transparent"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("")
                  searchInputRef.current?.focus()
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Xóa tìm kiếm"
              >
                <IconX size={14} />
              </button>
            )}
          </div>

          <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto py-0.5">
            {filterOptions.map((opt) => {
              const isActive = selectedFilter === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedFilter(opt.id)}
                  aria-pressed={isActive}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-foreground/5 text-foreground/70 hover:bg-foreground/10 hover:text-foreground"
                  )}
                >
                  {opt.icon && (
                    <opt.icon
                      size={12}
                      className={cn(
                        opt.id === "recommended" && !isActive && "text-amber-500",
                        isActive ? "text-primary-foreground" : "text-muted-foreground"
                      )}
                    />
                  )}
                  <span>{opt.label}</span>
                  {typeof opt.count === "number" && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                        isActive ? "bg-primary-foreground/20 text-primary-foreground" : "text-muted-foreground"
                      )}
                    >
                      {opt.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <QuestionTypePickerGrid
          search={search}
          activeSkill={activeSkill}
          filteredItems={filteredItems}
          groupedItems={groupedItems}
          onClearSearch={() => setSearch("")}
          onResetFilters={() => {
            setSearch("")
            setSelectedFilter("all")
          }}
          onSelectType={onSelectType}
        />

        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-6 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <IconInfoCircle size={15} className="shrink-0 text-primary" />
            <span>Mỗi nhóm câu hỏi sẽ có ô nhập riêng cho phần bài làm và bảng cấu hình đáp án.</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 cursor-pointer px-3 text-xs text-muted-foreground hover:text-foreground"
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
