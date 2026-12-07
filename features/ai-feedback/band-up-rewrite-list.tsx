"use client"

import { IconArrowRight, IconSparkles } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { AiWritingBandUpRewrite } from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface BandUpRewriteListProps {
  rewrites: AiWritingBandUpRewrite[]
  className?: string
}

export function BandUpRewriteList({
  rewrites,
  className,
}: BandUpRewriteListProps) {
  if (rewrites.length === 0) {
    return null
  }

  return (
    <div
      data-testid="band-up-rewrite-list"
      className={cn("flex flex-col gap-2.5", className)}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <IconSparkles className="size-4 text-primary" aria-hidden />
        <span>Gợi ý viết lại nâng Band ({rewrites.length})</span>
      </div>

      <div className="flex flex-col gap-2.5">
        {rewrites.map((item, idx) => (
          <div
            key={`rewrite-${idx}`}
            className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                Câu #{idx + 1}
              </span>
              <Badge variant="categoryBlue" className="tabular-nums">
                Mục tiêu Band {formatBand(item.targetBand)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="rounded-md border border-border bg-bg-subtle/60 p-2.5">
                <div className="mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Câu gốc
                </div>
                <p className="font-serif text-[13px] leading-relaxed text-text-secondary">
                  {item.quote}
                </p>
              </div>
              <div className="rounded-md border border-[var(--success-border)]/70 bg-[var(--success-bg)]/35 p-2.5">
                <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[var(--success)] uppercase">
                  <IconArrowRight className="size-3" aria-hidden />
                  Câu nâng Band
                </div>
                <p className="font-serif text-[13px] leading-relaxed font-medium text-foreground">
                  {item.rewrite}
                </p>
              </div>
            </div>

            <p className="leading-relaxed text-muted-foreground">
              {item.rationaleVi}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
