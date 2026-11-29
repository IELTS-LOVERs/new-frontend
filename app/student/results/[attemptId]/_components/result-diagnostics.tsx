import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { practiceGroupHref, practiceGroupLabel } from "@/features/analytics/components/student-insights"
import type { AttemptResult } from "@/lib/api/types"
import { formatBand, SKILL_LABEL } from "@/lib/format"
import { isAttemptScoreHidden } from "@/lib/score-format"

const pacingCopy = {
  time_management: ["Cần dành thêm thời gian rà bài", "Chừa vài phút cuối để quay lại các câu bạn đã bỏ qua."],
  rushing_careless: ["Nộp sớm nhưng còn nhiều câu sai", "Dùng thời gian còn lại để đối chiếu đáp án với đề."],
  balanced: ["Nhịp làm bài ổn định", "Giữ nhịp làm bài và luyện lại phần có nhiều lỗi nhất."],
}

export function ResultDiagnosticsPanel({ result }: { result: AttemptResult }) {
  if (isAttemptScoreHidden(result)) return null

  const gaps = result.nextHalfBandGaps ?? []
  const sections = result.sectionBreakdown ?? []
  const pacing = result.pacingDiagnosis
  const targets = new Map<string, { skill: "listening" | "reading"; groupType: string; errors: number }>()
  for (const detail of result.details ?? []) {
    if (detail.isCorrect || !detail.groupType || (detail.skill !== "listening" && detail.skill !== "reading")) continue
    const id = `${detail.skill}-${detail.groupType}`
    const existing = targets.get(id)
    targets.set(id, { skill: detail.skill, groupType: detail.groupType, errors: (existing?.errors ?? 0) + 1 })
  }
  const practice = [...targets.values()].sort((a, b) => b.errors - a.errors)[0]

  if (!gaps.length && !sections.length && !pacing && !practice) return null

  return (
    <section className="space-y-3" aria-label="Chẩn đoán bài làm">
      <h2 className="text-lg font-semibold">Cách cải thiện ở bài tiếp theo</h2>
      {(gaps.length > 0 || pacing) && (
        <div className="grid gap-4 md:grid-cols-2">
          {gaps.length > 0 && (
            <div className="space-y-2 rounded-lg border bg-surface p-4">
              <h3 className="text-sm font-semibold">Mốc Band tiếp theo</h3>
              <div className="divide-y">
                {gaps.map((gap) => (
                  <div key={gap.skill} className="space-y-1 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm">{SKILL_LABEL[gap.skill]}</span>
                      <Badge variant={gap.skill === "listening" ? "categoryBlue" : "categoryTeal"}>Band {formatBand(gap.currentBand)} → {formatBand(gap.nextBand)}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">Cần thêm {gap.questionsNeeded} câu đúng{gap.isNormalizedFromNon40 ? " theo quy đổi của đề" : ""}.</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {pacing && (
            <div className="space-y-2 rounded-lg border bg-surface p-4">
              <h3 className="text-sm font-semibold">{pacingCopy[pacing.diagnosis][0]}</h3>
              <p className="text-sm text-muted-foreground tabular-nums">
                {Math.floor(pacing.durationSeconds / 60)} phút {pacing.durationSeconds % 60} giây · Bỏ trống {pacing.blankRatePct}%
              </p>
              <p className="text-sm text-muted-foreground">{pacingCopy[pacing.diagnosis][1]}</p>
            </div>
          )}
        </div>
      )}
      {sections.length > 0 && (
        <div className="divide-y rounded-lg border bg-surface">
          <h3 className="px-4 py-3 text-sm font-semibold">Kết quả theo phần</h3>
          {sections.map((part) => (
            <div key={`${part.skill}-${part.part}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="min-w-0">{part.title || `${SKILL_LABEL[part.skill]} · Phần ${part.part}`}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{part.correct}/{part.total} đúng · {part.wrong} sai · {part.blank} bỏ trống</span>
            </div>
          ))}
        </div>
      )}
      {practice && (
        <Button size="sm" variant="outline" asChild>
          <Link href={practiceGroupHref(practice.skill, practice.groupType)}>Luyện thêm dạng {practiceGroupLabel(practice.groupType)}</Link>
        </Button>
      )}
    </section>
  )
}
