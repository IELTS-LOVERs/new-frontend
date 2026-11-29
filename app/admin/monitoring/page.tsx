"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import { IconRefresh, IconShieldCheck } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import {
  useAntiCheatTriageQuery,
  useIssueStudentWarningMutation,
  useRevokeUserSessionsMutation,
  useTriageAttemptMutation,
} from "@/hooks/use-admin"
import { formatApiError } from "@/lib/api/error-messages"
import type { AntiCheatReviewStatus, AntiCheatTriageItem, AntiCheatTriageParams } from "@/lib/api/anti-cheat"
import {
  RevokeSessionsDialog,
  type RevokeTargetUser,
} from "../users/_components/user-status-dialogs"
import { MonitoringEventSheet } from "./_components/monitoring-event-sheet"
import { MonitoringFilterBar } from "./_components/monitoring-filter-bar"
import { MONITORING_EVENT_OPTIONS, MONITORING_PAGE_SIZE, REVIEW_LABEL, type MonitoringEventFilter } from "./_components/monitoring-helpers"
import { MonitoringTable } from "./_components/monitoring-table"

type RiskFilter = NonNullable<AntiCheatTriageParams["riskTier"]>
const riskFilters = new Set<RiskFilter>(["actionable", "high", "medium", "low", "all"])

