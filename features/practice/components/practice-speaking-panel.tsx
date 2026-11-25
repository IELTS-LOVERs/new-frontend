"use client"

import { IconCrown, IconMicrophone } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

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
    <Card className="rounded-2xl border border-border bg-card p-8 sm:p-10 text-center space-y-4">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
        <IconMicrophone size={28} />
      </div>
      <div className="space-y-1.5 max-w-lg mx-auto">
        <div className="flex items-center justify-center gap-2">
          <h3 className="font-heading text-lg font-bold text-foreground">
            Luyện Speaking IELTS
          </h3>
          <Badge className="bg-amber-500 text-white text-[10px] font-bold gap-1">
            <IconCrown size={11} /> PRO
          </Badge>
        </div>
        {isPremiumUser ? (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Tính năng luyện nói Speaking Part 1–2–3 chấm điểm &amp; nhận xét đang
            được hoàn thiện dành riêng cho hội viên <strong>Premium</strong>. Trong
            thời gian này, bạn có thể luyện đầy đủ Reading, Listening và Writing
            PRO không giới hạn.
          </p>
        ) : (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Phòng luyện Speaking Part 1–2–3 cùng hệ thống nhận xét chi tiết và bộ
            đề dự đoán chỉ dành riêng cho tài khoản <strong>Premium</strong>.
          </p>
        )}
      </div>
      <div className="flex items-center justify-center gap-3 pt-1 flex-wrap">
        {!isPremiumUser && (
          <Button
            type="button"
            size="sm"
            onClick={onOpenUpgrade}
            className="gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-5 cursor-pointer"
          >
            <IconCrown size={14} />
            Nâng cấp tài khoản Premium
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBackToReading}
          className="rounded-xl text-xs font-semibold px-4 cursor-pointer"
        >
          Quay lại luyện Reading / Listening
        </Button>
      </div>
    </Card>
  )
}
