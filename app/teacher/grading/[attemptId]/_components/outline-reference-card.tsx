"use client"

import * as React from "react"
import { IconChevronDown, IconListDetails } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { WritingOutlineDto } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface OutlineReferenceCardProps {
  outline?: WritingOutlineDto | null
  className?: string
}

const ORG_LABELS: Record<string, string> = {
  parallel: "Parallel (Song song)",
  single_point: "Single point (Một chiều)",
  counter_argument: "Counter argument (Phản biện)",
  it_depends: "It depends (Tuỳ bối cảnh)",
}

function hasOutlineContent(outline?: WritingOutlineDto | null): boolean {
  if (!outline) return false
  if (outline.task === 1 && outline.task1) {
    return Boolean(
      outline.task1.diagramAbout?.trim() ||
        outline.task1.overview?.trim() ||
        outline.task1.bodyGroups?.some((g) => g.label?.trim() || g.details?.trim())
    )
  }
  if (outline.task === 2 && outline.task2) {
    return Boolean(
      outline.task2.position?.trim() ||
        outline.task2.organisation ||
        outline.task2.paragraphs?.some(
          (p) =>
            p.point?.trim() ||
            p.explanation?.trim() ||
            p.example?.trim() ||
            p.link?.trim()
        )
    )
  }
  return false
}

export function OutlineReferenceCard({
  outline,
  className,
}: OutlineReferenceCardProps) {
  const [open, setOpen] = React.useState(false)

  if (!hasOutlineContent(outline) || !outline) {
    return null
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn(
        "rounded-lg border border-border bg-bg-subtle/60 px-3.5 py-2.5 text-xs",
        className
      )}
    >
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 text-left font-medium text-foreground">
        <span className="flex items-center gap-2">
          <IconListDetails className="size-4 text-primary" aria-hidden />
          <span>Dàn ý học viên đã lập (Task {outline.task})</span>
          {outline.task === 2 && outline.task2?.organisation && (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
              {ORG_LABELS[outline.task2.organisation] ?? outline.task2.organisation}
            </Badge>
          )}
        </span>
        <IconChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
          aria-hidden
        />
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-3 space-y-2 border-t border-border pt-2.5 text-xs">
        {outline.task === 1 && outline.task1 && (
          <>
            {outline.task1.diagramAbout && (
              <div>
                <span className="font-semibold text-foreground">Biểu đồ / Đối tượng: </span>
                <span className="text-muted-foreground">{outline.task1.diagramAbout}</span>
              </div>
            )}
            {outline.task1.overview && (
              <div>
                <span className="font-semibold text-foreground">Overview: </span>
                <span className="text-muted-foreground">{outline.task1.overview}</span>
              </div>
            )}
            {outline.task1.bodyGroups && outline.task1.bodyGroups.length > 0 && (
              <div className="space-y-1">
                <div className="font-semibold text-foreground">Nhóm thân bài:</div>
                {outline.task1.bodyGroups.map((grp, idx) => (
                  <div key={idx} className="rounded bg-surface px-2.5 py-1.5">
                    <span className="font-medium text-foreground">{grp.label}: </span>
                    <span className="text-muted-foreground">{grp.details}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {outline.task === 2 && outline.task2 && (
          <>
            {outline.task2.position && (
              <div>
                <span className="font-semibold text-foreground">Lập trường (Position): </span>
                <span className="text-muted-foreground">{outline.task2.position}</span>
              </div>
            )}
            {outline.task2.paragraphs && outline.task2.paragraphs.length > 0 && (
              <div className="space-y-1.5">
                {outline.task2.paragraphs.map((p, idx) => (
                  <div
                    key={idx}
                    className="space-y-0.5 rounded border border-border bg-surface p-2"
                  >
                    <div className="font-semibold text-foreground">
                      Body {idx + 1} (PEEL)
                    </div>
                    {p.point && (
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">P:</strong> {p.point}
                      </p>
                    )}
                    {p.explanation && (
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">E:</strong> {p.explanation}
                      </p>
                    )}
                    {p.example && (
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">E:</strong> {p.example}
                      </p>
                    )}
                    {p.link && (
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">L:</strong> {p.link}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