export default function AdminMonitoringPage() {
  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""))
  const [rawRisk, setRisk] = useQueryState("risk", parseAsString.withDefault("actionable"))
  const [rawEvent, setEvent] = useQueryState("event", parseAsString.withDefault("all"))
  const [rawReview, setReview] = useQueryState("review", parseAsString.withDefault("pending"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [selectedId, setSelectedId] = useQueryState("attemptId", parseAsString.withDefault(""))
  const [revokeTarget, setRevokeTarget] = React.useState<RevokeTargetUser | null>(null)
  const [inspectedItem, setInspectedItem] = React.useState<AntiCheatTriageItem | null>(null)
  const risk = riskFilters.has(rawRisk as RiskFilter) ? rawRisk as RiskFilter : "actionable"
  const event = MONITORING_EVENT_OPTIONS.find((option) => option.value === rawEvent)?.value
  const resolved = rawReview === "resolved"
  const searchValue = React.useDeferredValue(search.trim().slice(0, 200))
  const query = useAntiCheatTriageQuery({
    page: Math.max(1, page),
    limit: MONITORING_PAGE_SIZE,
    riskTier: resolved ? "all" : risk,
    reviewStatus: resolved ? "resolved" : "pending",
    eventType: event,
    search: searchValue || undefined,
  })
  const items = query.data?.items ?? []
  const meta = query.data?.meta
  const selected = items.find((item) => item.attemptId === selectedId)
    ?? (inspectedItem?.attemptId === selectedId ? inspectedItem : null)
  const revokeSessions = useRevokeUserSessionsMutation()
  const triage = useTriageAttemptMutation()
  const issueWarning = useIssueStudentWarningMutation()

  const resetPage = () => void setPage(null)
  const clear = () => {
    void setSearch(null)
    void setRisk(null)
    void setEvent(null)
    void setReview(null)
    resetPage()
  }
  const selectLane = (next: RiskFilter | "resolved") => {
    void setReview(next === "resolved" ? "resolved" : null)
    void setRisk(next === "resolved" || next === "actionable" ? null : next)
    resetPage()
  }
  const inspect = (item: AntiCheatTriageItem) => {
    setInspectedItem(item)
    void setSelectedId(item.attemptId)
  }
  const openRevoke = (item: AntiCheatTriageItem) => {
    if (!item.studentId) return
    setRevokeTarget({ id: item.studentId, fullName: item.studentName, email: item.studentEmail ?? "" })
  }
  const persistReview = (item: AntiCheatTriageItem, status: AntiCheatReviewStatus, note: string) => {
    triage.mutate({ attemptId: item.attemptId, status, note: note.trim() || undefined }, {
      onSuccess: (result) => {
        setInspectedItem({ ...item, antiCheatReview: result.antiCheatReview })
        if (items.length === 1 && page > 1) void setPage(page - 1)
        toast.success(`Đã lưu kết luận: ${REVIEW_LABEL[status]}`)
      },
      onError: (error) => toast.error(formatApiError(error, "Không lưu được kết luận.")),
    })
  }
  const sendWarning = (item: AntiCheatTriageItem, reason: string) => {
    if (!item.studentId) return
    issueWarning.mutate({
      studentId: item.studentId,
      payload: { reason, assignmentId: item.assignmentId ?? undefined },
    }, {
      onSuccess: () => toast.success(`Đã gửi cảnh báo cho ${item.studentName}`),
      onError: (error) => toast.error(formatApiError(error, "Không gửi được cảnh báo.")),
    })
  }
  const confirmRevoke = () => {
    if (!revokeTarget || revokeSessions.isPending) return
    revokeSessions.mutate(revokeTarget.id, {
      onSuccess: (message) => {
        toast.success(message || `Đã thu hồi phiên đăng nhập của ${revokeTarget.fullName}`)
        setRevokeTarget(null)
      },
      onError: (error) => toast.error(formatApiError(error, "Không thể thu hồi phiên đăng nhập.")),
    })
  }
  const lanes = [
    { key: "actionable", label: "Cần xử lý", count: meta?.summaryCounts?.pending },
    { key: "high", label: "Cao", count: meta?.summaryCounts?.high },
    { key: "medium", label: "Trung bình", count: meta?.summaryCounts?.medium },
    { key: "low", label: "Nhiễu thấp", count: meta?.summaryCounts?.low },
    { key: "resolved", label: "Đã xử lý", count: meta?.summaryCounts?.resolved },
  ] as const
  const activeLane = resolved ? "resolved" : risk

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Quản trị", href: "/admin" }, { label: "Giám sát & Chống gian lận" }]}
        title="Giám sát & Chống gian lận"
        description="Rà soát các phiên thi theo tín hiệu rủi ro và lưu kết luận sau khi kiểm tra nhật ký."
        actions={<Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
          <IconRefresh data-icon="inline-start" aria-hidden /> Làm mới dữ liệu
        </Button>}
      />

      <nav aria-label="Làn rà soát" className="flex flex-wrap gap-x-4 gap-y-1 border-b">
        {lanes.map((lane) => <button key={lane.key} type="button" aria-pressed={activeLane === lane.key}
          onClick={() => selectLane(lane.key)}
          className="inline-flex min-h-10 items-center gap-1.5 border-b-2 border-transparent px-1 text-sm text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:font-semibold aria-pressed:text-foreground">
          {lane.label}
          {lane.count != null && <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums">{lane.count}</span>}
        </button>)}
      </nav>

      <MonitoringFilterBar search={search} onSearchChange={(next) => { void setSearch(next || null); resetPage() }}
        severity={risk} onSeverityChange={selectLane} eventType={event ?? "all"}
        onEventTypeChange={(next: MonitoringEventFilter) => { void setEvent(next === "all" ? null : next); resetPage() }}
        onClearFilters={clear} />

      {query.isLoading ? <TableSkeleton rows={6} /> : query.isError ? (
        <QueryError error={query.error} onRetry={() => void query.refetch()} fallbackMessage="Không tải được phiên cần rà soát." />
      ) : items.length === 0 && (!meta || meta.page <= 1) ? (
        <EmptyState icon={IconShieldCheck}
          title={search || event ? "Không tìm thấy phiên phù hợp" : "Không có phiên trong làn này"}
          description="Các phiên phù hợp với bộ lọc sẽ xuất hiện tại đây."
          action={search || event ? <Button size="sm" variant="outline" onClick={clear}>Xoá bộ lọc</Button> : undefined} />
      ) : (
        <MonitoringTable items={items} page={meta?.page ?? page} totalPages={meta?.totalPages ?? 1} totalCount={meta?.total ?? items.length}
          onPageChange={(next) => void setPage(next <= 1 ? null : next)} onInspect={inspect} onRevoke={openRevoke} />
      )}

      <MonitoringEventSheet attemptId={selectedId || null} attemptItem={selected}
        isBusy={triage.isPending || issueWarning.isPending || revokeSessions.isPending}
        onClose={() => { void setSelectedId(null); setInspectedItem(null) }}
        onReview={persistReview} onWarn={sendWarning} onRevoke={openRevoke} />

      <RevokeSessionsDialog user={revokeTarget} isPending={revokeSessions.isPending} title="Thu hồi phiên đăng nhập?"
        confirmLabel="Xác nhận thu hồi phiên" pendingLabel="Đang thu hồi..."
        onClose={() => setRevokeTarget(null)} onConfirm={confirmRevoke} />
    </div>
  )
}

