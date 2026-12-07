"use client"

import Link from "next/link"
import { IconAlertCircle, IconArrowRight } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { PlacementResultDto, QuestionGroupType } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"

interface WeakAreasListProps {
  result: PlacementResultDto
  showPracticeLinks?: boolean
}

export function WeakAreasList({ result, showPracticeLinks = true }: WeakAreasListProps) {
  const top3 = [...result.groupTypeStats]
    .sort((a, b) => a.accuracyPct - b.accuracyPct)
    .slice(0, 3)

  const fallbackWeak =
    top3.length === 0
      ? result.weakGroupTypes.slice(0, 3).map((groupType) => ({
          skill: "reading" as const,
          groupType,
          correct: 0,
          total: 0,
          accuracyPct: 0,
        }))
      : top3

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <IconAlertCircle className="size-4 text-[var(--brand-accent)]" aria-hidden />
          <span>3 dạng câu cần ưu tiên cải thiện</span>
        </CardTitle>
        <CardDescription>
          Dựa trên các dạng câu có độ chính xác thấp nhất từ bài kiểm tra đầu vào.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {fallbackWeak.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Chưa ghi nhận lỗ hổng dạng câu hỏi cụ thể.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {fallbackWeak.map((item) => {
              const label =
                QUESTION_GROUP_TYPE_LABEL[item.groupType as QuestionGroupType] ??
                item.groupType.replace(/_/g, " ")
              const params = new URLSearchParams({
                skill: item.skill,
                questionType: item.groupType,
              })
              return (
                <li
                  key={`${item.skill}-${item.groupType}`}
                  className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={item.skill === "listening" ? "categoryBlue" : "categoryTeal"}
                      >
                        {SKILL_LABEL[item.skill]}
                      </Badge>
                      <span className="truncate text-sm font-medium text-foreground">
                        {label}
                      </span>
                    </div>
                    {item.total > 0 && (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Đúng {item.correct}/{item.total} câu ({Math.round(item.accuracyPct)}%)
                      </p>
                    )}
                  </div>
                  {showPracticeLinks && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/student/practice?${params.toString()}`}>
                        <span>Luyện dạng này</span>
                        <IconArrowRight data-icon="inline-end" aria-hidden />
                      </Link>
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
