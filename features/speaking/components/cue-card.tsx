"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import type { RichDoc } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface CueCardProps {
  title?: string
  prompt: string
  promptDoc?: RichDoc | null
  bulletPoints?: string[]
  richMedia?: Record<string, string>
  className?: string
}

export function CueCard({
  title = "Cue Card · Part 2",
  prompt,
  promptDoc,
  bulletPoints = [],
  richMedia,
  className,
}: CueCardProps) {
  const cleanBullets = bulletPoints.filter((b) => b.trim().length > 0)

  return (
    <Card className={cn("border-primary/25 bg-primary-soft/25", className)}>
      <CardHeader className="border-b border-border/70 pb-3">
        <CardTitle className="font-heading text-sm font-bold text-primary">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
          {promptDoc ? (
            <RichDocView doc={promptDoc} richMedia={richMedia} />
          ) : (
            <RichText text={prompt} />
          )}
        </div>

        {cleanBullets.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-border/80 bg-surface p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">
              You should say:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-foreground sm:text-sm">
              {cleanBullets.map((item, idx) => (
                <li key={`bullet-${idx}`}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
