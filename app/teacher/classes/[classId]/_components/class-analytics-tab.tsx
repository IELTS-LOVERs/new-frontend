"use client"

import {
  BarChart,
  DonutChart,
  RadarChart,
  type BarDatum,
} from "@/components/shared/charts"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatBand } from "@/lib/format"
import type { ClassRosterStudent } from "@/lib/api/types"

export interface ClassAnalyticsTabProps {
  isLoading: boolean
  radarData: Array<{ label: string; value: number; max: number }>
  bandDistributionData: BarDatum[]
  targetDonutData: Array<{ label: string; value: number; colorVar: string }>
  targetAchievement: { achieved: number; below: number; total: number }
  ranking: ClassRosterStudent[]
}

export function ClassAnalyticsTab({
  isLoading,
  radarData,
  bandDistributionData,
  targetDonutData,
  targetAchievement,
  ranking,
}: ClassAnalyticsTabProps) {
  return (
    <>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Radar Chart: Đánh giá 4 kỹ năng */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div>
              <h4 className="font-heading font-semibold text-sm text-foreground">
                Đánh giá 4 kỹ năng
              </h4>
              <p className="text-xs text-muted-foreground">
                Điểm trung bình từng kỹ năng của lớp
              </p>
            </div>
            <div className="py-2 flex justify-center">
              <RadarChart data={radarData} size={220} />
            </div>
          </div>

          {/* 2. Bar Chart: Phân bố điểm Overall */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div>
              <h4 className="font-heading font-semibold text-sm text-foreground">
                Phân bố điểm Overall
              </h4>
              <p className="text-xs text-muted-foreground">
                Số lượng học sinh theo từng dải điểm
              </p>
            </div>
            <div className="pt-4">
              <BarChart
                data={bandDistributionData}
                formatter={(v) => `${v} HS`}
                height={150}
              />
            </div>
          </div>

          {/* 3. Donut Chart: Tỷ lệ đạt mục tiêu */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div>
              <h4 className="font-heading font-semibold text-sm text-foreground">
                Tỷ lệ đạt mục tiêu (Target)
              </h4>
              <p className="text-xs text-muted-foreground">
                So với Target Band từng học sinh (đã có điểm Overall)
              </p>
            </div>
            <div className="py-2">
              <DonutChart
                data={targetDonutData}
                centerValue={`${targetAchievement.achieved}/${targetAchievement.total}`}
                centerLabel="Đạt Target"
                size={160}
              />
            </div>
          </div>
        </div>
      )}

      {/* Ranking & Leaderboard Table */}
      <div className="space-y-3">
        <div>
          <h4 className="font-heading text-sm sm:text-base font-semibold text-foreground">
            Bảng xếp hạng năng lực học sinh
          </h4>
          <p className="text-xs text-muted-foreground">
            Sắp xếp theo thứ tự điểm Overall từ cao xuống thấp
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-xs">#</TableHead>
                <TableHead className="text-xs">Học sinh</TableHead>
                <TableHead className="text-center font-mono text-xs w-24">
                  Listening
                </TableHead>
                <TableHead className="text-center font-mono text-xs w-24">
                  Reading
                </TableHead>
                <TableHead className="text-center font-mono text-xs w-24">
                  Writing
                </TableHead>
                <TableHead className="text-center font-mono text-xs w-24">
                  Overall
                </TableHead>
                <TableHead className="text-center font-mono text-xs w-24">
                  Mục tiêu
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranking.map((s, i) => (
                <TableRow key={s.id} className="hover:bg-muted/20">
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {i + 1}
                  </TableCell>
                  <TableCell className="font-medium text-xs sm:text-sm text-foreground">
                    {s.fullName}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(s.listening)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(s.reading)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-medium">
                    {formatBand(s.writing)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-semibold text-primary">
                    {formatBand(s.overall)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      Target {formatBand(s.targetBand)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  )
}
