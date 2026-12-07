import { IconUsers } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

const difficultyLabels = {
  foundation: "Nền tảng",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
}

export function PracticeItemMetadata({ item }: { item: PracticeCatalogItem }) {
  const {
    difficulty,
    progress,
    targetBandRange,
    hasPostSubmissionResources,
    totalAttempts,
    topicTags,
  } = item
  const parts: string[] = []
  if (difficulty) parts.push(difficultyLabels[difficulty])
  if (targetBandRange) {
    parts.push(`Band ${formatBand(targetBandRange.min)}–${formatBand(targetBandRange.max)}`)
  }
  if (hasPostSubmissionResources) parts.push("Có tài liệu giải")

  const hasTotalAttempts = typeof totalAttempts === "number"
  const hasMyAttempts =
    progress.attemptsCount != null && progress.attemptsCount > 0
  const hasBest = progress.showScore !== false && progress.bestPercentage != null
  const visibleTopics = (topicTags ?? []).slice(0, 3)
  const extraTopicsCount = Math.max(0, (topicTags?.length ?? 0) - 3)

  if (
    parts.length === 0 &&
    !hasTotalAttempts &&
    !hasMyAttempts &&
    !hasBest &&
    visibleTopics.length === 0
  ) {
    return null
  }

  return (
    <div className="flex flex-col gap-1.5 text-[11.5px] text-muted-foreground tabular-nums">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {hasTotalAttempts && (
          <span className="inline-flex items-center gap-1 text-text-secondary">
            <IconUsers className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span>{totalAttempts.toLocaleString("vi-VN")} lượt làm</span>
          </span>
        )}
        {hasMyAttempts && (
          <span>Bạn đã làm {progress.attemptsCount} lần</span>
        )}
        {parts.length > 0 && <span className="truncate">{parts.join(" · ")}</span>}
        {hasBest && (
          <Badge variant="success" className="px-1.5 py-0 text-[10.5px]">
            Cao nhất {progress.bestPercentage}%
          </Badge>
        )}
      </div>

      {visibleTopics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          {visibleTopics.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-border bg-bg-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-text-secondary"
            >
              {tag}
            </span>
          ))}
          {extraTopicsCount > 0 && (
            <Badge variant="secondary" className="px-1.5 py-0 text-[10.5px] tabular-nums">
              +{extraTopicsCount}
            </Badge>
          )}
        </div>
      )}
    </div>
  )
}
