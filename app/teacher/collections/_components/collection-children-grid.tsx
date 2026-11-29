"use client"

import { IconChevronRight } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { CollectionTreeNode } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

export interface CollectionChildrenGridProps {
  childrenNodes: CollectionTreeNode["children"]
  onSelectCollection: (id: string) => void
}

export function CollectionChildrenGrid({
  childrenNodes,
  onSelectCollection,
}: CollectionChildrenGridProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {childrenNodes.map((child) => (
        <Card
          key={child._id}
          padding="compact"
          onClick={() => onSelectCollection(child._id)}
          className="group flex cursor-pointer flex-col justify-between transition-colors hover:border-primary/50"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold transition-colors group-hover:text-primary">
              <span className="flex items-center gap-1.5 truncate">
                <span className="truncate">{child.name}</span>
                {ENABLE_PREMIUM_TIERS && child.isPremium && (
                  <Badge
                    variant="categoryBlue"
                    className="px-1.5 py-0 text-[10px] font-semibold"
                  >
                    Nâng cao
                  </Badge>
                )}
              </span>
              <IconChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>
            {child.description && (
              <p className="line-clamp-1 text-xs text-muted-foreground">
                {child.description}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground">
            <span className="font-medium tabular-nums text-foreground">
              {child.examCount} bài thi
            </span>
            <div className="flex gap-1 font-sans text-[11px] tabular-nums">
              {child.readingCount > 0 && <span>{child.readingCount}R</span>}
              {child.listeningCount > 0 && <span>{child.listeningCount}L</span>}
              {child.writingCount > 0 && <span>{child.writingCount}W</span>}
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
