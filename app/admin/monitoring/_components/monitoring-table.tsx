"use client"

import { IconDots, IconEye, IconLogout } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { AntiCheatTriageItem } from "@/lib/api/anti-cheat"
import { formatBand, formatDate } from "@/lib/format"
import { REVIEW_LABEL, SEVERITY_META } from "./monitoring-helpers"

export function MonitoringTable({ items, page, totalPages, totalCount, onPageChange, onInspect, onRevoke }: {
  items: AntiCheatTriageItem[]
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (page: number) => void
  onInspect: (item: AntiCheatTriageItem) => void
  onRevoke: (item: AntiCheatTriageItem) => void
}) {
  return (
    <div className="min-w-0 rounded-lg border" data-testid="monitoring-table">
      <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1.25fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,.95fr)_auto] items-center gap-4 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground lg:grid">
        <span>Học sinh và đề thi</span><span>Điểm rủi ro và tín hiệu</span><span>Kết quả và thời lượng</span><span>Rà soát</span><span>Thao tác</span>
      </div>
      <ul className="divide-y">
        {items.map((item) => {
          const risk = SEVERITY_META[item.riskTier]
          const live = item.attemptStatus === "in_progress"
          return (
            <li key={item.attemptId} className="grid min-w-0 gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,.95fr)_auto] lg:items-start lg:gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold break-words">{item.studentName || "Học sinh"}</p>
                <p className="text-xs break-all text-muted-foreground">{item.studentEmail}</p>
                <p className="mt-1 text-xs break-words text-muted-foreground">{item.examTitle}</p>
              </div>
              <div className="min-w-0 space-y-1.5">
                <Badge variant={risk.variant} withDot className="font-sans font-semibold tracking-[-0.03em] tabular-nums">{risk.label} · {item.riskScore}/100</Badge>
                <div className="flex flex-wrap gap-1">
                  {item.riskReasons.slice(0, 3).map((reason) => <Badge key={reason} variant="categoryGray" className="h-auto max-w-full whitespace-normal text-left">{reason}</Badge>)}
                </div>
              </div>
              <div className="min-w-0 space-y-1 text-xs text-muted-foreground tabular-nums">
                {item.overallBand != null && <p className="text-foreground">Band <strong>{formatBand(item.overallBand)}</strong>
                  {item.studentBaselineBand != null && ` · Mốc ${formatBand(item.studentBaselineBand)}`}</p>}
                {item.durationSeconds != null && <p>{Math.floor(item.durationSeconds / 60)} phút {item.durationSeconds % 60} giây
                  {item.expectedDurationSeconds > 0 && ` / ${Math.round(item.expectedDurationSeconds / 60)} phút`}</p>}
                <p>{live ? "Đang làm bài" : formatDate(item.submittedAt)}</p>
              </div>
              <div>
                <Badge variant={item.antiCheatReview.status === "pending" ? "categoryGray" : item.antiCheatReview.status === "dismissed_false_positive" ? "success" : "warning"} className="h-auto whitespace-normal">
                  {REVIEW_LABEL[item.antiCheatReview.status]}
                </Badge>
              </div>
              <div className="flex items-center gap-1 lg:justify-end">
                <Button variant="outline" size="sm" onClick={() => onInspect(item)} aria-label={`Xem nhật ký phiên thi ${item.studentName}`}>
                  <IconEye data-icon="inline-start" aria-hidden /> Nhật ký
                </Button>
                {live && item.studentId && <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Thao tác với ${item.studentName}`}><IconDots aria-hidden /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => onRevoke(item)}><IconLogout aria-hidden /> Thu hồi phiên</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground tabular-nums">
        <span>{totalCount} phiên · Trang {page}/{totalPages}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Trang trước</Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Trang sau</Button>
        </div>
      </div>
    </div>
  )
}
