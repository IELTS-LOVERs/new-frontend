"use client"

import { IconEye } from "@tabler/icons-react"
import { DetailSkeleton } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import { formatApiError } from "@/lib/api/error-messages"
import type { AttemptResult, AttemptReviewResponse, SkillType } from "@/lib/api/types"
import { isAttemptScoreHidden } from "@/lib/score-format"
import { cn } from "@/lib/utils"
import { ResultDetailTable } from "./result-detail-table"
import type { ResultQuestionRow } from "./result-helpers"

export interface ResultAnswerExplorerProps {
  attemptId: string
  result: AttemptResult
  viewMode: string
  onChangeViewMode: (mode: string) => void
  reviewData: AttemptReviewResponse | undefined
  isReviewLoading: boolean
  isReviewError: boolean
  reviewError: unknown
  onRefetchReview: () => void
  rowsBySkill: Record<SkillType, ResultQuestionRow[]>
  availableSkills: SkillType[]
  hasWritingSection: boolean
  isScoreHidden?: boolean
  currentTab: SkillType
  filter: string
  onSelectTab: (tab: SkillType) => void
  onSelectFilter: (filter: string | null) => void
}

export function ResultAnswerExplorer({
  attemptId,
  result,
  viewMode,
  onChangeViewMode,
  reviewData,
  isReviewLoading,
  isReviewError,
  reviewError,
  onRefetchReview,
  rowsBySkill,
  availableSkills,
  hasWritingSection,
  isScoreHidden: isScoreHiddenProp,
  currentTab,
  filter,
  onSelectTab,
  onSelectFilter,
}: ResultAnswerExplorerProps) {
  const isScoreHidden = isScoreHiddenProp ?? isAttemptScoreHidden(result)

  return (
    <div id="answer-explorer" className="flex flex-col gap-4 scroll-mt-16">
      <div className="flex w-fit flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-subtle p-1">
        <button
          type="button"
          onClick={() => onChangeViewMode("review")}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            viewMode === "review"
              ? "border border-border bg-surface font-semibold text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <IconEye size={14} aria-hidden />
          Xem lại bài làm
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode("details")}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            viewMode === "details"
              ? "border border-border bg-surface font-semibold text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Bảng chi tiết đáp án
        </button>
      </div>

      {viewMode === "review" ? (
        isReviewLoading ? (
          <DetailSkeleton variant="result" />
        ) : isReviewError || !reviewData ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-4 text-center">
              <p className="text-xs text-muted-foreground">
                {formatApiError(
                  reviewError,
                  "Không tải được nội dung coi lại bài làm."
                )}
              </p>
              <Button size="sm" variant="outline" onClick={onRefetchReview}>
                Thử lại
              </Button>
            </CardContent>
          </Card>
        ) : (
          <AttemptReviewView
            review={reviewData}
            result={result}
            attemptId={attemptId}
          />
        )
      ) : (
        <ResultDetailTable
          rowsBySkill={rowsBySkill}
          availableSkills={availableSkills}
          hasWritingSection={hasWritingSection}
          isScoreHidden={isScoreHidden}
          richMedia={result.richMedia}
          currentTab={currentTab}
          filter={filter}
          onSelectTab={onSelectTab}
          onSelectFilter={onSelectFilter}
        />
      )}
    </div>
  )
}
