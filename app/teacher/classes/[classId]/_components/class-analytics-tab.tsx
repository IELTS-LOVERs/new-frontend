"use client"

import {
  BarChart,
  DonutChart,
  SkillBarsChart,
  type BarDatum,
  type SkillBarItem,
} from "@/components/shared/charts"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassRosterStudent } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

export interface ClassAnalyticsTabProps {
  isLoading: boolean
  skillItems: SkillBarItem[]
  bandDistributionData: BarDatum[]
  targetDonutData: Array<{ label: string; value: number; colorVar: string }>
  targetAchievement: { achieved: number; below: number; total: number }
  ranking: ClassRosterStudent[]
}

export function ClassAnalyticsTab({
  isLoading,
  skillItems,
  bandDistributionData,
  targetDonutData,
  targetAchievement,
  ranking,
}: ClassAnalyticsTabProps) {
  return (
    <div className="flex flex-col gap-6">
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-72 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 1. SkillBarsChart: Band trung bình theo kỹ năng */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Đánh giá theo kỹ năng</CardTitle>
              <CardDescription className="text-xs">
                Điểm trung bình từng kỹ năng của lớp
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col justify-center">
              <SkillBarsChart items={skillItems} max={9} showTargetDelta={false} />
            </CardContent>
          </Card>

          {/* 2. Bar Chart: Phân bố điểm tổng */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Phân bố band điểm</CardTitle>
              <CardDescription className="text-xs">
                Số lượng học sinh theo từng dải điểm
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <BarChart
                data={bandDistributionData}
                formatter={(v) => `${v} HS`}
                height={150}
              />
            </CardContent>
          </Card>

          {/* 3. Donut Chart: Tỷ lệ đạt mục tiêu */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Tỷ lệ đạt mục tiêu</CardTitle>
              <CardDescription className="text-xs">
                So với Band mục tiêu từng học sinh (đã có điểm tổng)
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-center">
              <DonutChart
                data={targetDonutData}
                centerValue={`${targetAchievement.achieved}/${targetAchievement.total}`}
                centerLabel="Đạt mục tiêu"
                size={160}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Flat Leaderboard Table (no Card wrapper) */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
            Bảng xếp hạng năng lực học sinh
          </h2>
          <p className="text-xs text-muted-foreground">
            Sắp xếp theo thứ tự điểm tổng từ cao xuống thấp
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Học sinh</TableHead>
                <TableHead className="w-24 text-center font-mono">Listening</TableHead>
                <TableHead className="w-24 text-center font-mono">Reading</TableHead>
                <TableHead className="w-24 text-center font-mono">Writing</TableHead>
                <TableHead className="w-24 text-center font-mono">Tổng</TableHead>
                <TableHead className="w-28 text-center font-mono">Mục tiêu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranking.map((s, i) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {i + 1}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {s.fullName}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                    {formatBand(s.listening)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                    {formatBand(s.reading)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium tabular-nums">
                    {formatBand(s.writing)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-semibold text-primary tabular-nums">
                    {formatBand(s.overall)}
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
                      Mục tiêu {formatBand(s.targetBand)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  )
}
