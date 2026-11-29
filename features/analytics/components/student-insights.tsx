import Link from "next/link"
import { IconArrowRight } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { GroupTypeMasterySummary, QuestionGroupType, StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand, formatDateShort, QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"

const mastery = {
  strong: { label: "Vững", variant: "success" },
  improving: { label: "Đang cải thiện", variant: "warning" },
  bottleneck: { label: "Điểm nghẽn", variant: "destructive" },
  insufficient_data: { label: "Chưa đủ dữ liệu", variant: "categoryGray" },
} as const

const writingTags: Record<string, string> = {
  missing_overview: "Thiếu tổng quan",
  no_data_comparison: "Thiếu so sánh số liệu",
  under_length: "Chưa đủ số từ",
  partial_prompt_addressed: "Chưa trả lời đủ yêu cầu",
  unclear_position: "Lập trường chưa rõ",
  weak_paragraphing: "Chia đoạn chưa hợp lý",
  mechanical_linkers: "Dùng từ nối máy móc",
  unclear_referencing: "Tham chiếu chưa rõ",
  weak_topic_sentence: "Câu chủ đề chưa rõ",
  word_repetition: "Lặp từ",
  collocation_error: "Kết hợp từ chưa tự nhiên",
  informal_tone: "Văn phong chưa phù hợp",
  inaccurate_paraphrase: "Diễn đạt lại chưa chính xác",
  run_on_sentence: "Câu ghép thiếu dấu ngắt",
  sva_tense_error: "Lỗi hòa hợp chủ vị hoặc thì",
  limited_complex_structures: "Ít cấu trúc câu phức",
  punctuation_article_error: "Lỗi dấu câu hoặc mạo từ",
}

export function writingTagLabel(tag: string) {
  return writingTags[tag] ?? "Lỗi khác"
}

export function practiceGroupLabel(groupType: string) {
  return QUESTION_GROUP_TYPE_LABEL[groupType as QuestionGroupType] ?? "Dạng câu hỏi"
}

export function practiceGroupHref(skill: "listening" | "reading", questionType: string) {
  const params = new URLSearchParams({ skill, questionType, status: "not_started" })
  return `/student/practice?${params.toString()}`
}

export function StudentBottleneck({ row, hasPractice }: { row?: GroupTypeMasterySummary | null; hasPractice: boolean }) {
  return (
    <section className="min-w-0 space-y-2 rounded-lg border bg-surface p-4" aria-label="Dạng câu cần luyện">
      {row ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="destructive">Điểm nghẽn</Badge>
            <Badge variant={row.skill === "listening" ? "categoryBlue" : "categoryTeal"}>{SKILL_LABEL[row.skill]}</Badge>
          </div>
          <h2 className="text-base font-semibold">{practiceGroupLabel(row.groupType)}</h2>
          <p className="text-sm text-muted-foreground tabular-nums">Đúng {row.correctCount}/{row.totalQuestions} câu ({row.accuracyPct}%)</p>
          <Button variant="outline" size="sm" asChild>
            <Link href={practiceGroupHref(row.skill, row.groupType)}>Luyện lấp lỗ hổng ngay <IconArrowRight data-icon="inline-end" aria-hidden /></Link>
          </Button>
        </>
      ) : (
        <>
          <h2 className="text-base font-semibold">Luyện theo dạng câu</h2>
          <p className="text-sm text-muted-foreground">{hasPractice ? "Luyện thêm để xác định dạng câu cần cải thiện." : "Hoàn thành bài Listening hoặc Reading để biết nên ôn dạng câu nào."}</p>
          <Button variant="outline" size="sm" asChild><Link href="/student/practice">Chọn dạng câu</Link></Button>
        </>
      )}
    </section>
  )
}

