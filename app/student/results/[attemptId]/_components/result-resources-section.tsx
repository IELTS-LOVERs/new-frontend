"use client"

import Link from "next/link"
import { IconCrown, IconLock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PostSubmissionResources } from "@/features/practice/components/post-submission-resources"
import type { IExamPostSubmissionResources } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

export interface ResultResourcesSectionProps {
  isScoreHidden?: boolean
  resourcesLocked?: boolean
  resources?: IExamPostSubmissionResources | null
  richMedia?: Record<string, string>
}

export function ResultResourcesSection({
  isScoreHidden = false,
  resourcesLocked,
  resources,
  richMedia,
}: ResultResourcesSectionProps) {
  if (isScoreHidden) return null

  if (ENABLE_PREMIUM_TIERS && resourcesLocked) {
    return (
      <Card className="border-[var(--pending-border)] bg-[var(--pending-bg)]">
        <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[var(--pending)]/15 text-[var(--pending)]">
              <IconLock size={16} aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5 text-xs">
              <p className="font-semibold text-foreground">
                Video chữa bài, Tài liệu &amp; Từ vựng chỉ mở ở Tài khoản Nâng cao
              </p>
              <p className="text-muted-foreground">
                Bạn đang xem kết quả ở Tài khoản Cơ bản. Nâng cấp PRO để mở khóa
                ngay toàn bộ học liệu và bài mẫu.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="pending">Nâng cao</Badge>
            <Button size="sm" asChild>
              <Link href="/student/upgrade">
                <IconCrown data-icon="inline-start" aria-hidden />
                <span>Nâng cấp PRO</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!resources) return null

  return <PostSubmissionResources resources={resources} richMedia={richMedia} />
}
