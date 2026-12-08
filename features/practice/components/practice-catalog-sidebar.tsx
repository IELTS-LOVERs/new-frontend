"use client"

import * as React from "react"
import {
  IconBook,
  IconHeadphones,
  IconLayersLinked,
  IconMicrophone,
  IconPencil,
} from "@tabler/icons-react"
import type { PracticeCollectionOption } from "@/features/practice/hooks/use-practice-catalog"
import {
  PRACTICE_PART_OPTIONS,
  type PracticeSkill,
} from "@/features/practice/lib/practice-skill"
import type { CollectionTreeNode } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface PracticeCatalogSidebarProps {
  activeSkill: PracticeSkill
  speakingTabActive?: boolean
  onSelectSkill: (skill: PracticeSkill) => void
  onSelectSpeaking?: () => void
  subPart: number
  onSelectSubPart: (part: number) => void
  collectionName: string
  collectionOptions: PracticeCollectionOption[]
  collectionTree: CollectionTreeNode[]
  onSelectCollectionName: (collection: string) => void
}

const SKILL_ITEMS: Array<{
  value: PracticeSkill
  label: string
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  colorClass: string
}> = [
  { value: "reading", label: "Reading", icon: IconBook, colorClass: "text-[var(--chart-reading)]" },
  { value: "listening", label: "Listening", icon: IconHeadphones, colorClass: "text-[var(--chart-listening)]" },
  { value: "writing", label: "Writing", icon: IconPencil, colorClass: "text-[var(--chart-writing)]" },
  { value: "speaking", label: "Speaking", icon: IconMicrophone, colorClass: "text-[var(--chart-speaking)]" },
]

function getNodeSkillCount(
  node: Pick<
    CollectionTreeNode,
    "examCount" | "readingCount" | "listeningCount" | "writingCount" | "speakingCount"
  >,
  skill: PracticeSkill
): number {
  if (skill === "reading") return node.readingCount ?? node.examCount ?? 0
  if (skill === "listening") return node.listeningCount ?? node.examCount ?? 0
  if (skill === "speaking") return node.speakingCount ?? node.examCount ?? 0
  return node.writingCount ?? node.examCount ?? 0
}

