"use client"

import * as React from "react"
import { IconPlus } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { IWritingCollocation } from "@/lib/api/types"

export interface CollocationListProps {
  collocations: IWritingCollocation[]
  onInsert: (phrase: string) => void
}

export function CollocationList({ collocations, onInsert }: CollocationListProps) {
  const grouped = React.useMemo(() => {
    const map = new Map<string, IWritingCollocation[]>()
    for (const col of collocations) {
      const topic = col.topic?.trim() || "Chung"
      const list = map.get(topic)
      if (list) {
        list.push(col)
      } else {
        map.set(topic, [col])
      }
    }
    return Array.from(map.entries())
  }, [collocations])

  if (collocations.length === 0) return null

  return (
    <div className="space-y-4">
      {grouped.map(([topic, items]) => (
        <div key={topic} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="categoryBlue" className="text-[11px] font-semibold">
              {topic}
            </Badge>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {items.length} cụm từ
            </span>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={item.id ?? item._id ?? `${topic}-${idx}`}
                className="flex items-start justify-between gap-2 rounded-lg border border-border bg-surface p-2.5 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold text-foreground">{item.phrase}</p>
                  {item.meaningVi && (
                    <p className="text-[11px] text-text-secondary">{item.meaningVi}</p>
                  )}
                  {item.example && (
                    <p className="text-[11px] italic text-muted-foreground">
                      {item.example}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onInsert(item.phrase)}
                  className="h-7 shrink-0 gap-1 px-2 text-[11px] font-medium"
                >
                  <IconPlus className="size-3" aria-hidden />
                  <span>Chèn</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
