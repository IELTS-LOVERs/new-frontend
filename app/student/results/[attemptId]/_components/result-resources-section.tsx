"use client"

import { IconLock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { PostSubmissionResources } from "@/features/practice/components/post-submission-resources"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { IExamPostSubmissionResources } from "@/lib/api/types"

export interface ResultResourcesSectionProps {
  resourcesLocked?: boolean
  resources?: IExamPostSubmissionResources | null
}

export function ResultResourcesSection({
  resourcesLocked,
  resources,
}: ResultResourcesSectionProps) {
  if (ENABLE_PREMIUM_TIERS && resourcesLocked) {
    return (
      <Card className="border-[var(--brand-brass)]/30 bg-[var(--brand-brass-light)]">
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
          <div className="flex items-start gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-brass)]/15 text-[var(--brand-brass)]">
              <IconLock size={16} />
            </span>
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-foreground">
                Video chữa bài, Tài liệu &amp; Từ vựng chỉ mở ở chế độ Luyện đề
                gói Pro
              </p>
              <p className="text-muted-foreground">
                Bạn đang xem kết quả ở chế độ Luyện đề miễn phí. Liên hệ giáo viên
                để kích hoạt tài khoản Pro.
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="w-fit border-[var(--brand-brass)]/40 text-[var(--brand-brass)] text-[11px] font-semibold"
          >
            Pro
          </Badge>
        </CardContent>
      </Card>
    )
  }

  if (!resources) return null

  return <PostSubmissionResources resources={resources} />
}
