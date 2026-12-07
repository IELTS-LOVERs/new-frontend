import * as React from "react"
import { IconMicrophone } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { SkillType } from "@/lib/api/types"

/** Display order for skills (IELTS test order) and their short label. */
const SKILL_DISPLAY_ORDER: SkillType[] = ["listening", "reading", "writing", "speaking"]

const SKILL_LABEL: Record<SkillType, string> = {
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
}

const SKILL_BADGE_VARIANT: Record<
  SkillType,
  "categoryBlue" | "categoryTeal" | "categoryOrange" | "categoryYellow"
> = {
  listening: "categoryBlue",
  reading: "categoryTeal",
  writing: "categoryOrange",
  speaking: "categoryYellow",
}

/**
 * Normalises an arbitrary skill list into a stable, deduplicated order so the
 * same exam always renders the same chips (backend order is not guaranteed).
 */
export function orderSkills(skills: readonly string[] | null | undefined): SkillType[] {
  const present = new Set(skills ?? [])
  return SKILL_DISPLAY_ORDER.filter((skill) => present.has(skill))
}

export function SkillBadges({
  skills,
  className,
  emptyLabel = "—",
}: {
  skills: readonly string[] | null | undefined
  className?: string
  emptyLabel?: React.ReactNode
}) {
  const ordered = orderSkills(skills)

  if (ordered.length === 0) {
    return <span className="text-muted-foreground">{emptyLabel}</span>
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-1", className)}>
      {ordered.map((skill) => (
        <Badge
          key={skill}
          variant={SKILL_BADGE_VARIANT[skill]}
          className="px-2 py-0.5 text-[11px] font-medium"
        >
          {skill === "speaking" && <IconMicrophone className="size-3" aria-hidden />}
          {SKILL_LABEL[skill]}
        </Badge>
      ))}
    </div>
  )
}
