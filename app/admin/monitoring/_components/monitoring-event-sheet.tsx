"use client"

import * as React from "react"
import { IconLogout } from "@tabler/icons-react"
import { HBarChart } from "@/components/shared/charts"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useAttemptEventsQuery } from "@/hooks/use-admin"
import type { AntiCheatReviewStatus, AntiCheatTriageItem } from "@/lib/api/anti-cheat"
import type { AntiCheatEvent } from "@/lib/api/types"
import { formatDate } from "@/lib/format"
import { EVENT_TIMELINE_META, REVIEW_LABEL, SEVERITY_META } from "./monitoring-helpers"

const contributionLabels: Record<string, string> = {
  PASTE_CONTENT: "Dán nội dung",
  PASTE_WRITING_OR_LARGE: "Dán văn bản dài hoặc Writing",
  PASTE_OBJECTIVE: "Dán nội dung",
  COPY_CONTENT: "Sao chép nội dung",
  SCORE_SPIKE: "Điểm tăng bất thường",
  FAST_HIGH_SCORE: "Điểm cao, nộp nhanh",
  FOCUS_LOSS_CLUSTERS: "Rời tab hoặc mất tiêu điểm",
  REPEATED_FULLSCREEN_EXIT: "Thoát toàn màn hình",
  RELOAD: "Tải lại trang",
  LOW_CONTEXT_ACTIVITY: "Thao tác trong phòng thi",
  CROSS_SIGNAL: "Tín hiệu kết hợp",
}

function groupEvents(events: AntiCheatEvent[]) {
  const groups: AntiCheatEvent[][] = []
  for (const event of [...events].sort((a, b) => Date.parse(a.timestamp ?? "") - Date.parse(b.timestamp ?? ""))) {
    const latest = groups.at(-1)
    const elapsed = Date.parse(event.timestamp ?? "") - Date.parse(latest?.[0].timestamp ?? "")
    if (latest && elapsed <= 5000) latest.push(event)
    else groups.push([event])
  }
  return groups
}

