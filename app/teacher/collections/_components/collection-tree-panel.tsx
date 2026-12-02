"use client"

import {
  IconBook,
  IconDots,
  IconFolder,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { formatApiError } from "@/lib/api/error-messages"
import type { CollectionTreeNode, SkillType } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { SKILL_LABEL } from "@/lib/format"

export interface DeletingCollectionTarget {
  id: string
  name: string
  childCount?: number
  examCount?: number
}

export interface CollectionTreePanelProps {
  filteredTree: CollectionTreeNode[]
  activeColId: string | null
  treeSearch: string
  onTreeSearchChange: (value: string) => void
  loadingTree: boolean
  isTreeError: boolean
  treeError: unknown
  onRetryTree: () => void
  onSelectCollection: (id: string) => void
  onOpenCreate: (defaultParentId?: string) => void
  onOpenEdit: (
    id: string,
    name: string,
    parentId?: string | null,
    description?: string,
    isPremium?: boolean,
    skills?: SkillType[]
  ) => void
  onRequestDelete: (target: DeletingCollectionTarget) => void
}

export function CollectionTreePanel({
  filteredTree,
  activeColId,
  treeSearch,
  onTreeSearchChange,
  loadingTree,
  isTreeError,
  treeError,
  onRetryTree,
  onSelectCollection,
  onOpenCreate,
  onOpenEdit,
  onRequestDelete,
}: CollectionTreePanelProps) {
  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-semibold text-sm">Danh mục bộ đề</span>
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs gap-1"
          onClick={() => onOpenCreate()}
        >
          <IconPlus className="size-3.5" />
          Bộ đề gốc
        </Button>
      </div>

      <div className="relative">
        <IconSearch className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
        <Input
          value={treeSearch}
          onChange={(e) => onTreeSearchChange(e.target.value)}
          placeholder="Tìm bộ đề..."
          className="h-8 pl-8 text-xs"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 pr-1">
        {loadingTree ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
          </div>
        ) : isTreeError ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-center space-y-2">
            <p className="text-xs font-medium text-destructive">
              Không tải được danh mục bộ đề
            </p>
            <p className="text-[11px] text-muted-foreground">
              {formatApiError(treeError, "Vui lòng thử lại.")}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1"
              onClick={onRetryTree}
            >
              <IconRefresh className="size-3" />
              Thử lại
            </Button>
          </div>
        ) : filteredTree.length === 0 ? (
          treeSearch.trim() !== "" ? (
            <div className="flex flex-col items-center gap-2 p-4 text-center text-xs text-muted-foreground">
              <span>Không tìm thấy bộ đề khớp từ khoá.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => onTreeSearchChange("")}
              >
                Xoá tìm kiếm
              </Button>
            </div>
          ) : (
            <div className="p-4 text-center text-xs text-muted-foreground">
              Chưa có bộ đề nào.
            </div>
          )
        ) : (
          filteredTree.map((root) => {
            const isSelected = activeColId === root._id
            return (
              <div key={root._id} className="space-y-0.5">
                <div
                  className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-foreground hover:bg-muted"
                  }`}
                  onClick={() => onSelectCollection(root._id)}
                >
                  <div className="flex items-center gap-2 truncate">
                    <IconFolder className="size-3.5 shrink-0" />
                    <span className="truncate">{root.name}</span>
                    {root.skills && root.skills.length > 0 && (
                      <Badge
                        variant={isSelected ? "secondary" : "neutral"}
                        className="px-1 py-0 text-[9px] font-semibold"
                      >
                        {root.skills.map((sk) => SKILL_LABEL[sk]).join("·")}
                      </Badge>
                    )}
                    {ENABLE_PREMIUM_TIERS && root.isPremium && (
                      <Badge
                        variant={isSelected ? "secondary" : "categoryBlue"}
                        className="px-1 py-0 text-[9px] font-semibold"
                      >
                        Nâng cao
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[11px] ${
                        isSelected
                          ? "text-primary-foreground/80"
                          : "text-muted-foreground"
                      }`}
                    >
                      {root.examCount}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        asChild
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Thao tác với ${root.name}`}
                          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-opacity"
                        >
                          <IconDots className="size-3" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onOpenCreate(root._id)}>
                          <IconPlus className="mr-2 size-3.5" />
                          Thêm bộ đề con
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            onOpenEdit(
                              root._id,
                              root.name,
                              null,
                              root.description,
                              root.isPremium,
                              root.skills
                            )
                          }
                        >
                          <IconPencil className="mr-2 size-3.5" />
                          Sửa thông tin
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() =>
                            onRequestDelete({
                              id: root._id,
                              name: root.name,
                              childCount: root.children?.length,
                              examCount: root.examCount,
                            })
                          }
                          className="text-destructive focus:text-destructive"
                        >
                          <IconTrash className="mr-2 size-3.5" />
                          Xoá bộ đề
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {root.children && root.children.length > 0 && (
                  <div className="pl-4 space-y-0.5 border-l ml-3 my-0.5">
                    {root.children.map((child) => {
                      const isChildSelected = activeColId === child._id
                      return (
                        <div
                          key={child._id}
                          className={`group flex items-center justify-between rounded-md px-2 py-1 text-xs transition-colors cursor-pointer ${
                            isChildSelected
                              ? "bg-primary text-primary-foreground font-medium"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                          }`}
                          onClick={() => onSelectCollection(child._id)}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <IconBook className="size-3 shrink-0" />
                            <span className="truncate">{child.name}</span>
                            {ENABLE_PREMIUM_TIERS && child.isPremium && (
                              <Badge
                                variant={
                                  isChildSelected ? "secondary" : "categoryBlue"
                                }
                                className="px-1 py-0 text-[9px] font-semibold"
                              >
                                Nâng cao
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px]">
                              {child.examCount}
                            </span>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                asChild
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`Thao tác với ${child.name}`}
                                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-opacity"
                                >
                                  <IconDots className="size-3" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() =>
                                    onOpenEdit(
                                      child._id,
                                      child.name,
                                      root._id,
                                      child.description,
                                      child.isPremium,
                                      child.skills
                                    )
                                  }
                                >
                                  <IconPencil className="mr-2 size-3.5" />
                                  Sửa thông tin
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    onRequestDelete({
                                      id: child._id,
                                      name: child.name,
                                      examCount: child.examCount,
                                    })
                                  }
                                  className="text-destructive focus:text-destructive"
                                >
                                  <IconTrash className="mr-2 size-3.5" />
                                  Xoá bộ đề con
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