export function StudentInsights({ analytics, isStudent }: { analytics: StudentProgressAnalytics; isStudent: boolean }) {
  const rows = analytics.groupTypeMatrix ?? []
  const writing = analytics.writingCriteriaAvg
  const pacing = analytics.pacingStats
  const speaking = analytics.speakingEvaluations ?? []

  return (
    <>
      {rows.length > 0 && (
        <section aria-label="Độ vững theo dạng câu hỏi" className="space-y-3">
          <h2 className="text-lg font-semibold">Độ vững theo dạng câu hỏi</h2>
          <div className="divide-y rounded-lg border bg-surface">
            {rows.map((row) => {
              const status = mastery[row.masteryStatus]
              return (
                <div key={`${row.skill}-${row.groupType}`} className="grid min-w-0 gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{practiceGroupLabel(row.groupType)}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{SKILL_LABEL[row.skill]} · {row.correctCount}/{row.totalQuestions} câu đúng</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <span className="text-sm font-semibold tracking-[-0.03em] tabular-nums">{row.accuracyPct}%</span>
                    {row.trendDelta != null && (
                      <span className="text-xs text-muted-foreground tabular-nums">{row.trendDelta > 0 ? "+" : ""}{row.trendDelta} điểm %</span>
                    )}
                  </div>
                  {isStudent && <Button className="justify-self-start" variant="outline" size="sm" asChild><Link href={practiceGroupHref(row.skill, row.groupType)}>Luyện dạng này</Link></Button>}
                </div>
              )
            })}
          </div>
        </section>
      )}
      {(writing || pacing) && (
        <div className="grid gap-4 md:grid-cols-2">
          {writing && (
            <section className="min-w-0 space-y-3 rounded-lg border bg-surface p-4">
              <h2 className="text-base font-semibold">Bốn tiêu chí Writing</h2>
              <dl className="grid grid-cols-4 divide-x border-y py-2">
                {([["TA / TR", writing.taOrTr], ["CC", writing.cc], ["LR", writing.lr], ["GRA", writing.gra]] as const).map(([label, score]) => (
                  <div key={label} className="px-2 first:pl-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold tracking-[-0.03em] tabular-nums">{formatBand(score)}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-muted-foreground">{writing.reviewCount} bài đã nhận nhận xét</p>
              <div className="flex flex-wrap gap-2">{writing.topErrorTags.map(({ tag, count }) => <Badge key={tag} variant="categoryOrange">{writingTagLabel(tag)} · {count}</Badge>)}</div>
            </section>
          )}
          {pacing && (
            <section className="min-w-0 space-y-3 rounded-lg border bg-surface p-4">
              <h2 className="text-base font-semibold">Nhịp làm bài</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">Thời gian mỗi câu đã trả lời</dt><dd className="font-semibold tabular-nums">{pacing.avgSecondsPerQuestion ?? "—"} giây</dd></div>
                <div><dt className="text-muted-foreground">Câu bỏ trống trung bình</dt><dd className="font-semibold tabular-nums">{pacing.avgBlankRatePct == null ? "—" : `${pacing.avgBlankRatePct}%`}</dd></div>
              </dl>
              <p className="text-xs text-muted-foreground">{pacing.rushingCount}/{pacing.sampleCount} bài có dấu hiệu nộp vội.</p>
            </section>
          )}
        </div>
      )}
      {speaking.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Nhật ký Speaking</h2>
          <div className="divide-y rounded-lg border bg-surface">
            {speaking.map((row) => (
              <article key={row.id} className="space-y-2 p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">{row.sessionLabel ?? "Đánh giá Speaking"}</h3>
                  <Badge variant="categoryCyan">Band {formatBand(row.overallBand)}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{[formatDateShort(row.evaluatedAt), row.topic, row.teacherName].filter(Boolean).join(" · ")}</p>
                {row.criteria && <p className="text-sm tabular-nums">FC {formatBand(row.criteria.fc)} · LR {formatBand(row.criteria.lr)} · GRA {formatBand(row.criteria.gra)} · P {formatBand(row.criteria.p)}</p>}
                {row.notes && <p className="whitespace-pre-wrap text-sm">{row.notes}</p>}
                {row.nextFocus && <p className="text-sm text-muted-foreground">Mục cần luyện tiếp · {row.nextFocus}</p>}
                {row.audioUrl && <Button variant="outline" size="sm" asChild><a href={row.audioUrl} target="_blank" rel="noreferrer">Nghe bản ghi</a></Button>}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
