"use client"

import { HBarChart, type BarDatum } from "@/components/shared/charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { PlacementGroupTypeStat, QuestionGroupType } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"

interface PlacementGroupTypeChartProps {
  stats: PlacementGroupTypeStat[]
}

export function PlacementGroupTypeChart({ stats }: PlacementGroupTypeChartProps) {
  const data: BarDatum[] = [...stats]
    .sort((a, b) => a.accuracyPct - b.accuracyPct)
    .map((stat) => {
      const groupLabel =
        QUESTION_GROUP_TYPE_LABEL[stat.groupType as QuestionGroupType] ??
        stat.groupType.replace(/_/g, " ")
      return {
        label: `${SKILL_LABEL[stat.skill]} · ${groupLabel}`,
        value: Math.round(stat.accuracyPct),
        colorVar:
          stat.skill === "listening" ? "var(--chart-listening)" : "var(--chart-reading)",
      }
    })

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">
          Độ chính xác theo từng dạng câu hỏi
        </CardTitle>
        <CardDescription>
          Thống kê tỷ lệ đúng trên các dạng bài Listening và Reading trong bài kiểm tra đầu vào.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Chưa có dữ liệu thống kê dạng câu hỏi cho bài thi này.
          </p>
        ) : (
          <HBarChart data={data} max={100} formatter={(v) => `${v}%`} />
        )}
      </CardContent>
    </Card>
  )
}
