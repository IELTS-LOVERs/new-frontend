"use client"

import { IconEye } from "@tabler/icons-react"
import { DetailSkeleton } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import { formatApiError } from "@/lib/api/error-messages"
import { isAttemptScoreHidden } from "@/lib/score-format"
import type { AttemptResult, AttemptReviewResponse, SkillType } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import type { ResultQuestionRow } from "./result-helpers"
import { ResultDetailTable } from "./result-detail-table"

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/50 p-1 w-fit">
        <button
          type="button"
          onClick={() => onChangeViewMode("review")}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
            viewMode === "review"
              ? "bg-background text-foreground font-semibold border border-border"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <IconEye size={14} />
          Xem lại bài làm
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode("details")}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
            viewMode === "details"
              ? "bg-background text-foreground font-semibold border border-border"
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
          <Card className="border-border">
            <CardContent className="p-6 text-center space-y-3">
              <p className="text-xs text-muted-foreground">
                {formatApiError(reviewError, "Không tải được nội dung coi lại bài làm.")}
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
          currentTab={currentTab}
          filter={filter}
          onSelectTab={onSelectTab}
          onSelectFilter={onSelectFilter}
        />
      )}
    </div>
  )
}