export function MonitoringEventSheet({ attemptId, attemptItem, isBusy, onClose, onReview, onWarn, onRevoke }: {
  attemptId: string | null
  attemptItem: AntiCheatTriageItem | null
  isBusy: boolean
  onClose: () => void
  onReview: (item: AntiCheatTriageItem, status: AntiCheatReviewStatus, note: string) => void
  onWarn: (item: AntiCheatTriageItem, reason: string) => void
  onRevoke: (item: AntiCheatTriageItem) => void
}) {
  const eventsQuery = useAttemptEventsQuery(attemptId ?? "", Boolean(attemptId))
  return (
    <Sheet open={Boolean(attemptId)} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" data-testid="monitoring-event-sheet" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b px-5 py-4">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <SheetTitle>Nhật ký phiên thi</SheetTitle>
            {attemptItem && <Badge variant={SEVERITY_META[attemptItem.riskTier].variant} withDot className="tabular-nums">
              {SEVERITY_META[attemptItem.riskTier].label} · {attemptItem.riskScore}/100
            </Badge>}
          </div>
          <SheetDescription>{attemptItem ? `${attemptItem.studentName} · ${attemptItem.examTitle}` : "Các sự kiện được ghi nhận trong phiên thi."}</SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 min-w-0 flex-1">
          <div className="grid min-w-0 gap-5 px-5 py-4">
            {attemptItem && <RiskBreakdown item={attemptItem} />}
            <section aria-label="Dòng thời gian sự kiện" className="min-w-0">
              <h3 className="mb-2 text-sm font-semibold">Dòng thời gian</h3>
              {eventsQuery.isLoading ? <Skeleton className="h-28 w-full rounded-md" />
                : eventsQuery.isError ? <QueryError error={eventsQuery.error} onRetry={() => void eventsQuery.refetch()} />
                : (eventsQuery.data?.events.length ?? 0) === 0 ? <p className="text-sm text-muted-foreground">Phiên thi chưa có sự kiện chi tiết.</p>
                  : <ol className="divide-y">
                    {groupEvents(eventsQuery.data?.events ?? []).map((events, index) => (
                      <li key={events[0].id ?? index} className="py-3 first:pt-0">
                        <p className="mb-1 text-xs tabular-nums text-muted-foreground">{formatDate(events[0].timestamp)}{events.length > 1 ? ` · ${events.length} sự kiện trong 5 giây` : ""}</p>
                        <ul className="grid gap-1 text-sm">
                          {events.map((event, eventIndex) => {
                            const meta = EVENT_TIMELINE_META[event.type]
                            const Icon = meta?.icon
                            return <li key={event.id ?? eventIndex} className="flex min-w-0 items-center gap-2 break-words">
                              {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                              <span>{meta?.label ?? event.type}{event.type === "INTERRUPTION" ? " · 0 điểm rủi ro" : ""}</span>
                            </li>
                          })}
                        </ul>
                      </li>
                    ))}
                  </ol>}
            </section>
          </div>
        </ScrollArea>
        {attemptItem && <ReviewFooter key={attemptItem.attemptId} item={attemptItem} isBusy={isBusy} onReview={onReview} onWarn={onWarn} onRevoke={onRevoke} />}
      </SheetContent>
    </Sheet>
  )
}

function RiskBreakdown({ item }: { item: AntiCheatTriageItem }) {
  const contributions = item.riskContributions ?? []
  const bars = contributions.length
    ? contributions.map(({ code, points }) => ({ label: contributionLabels[code] ?? code, value: points }))
    : Object.entries(item.eventsByType).filter(([, count]) => count > 0)
      .map(([type, count]) => ({ label: EVENT_TIMELINE_META[type as AntiCheatEvent["type"]]?.label ?? type, value: count }))
  return (
    <section className="grid min-w-0 gap-2">
      <h3 className="text-sm font-semibold">{contributions.length ? "Đóng góp điểm rủi ro" : "Số lần ghi nhận theo sự kiện"}</h3>
      <p className="text-xs text-muted-foreground">Điểm rủi ro hỗ trợ rà soát. Kết luận dựa trên bằng chứng trong phiên thi.</p>
      {bars.length > 0 && <HBarChart data={bars} max={contributions.length ? 100 : undefined}
        formatter={(value) => contributions.length ? `${value} điểm` : `${value} lần`} />}
    </section>
  )
}

function ReviewFooter({ item, isBusy, onReview, onWarn, onRevoke }: {
  item: AntiCheatTriageItem
  isBusy: boolean
  onReview: (item: AntiCheatTriageItem, status: AntiCheatReviewStatus, note: string) => void
  onWarn: (item: AntiCheatTriageItem, reason: string) => void
  onRevoke: (item: AntiCheatTriageItem) => void
}) {
  const [note, setNote] = React.useState(item.antiCheatReview.note ?? "")
  const live = item.attemptStatus === "in_progress"
  const sendWarning = () => {
    const reason = note.trim() || (item.riskReasons.length
      ? `Vui lòng tuân thủ quy chế thi. Tín hiệu ghi nhận: ${item.riskReasons.join("; ")}.`
      : "Vui lòng tuân thủ quy chế trong các phiên thi tiếp theo.")
    onWarn(item, reason.slice(0, 500))
  }
  return (
    <SheetFooter className="max-h-[45dvh] gap-3 overflow-y-auto border-t p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="categoryGray">{REVIEW_LABEL[item.antiCheatReview.status]}</Badge>
        {item.antiCheatReview.reviewedAt && <span className="tabular-nums">{formatDate(item.antiCheatReview.reviewedAt)}</span>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="monitoring-review-note">Ghi chú rà soát</Label>
        <Textarea id="monitoring-review-note" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi lại bằng chứng hoặc sửa nội dung cảnh báo…" className="min-h-12" />
      </div>
      <div className="flex flex-wrap gap-2">
        {!live && <Button size="sm" variant="destructive" disabled={isBusy} onClick={() => onReview(item, "confirmed_violation", note)}>Xác nhận vi phạm</Button>}
        {!live && item.assignmentId && <Button size="sm" variant="outline" disabled={isBusy} onClick={() => onReview(item, "retake_required", note)}>Yêu cầu thi lại</Button>}
        <Button size="sm" variant="outline" disabled={isBusy} onClick={() => onReview(item, "dismissed_false_positive", note)}>Nhiễu hợp lệ</Button>
        <Button size="sm" variant="outline" disabled={isBusy || !item.studentId} onClick={sendWarning}>Gửi cảnh báo</Button>
        {live && item.studentId && <Button size="sm" variant="outline" disabled={isBusy} onClick={() => onRevoke(item)}><IconLogout data-icon="inline-start" aria-hidden /> Thu hồi phiên</Button>}
      </div>
    </SheetFooter>
  )
}