export function PracticeCatalogSidebar({
  activeSkill,
  speakingTabActive,
  onSelectSkill,
  onSelectSpeaking,
  subPart,
  onSelectSubPart,
  collectionName,
  collectionOptions,
  collectionTree,
  onSelectCollectionName,
}: PracticeCatalogSidebarProps) {
  const effectiveSkill: PracticeSkill = speakingTabActive ? "speaking" : activeSkill
  const partOptions = PRACTICE_PART_OPTIONS[effectiveSkill]

  const [expandedRootId, setExpandedRootId] = React.useState<string | null>(null)

  const visibleTree = React.useMemo(() => {
    return collectionTree.filter((node) => {
      const nodeMatchesSkill =
        !node.skills ||
        node.skills.length === 0 ||
        node.skills.includes(effectiveSkill)
      const rootCount = getNodeSkillCount(node, effectiveSkill)
      const childHasItems = (node.children ?? []).some((c) => {
        const childMatches =
          !c.skills || c.skills.length === 0
            ? nodeMatchesSkill
            : c.skills.includes(effectiveSkill)
        return childMatches && (getNodeSkillCount(c, effectiveSkill) > 0 || Boolean(c.skills?.includes(effectiveSkill)))
      })
      if (!nodeMatchesSkill && !childHasItems) return false
      return (
        rootCount > 0 ||
        childHasItems ||
        (Boolean(node.skills?.includes(effectiveSkill)) && (node.children?.length ?? 0) === 0) ||
        (node.children?.length ?? 0) > 0 && nodeMatchesSkill
      )
    })
  }, [collectionTree, effectiveSkill])

  const activeCollectionLower = collectionName.trim().toLowerCase()

  return (
    <aside
      aria-label="Bộ lọc danh mục luyện tập"
      className="hidden lg:sticky lg:top-4 lg:flex lg:flex-col lg:gap-2.5"
    >
      {/* Separate compact skill cards */}
      {SKILL_ITEMS.map(({ value, label, icon: Icon, colorClass }) => {
        const isActive = effectiveSkill === value
        return (
          <div
            key={value}
            className={cn(
              "rounded-xl border transition-colors",
              isActive
                ? "border-primary/35 bg-primary-soft/55"
                : "border-border bg-surface hover:border-border-strong"
            )}
          >
            <button
              type="button"
              onClick={() => {
                if (value === "speaking" && onSelectSpeaking) {
                  onSelectSpeaking()
                } else {
                  onSelectSkill(value)
                }
              }}
              aria-pressed={isActive}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-colors",
                isActive
                  ? "font-semibold text-primary"
                  : "font-medium text-foreground"
              )}
            >
              <Icon
                className={cn("size-4 shrink-0", colorClass)}
                aria-hidden
              />
              <span className="flex-1">{label}</span>
            </button>

            {isActive && (
              <div
                role="radiogroup"
                aria-label={`Chọn phần thi ${label}`}
                className="flex flex-col gap-0.5 px-2.5 pb-2.5"
              >
                {partOptions.map((opt) => {
                  const selected = subPart === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onSelectSubPart(opt.value)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors",
                        selected
                          ? "font-medium text-primary"
                          : "text-text-secondary hover:bg-surface/70 hover:text-foreground"
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          selected
                            ? "border-primary bg-primary"
                            : "border-border-strong bg-surface"
                        )}
                      >
                        {selected && (
                          <span className="size-1.5 rounded-full bg-primary-foreground" />
                        )}
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      {/* Separate compact Collection Group card */}
      <div className="rounded-xl border border-border bg-surface p-3">
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            <IconLayersLinked
              className="size-4 shrink-0 text-primary"
              aria-hidden
            />
            Nhóm bộ đề
          </h2>
          {collectionName && (
            <button
              type="button"
              onClick={() => onSelectCollectionName("")}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Xóa
            </button>
          )}
        </div>

        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => {
              setExpandedRootId(null)
              onSelectCollectionName("")
            }}
            aria-pressed={!collectionName}
            className={cn(
              "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
              !collectionName
                ? "bg-primary-soft font-medium text-primary"
                : "text-text-secondary hover:bg-item-hover hover:text-foreground"
            )}
          >
            <span>Tất cả nhóm</span>
          </button>

          {visibleTree.length > 0 ? (
            <div className="mt-0.5 flex flex-col gap-1">
              {visibleTree.map((node) => {
                const rootSelected =
                  activeCollectionLower === node.name.toLowerCase()
                const children = node.children ?? []
                const hasSelectedChild = children.some(
                  (c) => activeCollectionLower === c.name.toLowerCase()
                )
                const isExpanded =
                  rootSelected ||
                  hasSelectedChild ||
                  expandedRootId === node._id
                const rootCount = getNodeSkillCount(node, effectiveSkill)

                return (
                  <div
                    key={node._id}
                    className={cn(
                      "rounded-lg transition-colors",
                      isExpanded && children.length > 0
                        ? "border border-primary/25 bg-primary-soft/35 p-1.5"
                        : ""
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (children.length > 0) {
                          setExpandedRootId((prev) =>
                            prev === node._id ? null : node._id
                          )
                          if (hasSelectedChild) {
                            onSelectCollectionName("")
                          }
                        } else {
                          onSelectCollectionName(rootSelected ? "" : node.name)
                        }
                      }}
                      aria-expanded={children.length > 0 ? isExpanded : undefined}
                      aria-pressed={children.length === 0 ? rootSelected : undefined}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                        rootSelected || hasSelectedChild || isExpanded
                          ? "font-semibold text-primary"
                          : "text-foreground hover:bg-item-hover"
                      )}
                    >
                      <span className="truncate">{node.name}</span>
                      {rootCount > 0 && (
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {rootCount}
                        </span>
                      )}
                    </button>

                    {isExpanded && children.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 px-1 pb-0.5">
                        {children.map((child) => {
                          const childSelected =
                            activeCollectionLower === child.name.toLowerCase()
                          const childCount = getNodeSkillCount(
                            child,
                            effectiveSkill
                          )
                          return (
                            <button
                              key={child._id}
                              type="button"
                              onClick={() =>
                                onSelectCollectionName(
                                  childSelected ? "" : child.name
                                )
                              }
                              aria-pressed={childSelected}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                                childSelected
                                  ? "border-primary/40 bg-primary-soft font-medium text-primary"
                                  : "border-border bg-surface text-text-secondary hover:border-border-strong hover:text-foreground"
                              )}
                            >
                              <span className="truncate">{child.name}</span>
                              {childCount > 0 && (
                                <span className="text-[10px] opacity-75 tabular-nums">
                                  ({childCount})
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            collectionOptions.map((opt) => {
              const selected =
                collectionName.toLowerCase() === opt.value.toLowerCase()
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onSelectCollectionName(selected ? "" : opt.value)
                  }
                  aria-pressed={selected}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                    selected
                      ? "bg-primary-soft font-medium text-primary"
                      : "text-text-secondary hover:bg-item-hover hover:text-foreground"
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </aside>
  )
}
