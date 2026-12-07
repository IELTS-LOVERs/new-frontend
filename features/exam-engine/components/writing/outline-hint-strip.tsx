"use client"

import * as React from "react"
import { IconBulb, IconChevronDown } from "@tabler/icons-react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"

export interface OutlineHintItem {
  tag?: string
  text: string
}

export interface OutlineHintStripProps {
  title?: string
  items: OutlineHintItem[]
  defaultOpen?: boolean
}

export function OutlineHintStrip({
  title = "Gợi ý từ dàn ý",
  items,
  defaultOpen = false,
}: OutlineHintStripProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const validItems = items.filter((item) => item.text.trim().length > 0)

  if (validItems.length === 0) return null

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="rounded-md border border-border bg-primary-soft/35 px-2.5 py-1.5"
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 text-left text-[11px] font-medium text-primary hover:underline"
        >
          <span className="flex items-center gap-1.5">
            <IconBulb className="size-3.5 shrink-0" aria-hidden />
            <span>{title}</span>
          </span>
          <IconChevronDown
            className={cn(
              "size-3.5 shrink-0 transition-transform",
              open && "rotate-180"
            )}
            aria-hidden
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-1.5 space-y-1 border-t border-border/60 pt-1.5 text-xs text-foreground">
        {validItems.map((item, idx) => (
          <div key={idx} className="flex items-start gap-1.5 leading-relaxed">
            {item.tag && (
              <span className="mt-0.5 shrink-0 rounded-sm bg-surface px-1 py-0 font-mono text-[10px] font-semibold text-primary ring-1 ring-border">
                {item.tag}
              </span>
            )}
            <span className="whitespace-pre-line text-[11px] text-text-secondary">
              {item.text}
            </span>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}
