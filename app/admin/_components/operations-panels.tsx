"use client"

import { useState } from "react"

import { AreaTrendChart, DonutChart, type AreaTrendSeries } from "@/components/shared/charts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { QueryError } from "@/components/shared/query-states"
import { Skeleton } from "@/components/ui/skeleton"
import { useUpdateClassMutation } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import type { AdminDashboardStats, ApiHealthStatus } from "@/lib/api/dashboard"
import Link from "next/link"
import { toast } from "sonner"

type Operations = NonNullable<AdminDashboardStats["operationsHealth"]>
type LearningHealth = Operations["learningHealth"]
type Bottlenecks = Operations["bottlenecks"]

const numberClass = "font-sans font-semibold tracking-[-0.03em] tabular-nums"
const headingClass = "text-sm font-semibold text-foreground"
const formatter = new Intl.NumberFormat("vi-VN")

export function OperationsMetrics({ stats, highRisk, loading }: {
  stats?: AdminDashboardStats
  highRisk?: number
  loading: boolean
}) {
  const learning = stats?.operationsHealth?.learningHealth
  const queue = stats?.operationsHealth?.bottlenecks
  const metrics = [
    { label: "Học viên hoạt động tuần", value: learning?.studentWau, detail: learning && `${formatter.format(learning.studentDau)} hôm nay · Gắn kết ${learning.stickinessPct}%`, href: "#nhip-hoc" },
    { label: "Tài khoản chờ duyệt", value: stats?.pendingUsersCount, detail: queue && `${queue.pendingUsersOver24h} chờ quá 24 giờ`, urgent: Boolean(queue?.pendingUsersOver24h), href: "/admin/users?status=pending" },
    { label: "Writing chờ quá 48 giờ", value: queue?.writingSlaBacklog.over48h, detail: queue && `${queue.writingSlaBacklog.totalPending} bài đang chờ chấm`, urgent: Boolean(queue?.writingSlaBacklog.over48h), href: "#ton-dong-writing" },
    { label: "Phiên thi rủi ro cao", value: highRisk, detail: "Điểm rủi ro 70–100", urgent: Boolean(highRisk), href: "/admin/monitoring?risk=high" },
  ]
  return (
    <div data-testid="admin-kpi-grid" aria-busy={loading} className="grid grid-cols-2 overflow-hidden rounded-lg border lg:grid-cols-4">
      {metrics.map(({ label, value, detail, urgent, href }, index) => (
        <Link key={label} href={href} className={`grid min-w-0 content-start gap-1 px-3 py-3 transition-colors hover:bg-muted/50 sm:px-4 ${index % 2 ? "border-l" : ""} ${index > 1 ? "border-t lg:border-t-0" : ""} ${index === 2 ? "lg:border-l" : ""}`}>
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          {loading ? <Skeleton className="my-1 h-6 w-12" /> : (
            <strong className={`${numberClass} text-2xl ${urgent ? "text-status-error-foreground" : ""}`}>
              {value == null ? "—" : formatter.format(value)}
            </strong>
          )}
          {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
        </Link>
      ))}
    </div>
  )
}

export function LearningVelocity({ health }: { health?: LearningHealth }) {
  const [activeSeries, setActiveSeries] = useState("mock")
  const velocity = health?.weeklyVelocity ?? []
  const current = velocity.at(-1)
  const delta = health?.wauDeltaPct
  const series: AreaTrendSeries[] = [
    { id: "mock", label: "Lượt nộp Mock", kpiValue: current?.mockCount ?? "—", colorVar: "var(--primary)", points: velocity.map((week) => week.mockCount) },
    { id: "practice", label: "Lượt nộp Practice", kpiValue: current?.practiceCount ?? "—", colorVar: "var(--chart-2)", points: velocity.map((week) => week.practiceCount) },
    { id: "learners", label: "Học viên nộp bài", kpiValue: current?.activeStudents ?? "—", colorVar: "var(--chart-3)", points: velocity.map((week) => week.activeStudents) },
    { id: "stickiness", label: "Tỷ lệ gắn kết", kpiValue: health ? `${health.stickinessPct}%` : "—", unit: "percent", colorVar: "var(--chart-4)",
      points: velocity.map((week, index) => "stickinessPct" in week && typeof week.stickinessPct === "number"
        ? week.stickinessPct : index === velocity.length - 1 ? health?.stickinessPct ?? null : null) },
  ]
  const max = Math.ceil(Math.max(10, ...series.slice(0, 3).flatMap((item) => item.points.map((point) => point ?? 0))) / 10) * 10
  return (
    <section id="nhip-hoc" className="grid min-w-0 content-start gap-3">
      <div>
        <h2 className={headingClass}>Nhịp học và nộp bài theo tuần</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {health ? `${health.teacherWau} giáo viên hoạt động tuần này` : "Chưa có dữ liệu hoạt động"}
          {delta != null ? ` · Học viên hoạt động ${delta >= 0 ? "+" : ""}${delta}% so với tuần trước` : ""}
        </p>
      </div>
      <AreaTrendChart series={series} labels={velocity.map((week) => week.label)}
        activeSeriesId={activeSeries} onActiveSeriesChange={setActiveSeries}
        height={256} min={0} max={activeSeries === "stickiness" ? 100 : max}
        valueFormatter={(value, item) => item.unit === "percent" ? `${value}%` : `${Math.round(value)} ${item.id === "learners" ? "học viên" : "bài"}`}
        emptyMessage="Chưa có dữ liệu theo tuần." />
      {activeSeries === "stickiness" && <p className="text-xs text-muted-foreground">Tỷ lệ học viên hoạt động hôm nay trên số học viên hoạt động trong bảy ngày qua.</p>}
    </section>
  )
}

export function WritingBacklog({ backlog }: { backlog?: Bottlenecks["writingSlaBacklog"] }) {
  return (
    <section id="ton-dong-writing" className="min-w-0 overflow-hidden rounded-lg border">
      <div className="border-b px-4 py-3">
        <h2 className={headingClass}>Tồn đọng chấm Writing</h2>
        <p className="mt-1 text-xs text-muted-foreground">Thời gian chờ tính từ lúc học viên nộp bài.</p>
      </div>
      {backlog?.byTeacher.length ? (
        <table className="w-full table-fixed text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="w-[44%] px-3 py-2 font-medium sm:px-4">Giáo viên / tổng</th>
              {["<24 giờ", "24–48 giờ", ">48 giờ"].map((label) => <th key={label} className="px-1 py-2 text-right font-medium last:pr-3 sm:last:pr-4">{label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y">
            {backlog.byTeacher.map((teacher) => (
              <tr key={teacher.teacherId}>
                <th scope="row" className="space-y-1 px-3 py-3 font-medium break-words sm:px-4">
                  <Link href={`/admin/users?role=teacher&search=${encodeURIComponent(teacher.teacherName)}`} className="hover:underline">{teacher.teacherName}</Link>
                  <p className="font-normal text-muted-foreground">{teacher.total} bài · lâu nhất {teacher.oldestWaitingHours} giờ</p>
                  <div aria-hidden="true" className="flex h-1 max-w-28 overflow-hidden rounded-sm bg-muted">
                    <span style={{ flexGrow: teacher.under24h }} className="bg-status-success" />
                    <span style={{ flexGrow: teacher.between24And48h }} className="bg-status-warning" />
                    <span style={{ flexGrow: teacher.over48h }} className="bg-status-error" />
                  </div>
                </th>
                <td className={`px-1 text-right ${numberClass}`}>{teacher.under24h}</td>
                <td className={`px-1 text-right text-status-warning-foreground ${numberClass}`}>{teacher.between24And48h}</td>
                <td className={`px-1 pr-3 text-right text-status-error-foreground sm:pr-4 ${numberClass}`}>{teacher.over48h}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="px-4 py-5 text-sm text-muted-foreground">{backlog ? "Không có bài Writing chờ chấm." : "Chưa có dữ liệu tồn đọng."}</p>}
    </section>
  )
}

function ArchiveClass({ id, onRefresh }: { id: string; onRefresh: () => void }) {
  const update = useUpdateClassMutation(id)
  return <Button type="button" size="sm" variant="outline" disabled={update.isPending} onClick={() => {
    update.mutate({ status: "archived" }, {
      onSuccess: () => { toast.success("Đã lưu trữ lớp"); onRefresh() },
      onError: (error) => toast.error(formatApiError(error, "Không lưu trữ được lớp.")),
    })
  }}>{update.isPending ? "Đang lưu…" : "Lưu trữ"}</Button>
}

export function IdleOperations({ queue, onRefresh }: { queue?: Bottlenecks; onRefresh: () => void }) {
  const classes = queue?.staleClasses ?? []
  const teachers = queue?.inactiveTeachers ?? []
  return (
    <section className="min-w-0 rounded-lg border">
      <div className="border-b px-4 py-3">
        <h2 className={headingClass}>Lớp và giáo viên cần theo dõi</h2>
        <p className="mt-1 text-xs text-muted-foreground">Từ 14 ngày chưa có hoạt động.</p>
      </div>
      {classes.length + teachers.length === 0 ? <p className="px-4 py-5 text-sm text-muted-foreground">{queue ? "Chưa có lớp hoặc giáo viên cần theo dõi." : "Chưa có dữ liệu hoạt động."}</p> : (
        <ul className="divide-y">
          {classes.map((item) => <li key={item.classId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium break-words">{item.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.teacherName} · {item.studentsCount} học viên · {item.daysInactive} ngày</p>
            </div>
            <ArchiveClass id={item.classId} onRefresh={onRefresh} />
          </li>)}
          {teachers.map((item) => <li key={item.teacherId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium break-words">{item.fullName}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.activeClassesCount} lớp · {item.daysSinceLastActivity == null ? "Chưa có hoạt động" : `${item.daysSinceLastActivity} ngày`}</p>
            </div>
            <Button asChild size="sm" variant="outline"><Link href={`/admin/users?role=teacher&search=${encodeURIComponent(item.fullName)}`}>Xem tài khoản</Link></Button>
          </li>)}
        </ul>
      )}
    </section>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const exponent = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(bytes / 1024 ** exponent)} ${["B", "KB", "MB", "GB"][exponent]}`
}

export function Infrastructure({ data, storage, loading, error, onRetry }: {
  data?: ApiHealthStatus
  storage?: Operations["storageStats"]
  loading: boolean
  error: unknown
  onRetry: () => void
}) {
  const services = [
    { name: "API", status: data?.services?.api?.status ?? data?.status },
    { name: "MongoDB", ...data?.services?.database },
    { name: "SeaweedFS S3", ...data?.services?.storage },
  ]
  return (
    <section className="grid min-w-0 gap-3" aria-label="Hạ tầng và lưu trữ">
      <h2 className={headingClass}>Hạ tầng và lưu trữ</h2>
      <div data-testid="admin-api-health" className="grid min-w-0 gap-3 rounded-lg border p-4 sm:grid-cols-3">
        {error ? <div className="sm:col-span-3"><QueryError error={error} onRetry={onRetry} /></div> : services.map((service) => <div key={service.name} className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{service.name}</span>
          {loading ? <Skeleton className="h-5 w-20" /> : <Badge variant={service.status === "ok" ? "success" : service.status ? "destructive" : "secondary"} withDot>{service.status === "ok" ? "Đang hoạt động" : service.status ? "Gián đoạn" : "Chưa có dữ liệu"}</Badge>}
          {"latencyMs" in service && service.latencyMs != null && <span className="text-xs tabular-nums text-muted-foreground">{service.latencyMs} ms</span>}
        </div>)}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-6 rounded-lg border px-4 py-4">
        <div className="min-w-0 flex-1">
          <h3 className={headingClass}>Dung lượng kho tệp</h3>
          {storage ? <>
            <p className="mt-1 text-xs text-muted-foreground">{formatter.format(storage.mediaCount)} tệp đã xác nhận</p>
            <p className="mt-2 text-sm tabular-nums">Âm thanh {formatBytes(storage.audioBytes)} · Hình ảnh {formatBytes(storage.imageBytes)}</p>
            {storage.orphanedPendingCount > 0 && <Badge variant="warning" className="mt-2">{storage.orphanedPendingCount} tệp chờ quá 24 giờ · {formatBytes(storage.orphanedPendingBytes)}</Badge>}
          </> : <p className="mt-1 text-sm text-muted-foreground">Chưa có số liệu lưu trữ.</p>}
        </div>
        {!!storage && <DonutChart data={[
          { label: "Âm thanh", value: storage.audioBytes, colorVar: "var(--primary)" },
          { label: "Hình ảnh", value: storage.imageBytes, colorVar: "var(--status-warning)" },
        ]} size={100} strokeWidth={10} centerValue={formatBytes(storage.totalStorageBytes)} />}
      </div>
    </section>
  )
}
