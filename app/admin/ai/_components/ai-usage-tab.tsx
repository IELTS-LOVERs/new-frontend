"use client"

import * as React from "react"
import { Activity, ChartBar, Inbox, Sparkles } from "kubai-icons-react"
import { BarChart } from "@/components/shared/charts"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AI_FEATURES,
  type AiFeature,
  type AiUsageGroupBy,
  type AiUsageQueryParams,
  type AiUsageReport,
} from "@/lib/api/types/ai"
import {
  AI_FEATURE_LABELS,
  USAGE_GROUP_BY_LABELS,
  formatUsd,
  getDefaultUsageDateRange,
} from "./ai-labels"

const numberFormatter = new Intl.NumberFormat("vi-VN")

export function AiUsageTab({
  query,
  onQueryChange,
  report,
  monthlyBudgetUsd,
  isLoading,
  isError,
  error,
  onRetry,
}: {
  query: AiUsageQueryParams
  onQueryChange: (next: AiUsageQueryParams) => void
  report?: AiUsageReport
  monthlyBudgetUsd?: number
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}) {
  const rows = report?.rows ?? []
  const totalRequests = rows.reduce((sum, row) => sum + row.requests, 0)
  const totalErrors = rows.reduce((sum, row) => sum + row.errorCount, 0)
  const totalCostUsd = report?.totalCostUsd ?? 0
  const errorRatePct =
    totalRequests > 0 ? ((totalErrors / totalRequests) * 100).toFixed(1) : "0.0"

  const resolveRowDisplayLabel = (key: string, label?: string) => {
    if (label) return label
    if (query.groupBy === "feature" && key in AI_FEATURE_LABELS) {
      return AI_FEATURE_LABELS[key as AiFeature]
    }
    return key
  }

  const chartData = rows.slice(0, 12).map((row) => ({
    label: resolveRowDisplayLabel(row.key, row.label),
    value: row.requests,
    colorVar: "var(--primary)",
  }))

  return (
    <div className="flex flex-col gap-5">
      {/* 3 Metric Cards (kubai-icons-react permitted for Metric cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card padding="compact">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Tổng yêu cầu
              </span>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <strong className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {numberFormatter.format(totalRequests)}
                </strong>
              )}
              <span className="text-xs text-muted-foreground tabular-nums">
                {numberFormatter.format(totalRequests - totalErrors)} thành công
              </span>
            </div>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
              <Activity size={20} variant="soft" color="#1749B8" aria-hidden />
            </div>
          </div>
        </Card>

        <Card padding="compact">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Tổng chi phí
              </span>
              {isLoading ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                <strong className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatUsd(totalCostUsd)}
                </strong>
              )}
              <span className="text-xs text-muted-foreground tabular-nums">
                {monthlyBudgetUsd
                  ? `Ngân sách tháng: $${monthlyBudgetUsd.toFixed(2)}`
                  : "Không đặt trần ngân sách"}
              </span>
            </div>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
              <Sparkles size={20} variant="soft" color="#1749B8" aria-hidden />
            </div>
          </div>
        </Card>

        <Card padding="compact">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Tỷ lệ lỗi
              </span>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <strong className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {errorRatePct}%
                </strong>
              )}
              <span className="text-xs text-muted-foreground tabular-nums">
                {numberFormatter.format(totalErrors)} lượt thất bại
              </span>
            </div>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-accent-soft">
              <ChartBar size={20} variant="soft" color="#B83B14" aria-hidden />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card padding="compact">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="usage-from">Từ ngày</Label>
            <Input
              id="usage-from"
              type="date"
              value={query.from}
              onChange={(e) =>
                onQueryChange({ ...query, from: e.target.value })
              }
              className="tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="usage-to">Đến ngày</Label>
            <Input
              id="usage-to"
              type="date"
              value={query.to}
              onChange={(e) => onQueryChange({ ...query, to: e.target.value })}
              className="tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="usage-feature">Tính năng</Label>
            <Select
              value={query.feature ?? "all"}
              onValueChange={(value) =>
                onQueryChange({
                  ...query,
                  feature: value === "all" ? undefined : (value as AiFeature),
                })
              }
            >
              <SelectTrigger id="usage-feature" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Tất cả tính năng</SelectItem>
                  {(["exam_import"] as const).map((f) => (
                    <SelectItem key={f} value={f}>
                      {AI_FEATURE_LABELS[f]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="usage-groupby">Nhóm theo</Label>
            <Select
              value={query.groupBy ?? "day"}
              onValueChange={(value) =>
                onQueryChange({ ...query, groupBy: value as AiUsageGroupBy })
              }
            >
              <SelectTrigger id="usage-groupby" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="day">
                    {USAGE_GROUP_BY_LABELS.day}
                  </SelectItem>
                  <SelectItem value="feature">
                    {USAGE_GROUP_BY_LABELS.feature}
                  </SelectItem>
                  <SelectItem value="user">
                    {USAGE_GROUP_BY_LABELS.user}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-60 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : isError ? (
        <QueryError error={error} onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <Card className="items-center justify-center border-dashed py-12 text-center">
          <div className="flex max-w-md flex-col items-center gap-3 px-4">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary-soft">
              <Inbox size={26} variant="soft" color="#1749B8" aria-hidden />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-foreground">
                Chưa có dữ liệu sử dụng AI
              </h3>
              <p className="text-sm text-muted-foreground">
                Không có lượt gọi OpenRouter nào được ghi nhận trong khoảng thời gian đã chọn.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onQueryChange({
                  ...getDefaultUsageDateRange(),
                  groupBy: query.groupBy ?? "day",
                  feature: undefined,
                })
              }
            >
              Xem 7 ngày gần nhất
            </Button>
          </div>
        </Card>
      ) : (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Lưu lượng yêu cầu AI</CardTitle>
              <CardDescription>
                Biểu đồ phân bổ lượt gọi theo {USAGE_GROUP_BY_LABELS[query.groupBy ?? "day"].toLowerCase()}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BarChart
                data={chartData}
                height={200}
                formatter={(v) => numberFormatter.format(v)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Chi tiết sử dụng & Chi phí</CardTitle>
              <CardDescription>
                Thống kê token đầu vào/đầu ra và chi phí OpenRouter ước tính.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0 sm:px-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nhóm</TableHead>
                    <TableHead className="text-right">Yêu cầu</TableHead>
                    <TableHead className="text-right">Token vào</TableHead>
                    <TableHead className="text-right">Token ra</TableHead>
                    <TableHead className="text-right">Lỗi</TableHead>
                    <TableHead className="text-right">Chi phí (USD)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="max-w-64 truncate font-medium text-foreground">
                        {resolveRowDisplayLabel(row.key, row.label)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {numberFormatter.format(row.requests)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {numberFormatter.format(row.inputTokens)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {numberFormatter.format(row.outputTokens)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {numberFormatter.format(row.errorCount)}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatUsd(row.costUsd)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
