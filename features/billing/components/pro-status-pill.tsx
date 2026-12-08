"use client"

import Link from "next/link"
import { IconCrown, IconSparkles } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { formatDateShort } from "@/lib/format"
import { getProAccessSummary, isPremiumTiersEnabled } from "@/lib/pro-access"
import type { User } from "@/lib/api/types/common"
import { cn } from "@/lib/utils"

export interface ProStatusPillProps {
  user: User | null | undefined
  showCredits?: boolean
  href?: string
  className?: string
}

export function ProStatusPill({
  user,
  showCredits = false,
  href,
  className,
}: ProStatusPillProps) {
  if (!isPremiumTiersEnabled()) {
    return null
  }

  const summary = getProAccessSummary(user)
  const credits = user?.gradingCredits ?? 0

  const pillContent = (
    <div className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {summary.hasPro ? (
        <Badge
          variant="pending"
          className="gap-1 border-[var(--brand-brass-gold)] bg-[var(--brand-brass-light)] font-semibold text-[var(--brand-brass)]"
        >
          <IconCrown size={13} aria-hidden />
          <span>{summary.label}</span>
          {summary.expiresAt && (
            <span className="font-mono text-[10px] font-medium opacity-85 tabular-nums">
              · đến {formatDateShort(summary.expiresAt)}
            </span>
          )}
        </Badge>
      ) : (
        <Badge variant="neutral" className="gap-1 font-medium">
          <span>FREE</span>
          {href && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-primary">
              · Nâng cấp PRO
            </span>
          )}
        </Badge>
      )}

      {showCredits && credits > 0 && (
        <Badge variant="info" className="gap-1 font-mono tabular-nums">
          <IconSparkles size={12} aria-hidden />
          <span>{credits} lượt chấm GV</span>
        </Badge>
      )}
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="inline-flex transition-opacity hover:opacity-90">
        {pillContent}
      </Link>
    )
  }

  return pillContent
}
