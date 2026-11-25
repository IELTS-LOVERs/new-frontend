"use client"

import * as React from "react"
import {
  getPracticeCoverSpec,
  resolveCustomBannerUrl,
  type PracticeCoverSpec,
} from "@/features/practice/lib/practice-cover"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface PracticeCoverArtworkProps {
  spec: PracticeCoverSpec
  className?: string
}

export function PracticeCoverArtwork({
  spec,
  className,
}: PracticeCoverArtworkProps) {
  const uid = React.useId().replace(/:/g, "")
  const gradId = `practice-grad-${uid}`
  const patternId = `practice-pat-${uid}`

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full h-full select-none overflow-hidden",
        className
      )}
    >
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={spec.palette.from} />
            <stop offset="100%" stopColor={spec.palette.to} />
          </linearGradient>

          {spec.pattern === "grid" && (
            <pattern
              id={patternId}
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke={spec.palette.accent}
                strokeOpacity="0.14"
                strokeWidth="1"
              />
            </pattern>
          )}

          {spec.pattern === "lines" && (
            <pattern
              id={patternId}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(28)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="20"
                stroke={spec.palette.accent}
                strokeOpacity="0.14"
                strokeWidth="1.2"
              />
            </pattern>
          )}
        </defs>

        <rect width="320" height="200" fill={`url(#${gradId})`} />

        {(spec.pattern === "grid" || spec.pattern === "lines") && (
          <rect width="320" height="200" fill={`url(#${patternId})`} />
        )}

        {spec.pattern === "waves" && (
          <g fill="none" stroke={spec.palette.accent} strokeOpacity="0.18">
            <path d="M-10 135 Q 70 95, 160 135 T 330 135" strokeWidth="1.6" />
            <path d="M-10 155 Q 70 115, 160 155 T 330 155" strokeWidth="1.2" />
            <path d="M-10 175 Q 70 135, 160 175 T 330 175" strokeWidth="1" />
          </g>
        )}

        {spec.pattern === "arcs" && (
          <g fill="none" stroke={spec.palette.accent} strokeOpacity="0.16">
            <circle cx="272" cy="40" r="68" strokeWidth="1.2" />
            <circle cx="272" cy="40" r="102" strokeWidth="1" />
            <circle cx="48" cy="180" r="56" strokeWidth="1" />
          </g>
        )}

        {/* Subtle geometric highlight */}
        <circle
          cx="274"
          cy="34"
          r="38"
          fill={spec.palette.accent}
          fillOpacity="0.12"
        />

        {/* Monogram watermark */}
        <text
          x="288"
          y="168"
          textAnchor="end"
          fill={spec.palette.ink}
          fillOpacity="0.14"
          fontFamily="ui-serif, Georgia, serif"
          fontSize="54"
          fontWeight="700"
          letterSpacing="-1.5"
        >
          {spec.monogram}
        </text>

        {/* Subtle skill label */}
        <text
          x="16"
          y="108"
          fill={spec.palette.accent}
          fillOpacity="0.55"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
          fontSize="10"
          fontWeight="700"
          letterSpacing="2.4"
        >
          {spec.skillLabel}
        </text>
      </svg>
    </div>
  )
}

interface PracticeCardCoverProps {
  item: PracticeCatalogItem
  skill: PracticeSkill
}

export function PracticeCardCover({ item, skill }: PracticeCardCoverProps) {
  const customBannerUrl = resolveCustomBannerUrl(item.bannerUrl)
  const [failedBannerUrl, setFailedBannerUrl] = React.useState<string | null>(null)
  const spec = React.useMemo(
    () =>
      getPracticeCoverSpec({
        examId: item.examId,
        title: item.title,
        skill,
        collectionName: item.curriculum?.collectionName,
      }),
    [item.examId, item.title, skill, item.curriculum?.collectionName]
  )

  if (customBannerUrl && failedBannerUrl !== customBannerUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={customBannerUrl}
        alt={item.title}
        onError={() => setFailedBannerUrl(customBannerUrl)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        loading="lazy"
      />
    )
  }

  return (
    <PracticeCoverArtwork
      spec={spec}
      className="transition-transform duration-300 group-hover:scale-105"
    />
  )
}
