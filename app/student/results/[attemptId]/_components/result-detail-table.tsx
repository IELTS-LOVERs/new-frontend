"use client"

import { IconCircleCheck, IconCircleX } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { cn } from "@/lib/utils"
import type { SkillType } from "@/lib/api/types"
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
  currentTab,
  filter,
  onSelectTab,
  onSelectFilter,
}: ResultDetailTableProps) {
  const currentRows = rowsBySkill[currentTab]
  const effectiveFilter =
    isScoreHidden && (filter === "correct" || filter === "wrong")
      ? "all"
      : filter
  const filteredRows = applyResultFilter(currentRows, effectiveFilter)
  const visibleFilters = isScoreHidden
    ? FILTERS.filter((f) => f.value === "all" || f.value === "blank")
    : FILTERS

  return (
    <div className="space-y-3">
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
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-muted/60 p-1 w-fit">
        {TABS.map((t) => {
          const rows = rowsBySkill[t.id]
          if (t.id === "writing" && !hasWritingSection && rows.length === 0) {
            return null
          }
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTab(t.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                currentTab === t.id
                  ? "bg-background text-foreground font-semibold border border-border"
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
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                effectiveFilter === f.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
              {f.value !== "all" && ` (${countRowsForFilter(currentRows, f.value)})`}
            </button>
          ))}
        </div>
      )}

      {/* Question rows */}
      <div className="rounded-xl border border-border divide-y divide-border bg-card overflow-hidden">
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

            return (
              <div
                key={row.questionId}
                className="p-4 sm:p-5 space-y-2 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-xs sm:text-sm text-foreground shrink-0">
                      Câu {row.order}
                    </span>
                    {row.groupType && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium border-border/80"
                      >
                        {QUESTION_GROUP_TYPE_LABEL[
                          row.groupType as keyof typeof QUESTION_GROUP_TYPE_LABEL
                        ] ?? row.groupType}
                      </Badge>
                    )}
                    {isScoreHidden ? (
                      isBlank ? (
                        <Badge variant="secondary" withDot className="text-[11px]">
                          Bỏ trống
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-[11px] text-muted-foreground"
                        >
                          Đã ẩn kết quả
                        </Badge>
                      )
                    ) : isWritingRow ? (
                      <Badge variant="secondary" withDot className="text-[11px]">
                        Giáo viên chấm
                      </Badge>
                    ) : isBlank ? (
                      <Badge variant="secondary" withDot className="text-[11px]">
                        Bỏ trống
                      </Badge>
                    ) : isCorrect ? (
                      <Badge variant="success" withDot className="text-[11px]">
                        <IconCircleCheck size={11} className="mr-0.5" />
                        Chính xác
                      </Badge>
                    ) : (
                      <Badge variant="destructive" withDot className="text-[11px]">
                        <IconCircleX size={11} className="mr-0.5" />
                        Chưa chính xác
                      </Badge>
                    )}
                  </div>
                </div>

                {/* F1-35: RichText may emit block elements — keep <div> wrapper, never <p> */}
                {row.groupInstructions && (
                  <div className="text-[11px] font-medium text-muted-foreground italic">
                    <RichText text={row.groupInstructions} />
                  </div>
                )}

                {row.prompt && row.prompt !== row.questionId && (
                  <div className="text-xs sm:text-sm text-foreground leading-relaxed">
                    <RichText text={row.prompt} />
                  </div>
                )}

                {d && !isWritingRow && (
                  <div
                    className={cn(
                      "grid grid-cols-1 gap-2 text-xs pt-0.5",
                      !isScoreHidden && "sm:grid-cols-2"
                    )}
                  >
                    <div>
                      <span className="text-muted-foreground">
                        Đáp án của bạn:{" "}
                      </span>
                      <span
                        className={cn(
                          "font-mono font-medium",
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
                        <span className="font-mono font-medium text-[var(--success)]">
                          {d.acceptedAnswers.length > 0
                            ? d.acceptedAnswers.join(" / ")
                            : "—"}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {!isScoreHidden && d?.explanation && (
                  <div className="rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground mt-1.5">
                    <span className="font-medium text-foreground">
                      Giải thích:{" "}
                    </span>
                    {d.explanation}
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
