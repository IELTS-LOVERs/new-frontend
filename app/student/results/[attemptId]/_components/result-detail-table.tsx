"use client"

import { IconCircleCheck, IconCircleX } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import type { SkillType } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  FILTERS,
  TABS,
  applyResultFilter,
  countRowsForFilter,
  type ResultQuestionRow,
} from "./result-helpers"

export interface ResultDetailTableProps {
  rowsBySkill: Record<SkillType, ResultQuestionRow[]>
  availableSkills: SkillType[]
  hasWritingSection: boolean
  isScoreHidden?: boolean
  richMedia?: Record<string, string>
  currentTab: SkillType
  filter: string
  onSelectTab: (tab: SkillType) => void
  onSelectFilter: (filter: string | null) => void
}

export function ResultDetailTable({
  rowsBySkill,
  availableSkills,
  hasWritingSection,
  isScoreHidden = false,
  richMedia,
  currentTab,
  filter,
  onSelectTab,
  onSelectFilter,
}: ResultDetailTableProps) {
  const currentRows = rowsBySkill[currentTab]
  const effectiveFilter =
    isScoreHidden &&
    (filter === "correct" || filter === "wrong" || filter === "wrong_or_blank")
      ? "all"
      : filter
  const filteredRows = applyResultFilter(currentRows, effectiveFilter)
  const visibleFilters = isScoreHidden
    ? FILTERS.filter((f) => f.value === "all" || f.value === "blank")
    : FILTERS

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="font-heading text-base font-semibold text-foreground">
          {isScoreHidden
            ? "Chi tiết câu trả lời của bạn"
            : "Chi tiết đáp án & giải thích từng câu hỏi"}
        </h2>
        <p className="text-xs text-muted-foreground">
          {isScoreHidden
            ? "Giáo viên đã tắt chế độ hiện đáp án sau khi nộp bài. Bạn chỉ xem được câu trả lời đã nhập."
            : "Đối chiếu câu trả lời của bạn với đáp án chuẩn"}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex w-fit flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-subtle p-1">
        {TABS.map((t) => {
          const rows = rowsBySkill[t.id]
          if (t.id === "writing" && !hasWritingSection && rows.length === 0) {
            return null
          }
          if (t.id === "speaking" && rows.length === 0) {
            return null
          }
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTab(t.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums",
                currentTab === t.id
                  ? "border border-border bg-surface font-semibold text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label} ({rows.length})
            </button>
          )
        })}
      </div>

      {/* Filter */}
      {!(availableSkills.length === 1 && availableSkills[0] === "writing") && (
        <div className="flex flex-wrap items-center gap-2">
          {visibleFilters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => onSelectFilter(f.value === "all" ? null : f.value)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums",
                effectiveFilter === f.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
              {f.value !== "all" && ` (${countRowsForFilter(currentRows, f.value)})`}
            </button>
          ))}
        </div>
      )}

      {/* Question rows */}
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
        {filteredRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Không có câu hỏi nào ở mục này.
          </p>
        ) : (
          filteredRows.map((row) => {
            const d = row.detail
            const isBlank = !d || !d.studentAnswer || d.studentAnswer.trim() === ""
            const isCorrect = d?.isCorrect ?? false
            const isWritingRow =
              d?.skill === "writing" || !!row.groupType?.startsWith("writing_")
            const isSpeakingRow =
              d?.skill === "speaking" || !!row.groupType?.startsWith("speaking_")
            const isOpenEndedRow = isWritingRow || isSpeakingRow

            return (
              <div
                key={row.questionId}
                className="flex flex-col gap-2 p-4 transition-colors hover:bg-item-hover/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="shrink-0 text-xs font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-sm">
                      Câu {row.order}
                    </span>
                    {row.groupType && (
                      <Badge variant="outline" className="text-[11px] font-medium">
                        {QUESTION_GROUP_TYPE_LABEL[
                          row.groupType as keyof typeof QUESTION_GROUP_TYPE_LABEL
                        ] ?? row.groupType}
                      </Badge>
                    )}
                    {isScoreHidden ? (
                      isBlank ? (
                        <Badge variant="secondary" withDot>
                          Bỏ trống
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Đã ẩn kết quả
                        </Badge>
                      )
                    ) : isOpenEndedRow ? (
                      <Badge variant="secondary" withDot>
                        {isSpeakingRow ? "Bài nói Speaking" : "Giáo viên chấm"}
                      </Badge>
                    ) : isBlank ? (
                      <Badge variant="secondary" withDot>
                        Bỏ trống
                      </Badge>
                    ) : isCorrect ? (
                      <Badge variant="success" withDot>
                        <IconCircleCheck aria-hidden />
                        Chính xác
                      </Badge>
                    ) : (
                      <Badge variant="destructive" withDot>
                        <IconCircleX aria-hidden />
                        Chưa chính xác
                      </Badge>
                    )}
                  </div>
                </div>

                {/* RichText may emit block elements — keep <div> wrapper, never <p> */}
                {row.groupInstructions && (
                  <div className="text-[11px] font-medium text-muted-foreground italic">
                    <RichText text={row.groupInstructions} />
                  </div>
                )}

                {row.prompt && row.prompt !== row.questionId && (
                  <div className="text-xs leading-relaxed text-foreground sm:text-sm">
                    <RichText text={row.prompt} />
                  </div>
                )}

                {d && !isOpenEndedRow && (
                  <div
                    className={cn(
                      "grid grid-cols-1 gap-2 pt-0.5 text-xs",
                      !isScoreHidden && "sm:grid-cols-2"
                    )}
                  >
                    <div>
                      <span className="text-muted-foreground">
                        Đáp án của bạn:{" "}
                      </span>
                      <span
                        className={cn(
                          "font-medium",
                          isBlank
                            ? "text-muted-foreground"
                            : isScoreHidden
                              ? "text-foreground"
                              : isCorrect
                                ? "text-[var(--success)]"
                                : "text-destructive"
                        )}
                      >
                        {isBlank ? "(Để trống)" : d.studentAnswer}
                      </span>
                    </div>
                    {!isScoreHidden && (
                      <div>
                        <span className="text-muted-foreground">
                          Đáp án chấp nhận:{" "}
                        </span>
                        <span className="font-medium text-[var(--success)]">
                          {d.acceptedAnswers.length > 0
                            ? d.acceptedAnswers.join(" / ")
                            : "—"}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {!isScoreHidden && (d?.explanationDoc || d?.explanation) && (
                  <div className="mt-1 flex flex-col gap-1 rounded-md border border-border bg-bg-subtle/60 p-2.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Giải thích:
                    </span>
                    {d.explanationDoc ? (
                      <RichDocView
                        doc={d.explanationDoc}
                        richMedia={richMedia}
                        className="text-xs leading-relaxed text-muted-foreground"
                      />
                    ) : (
                      <div className="whitespace-pre-line leading-relaxed">
                        {d.explanation}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
