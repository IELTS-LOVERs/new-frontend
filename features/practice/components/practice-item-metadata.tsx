import { Badge } from "@/components/ui/badge"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

const difficultyLabels = {
  foundation: "Nền tảng",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
}

export function PracticeItemMetadata({ item }: { item: PracticeCatalogItem }) {
  const { difficulty, progress, targetBandRange, hasPostSubmissionResources } = item
  const parts: string[] = []
  if (difficulty) parts.push(difficultyLabels[difficulty])
  if (targetBandRange) {
    parts.push(`Band ${formatBand(targetBandRange.min)}–${formatBand(targetBandRange.max)}`)
  }
  if (hasPostSubmissionResources) parts.push("Có tài liệu giải")
  if (progress.attemptsCount != null && progress.attemptsCount > 0) {
    parts.push(`${progress.attemptsCount} lượt làm`)
  }

  const hasBest = progress.showScore !== false && progress.bestPercentage != null
  if (parts.length === 0 && !hasBest) return null

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground tabular-nums">
      {parts.length > 0 && <span className="truncate">{parts.join(" · ")}</span>}
      {hasBest && (
        <Badge variant="success" className="px-1.5 py-0 text-[10.5px]">
          Cao nhất {progress.bestPercentage}%
        </Badge>
      )}
    </div>
  )
}
