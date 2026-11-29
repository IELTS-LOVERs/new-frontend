"use client"

import { IconBook, IconCrown, IconMicrophone } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export interface PracticeSpeakingPanelProps {
  isPremiumUser: boolean
  onOpenUpgrade: () => void
  onBackToReading: () => void
}

export function PracticeSpeakingPanel({
  isPremiumUser,
  onOpenUpgrade,
  onBackToReading,
}: PracticeSpeakingPanelProps) {
  return (
    <Card className="border-border bg-surface">
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-lg bg-[var(--pending-bg)] text-[var(--pending)]">
          <IconMicrophone size={24} aria-hidden />
        </div>
        <div className="flex max-w-lg flex-col gap-1.5">
          <div className="flex items-center justify-center gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Luyện Speaking IELTS
            </h2>
            <Badge variant="pending">
              <IconCrown aria-hidden />
              Tài khoản Nâng cao
            </Badge>
          </div>
          {isPremiumUser ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Tính năng luyện nói Speaking Part 1–2–3 đang được hoàn thiện cho{" "}
              <strong className="text-foreground">Tài khoản Nâng cao</strong>. Trong lúc chờ,
              bạn có thể luyện đầy đủ Reading, Listening và Writing.
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Phòng luyện Speaking Part 1–2–3 cùng nhận xét chi tiết và bộ đề dự đoán
              dành riêng cho{" "}
              <strong className="text-foreground">Tài khoản Nâng cao</strong>.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!isPremiumUser && (
            <Button type="button" size="sm" onClick={onOpenUpgrade}>
              <IconCrown data-icon="inline-start" aria-hidden />
              Nâng cấp tài khoản
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToReading}
          >
            <IconBook data-icon="inline-start" aria-hidden />
            Quay lại luyện Reading / Listening
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
