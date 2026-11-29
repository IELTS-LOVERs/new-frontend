import { Badge } from "@/components/ui/badge"
import type { PracticeHeatmapResponse, StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand, formatDateShort } from "@/lib/format"

export function ProgressHeaderStrip({
  analytics,
  streak,
}: {
  analytics: StudentProgressAnalytics
  streak?: PracticeHeatmapResponse["streak"]
}) {
  const rolling = analytics.rollingMockBand
  const current = rolling ? rolling.overall : analytics.latest.overall
  const baseline = analytics.baselineBand
  const target = analytics.targetBand
  const practice = analytics.practiceSummary
  const readings = rolling ? [
    ["Listening", rolling.listening], ["Reading", rolling.reading], ["Writing", rolling.writing],
  ].filter(([, score]) => score != null) : []
  const single = current == null && readings.length === 1 ? readings[0] : null
  const baselineMetric = single
    ? baseline?.[String(single[0]).toLowerCase() as "reading" | "listening" | "writing"]
    : baseline?.overall

  return (
    <section data-slot="progress-header-strip" className="rounded-lg border bg-surface">
      {practice?.attemptsCount && rolling?.mockAttemptsCount === 0 ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <h2 className="text-sm font-semibold">Độ chính xác tự luyện</h2>
          {practice.accuracyPct != null && <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums">{practice.accuracyPct}%</span>}
          <span className="text-sm text-muted-foreground tabular-nums">{practice.questionsPracticed > 0 ? `Đã luyện ${practice.questionsPracticed} câu` : "Đã luyện Writing"}</span>
        </div>
      ) : (
        <dl className="grid grid-cols-3 divide-x">
          {[
            { title: "Mốc ban đầu", value: baselineMetric },
            { title: single ? String(single[0]) : "Phong độ (3 Mock)", value: single ? Number(single[1]) : current },
            { title: "Mục tiêu", value: target },
          ].map(({ title, value }) => (
            <div key={title} className="min-w-0 px-3 py-3 sm:px-4">
              <dt className="text-xs text-muted-foreground">{title}</dt>
              <dd className="text-xl font-semibold tracking-[-0.03em] tabular-nums">{formatBand(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-2 border-t px-4 py-2">
        {rolling?.mockAttemptsCount === 1 && <Badge variant="categoryBlue">Mốc ban đầu</Badge>}
        {single && <Badge variant="categoryGray">Mới tính trên {single[0]}</Badge>}
        {current != null && target != null && (
          <Badge variant={current >= target ? "success" : "warning"}>
            {current >= target ? "Đã đạt mục tiêu" : `Còn ${formatBand(target - current)} Band`}
          </Badge>
        )}
        {analytics.examDate && <Badge variant="categoryBlue">Ngày thi {formatDateShort(analytics.examDate)}</Badge>}
        {streak && <Badge variant="categoryOrange">Chuỗi {streak.current} ngày</Badge>}
        {!rolling && !streak && !analytics.examDate && <span className="text-xs text-muted-foreground">Phong độ sẽ cập nhật khi có bài Mock được công bố điểm.</span>}
      </div>
    </section>
  )
}
