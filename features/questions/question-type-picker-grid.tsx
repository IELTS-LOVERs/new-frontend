"use client"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { IconSearch, IconStar, type TablerIcon } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { QuestionGroupType, SkillType } from "@/lib/api/types"
import type { QuestionTypeMeta } from "./question-type-meta"

export interface QuestionTypeGroup {
  label: string
  icon: TablerIcon
  items: QuestionTypeMeta[]
}

export interface QuestionTypePickerGridProps {
  search: string
  activeSkill?: SkillType
  filteredItems: QuestionTypeMeta[]
  groupedItems: QuestionTypeGroup[] | null
  onClearSearch: () => void
  onResetFilters: () => void
  onSelectType: (type: QuestionGroupType) => void
}

export function QuestionTypePickerGrid({
  search,
  activeSkill,
  filteredItems,
  groupedItems,
  onClearSearch,
  onResetFilters,
  onSelectType,
}: QuestionTypePickerGridProps) {
  return (
    <ScrollArea className="max-h-[55vh] flex-1 overflow-y-auto px-6 py-4">
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <IconSearch size={22} />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Không tìm thấy dạng câu hỏi nào
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Không có kết quả nào khớp với &ldquo;{search}&rdquo;. Thử tìm kiếm
            với từ khóa khác hoặc bỏ bộ lọc.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-4 text-xs"
          >
            Xem tất cả dạng câu hỏi
          </Button>
        </div>
      ) : groupedItems ? (
        <div className="flex flex-col gap-5">
          {groupedItems.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <group.icon size={14} className="text-muted-foreground" />
                  <span>{group.label}</span>
                </div>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {group.items.length} dạng bài
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {group.items.map((item) => (
                  <QuestionTypeCard
                    key={item.type}
                    item={item}
                    activeSkill={activeSkill}
                    onSelect={() => onSelectType(item.type)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between pb-1 text-xs text-muted-foreground">
            <span>
              Tìm thấy{" "}
              <strong className="tabular-nums text-foreground">
                {filteredItems.length}
              </strong>{" "}
              dạng câu hỏi
            </span>
            {search && (
              <button
                type="button"
                onClick={onClearSearch}
                className="cursor-pointer hover:text-foreground hover:underline"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredItems.map((item) => (
              <QuestionTypeCard
                key={item.type}
                item={item}
                activeSkill={activeSkill}
                onSelect={() => onSelectType(item.type)}
              />
            ))}
          </div>
        </div>
      )}
    </ScrollArea>
  )
}

function QuestionTypeCard({
  item,
  activeSkill,
  onSelect,
}: {
  item: QuestionTypeMeta
  activeSkill?: SkillType
  onSelect: () => void
}) {
  const isRecommended = activeSkill && item.skills.includes(activeSkill)

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group relative flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-all duration-150",
        "hover:border-primary/50 hover:bg-item-hover hover:shadow-xs",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-2 focus-visible:outline-transparent"
      )}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-foreground/5 text-foreground/80 transition-colors group-hover:bg-primary/10 group-hover:text-primary">
        <item.icon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-sm leading-tight font-semibold text-foreground transition-colors group-hover:text-primary">
            {item.label}
          </span>
          {isRecommended && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              <IconStar size={10} className="fill-primary text-primary" />
              Khuyên dùng
            </span>
          )}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      </div>
    </button>
  )
}
