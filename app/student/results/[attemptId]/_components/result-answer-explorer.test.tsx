import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AttemptResult, AttemptReviewResponse, SkillType } from "@/lib/api/types"
import type { ResultQuestionRow } from "./result-helpers"
import { ResultAnswerExplorer } from "./result-answer-explorer"

vi.mock("@/features/exam-engine/components/attempt-review-view", () => ({
  AttemptReviewView: ({ attemptId }: { attemptId: string }) => (
    <div data-testid="attempt-review-view">AttemptReviewView:{attemptId}</div>
  ),
}))

afterEach(() => {
  cleanup()
})

const sampleResult: AttemptResult = {
  attemptId: "att-1",
  examId: "exam-1",
  examTitle: "Cambridge 18 Test 1",
  examDurationMinutes: 40,
  examKind: "mock",
  status: "submitted",
  scores: { listeningBand: 7.5, overallBand: 7.5 },
  details: [
    {
      questionId: "q1",
      questionNumber: 1,
      skill: "listening",
      groupType: "gap_fill",
      prompt: "The library opens at 9am.",
      studentAnswer: "9am",
      acceptedAnswers: ["9am"],
      isCorrect: true,
    },
  ],
}

const sampleRowsBySkill: Record<SkillType, ResultQuestionRow[]> = {
  listening: [
    {
      questionId: "q1",
      order: 1,
      prompt: "The library opens at 9am.",
      groupType: "gap_fill",
      detail: sampleResult.details[0],
    },
  ],
  reading: [],
  writing: [],
  speaking: [],
}

const sampleReviewData: AttemptReviewResponse = {
  attemptId: "att-1",
  status: "submitted",
  showScore: true,
  exam: {
    id: "exam-1",
    title: "Cambridge 18 Test 1",
    kind: "mock",
    durationMinutes: 40,
    sections: [],
  },
  answers: [],
}

describe("ResultAnswerExplorer", () => {
  it("renders AttemptReviewView in 'review' mode and switches to 'details' mode on click", () => {
    const onChangeViewMode = vi.fn()
    const onSelectTab = vi.fn()
    const onSelectFilter = vi.fn()
    const onRefetchReview = vi.fn()

    const { rerender } = render(
      <ResultAnswerExplorer
        attemptId="att-1"
        result={sampleResult}
        viewMode="review"
        onChangeViewMode={onChangeViewMode}
        reviewData={sampleReviewData}
        isReviewLoading={false}
        isReviewError={false}
        reviewError={null}
        onRefetchReview={onRefetchReview}
        rowsBySkill={sampleRowsBySkill}
        availableSkills={["listening"]}
        hasWritingSection={false}
        currentTab="listening"
        filter="all"
        onSelectTab={onSelectTab}
        onSelectFilter={onSelectFilter}
      />
    )

    expect(screen.getByTestId("attempt-review-view")).toBeTruthy()
    expect(screen.queryByText("Chi tiết đáp án & giải thích từng câu hỏi")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Bảng chi tiết đáp án" }))
    expect(onChangeViewMode).toHaveBeenCalledWith("details")

    rerender(
      <ResultAnswerExplorer
        attemptId="att-1"
        result={sampleResult}
        viewMode="details"
        onChangeViewMode={onChangeViewMode}
        reviewData={sampleReviewData}
        isReviewLoading={false}
        isReviewError={false}
        reviewError={null}
        onRefetchReview={onRefetchReview}
        rowsBySkill={sampleRowsBySkill}
        availableSkills={["listening"]}
        hasWritingSection={false}
        currentTab="listening"
        filter="all"
        onSelectTab={onSelectTab}
        onSelectFilter={onSelectFilter}
      />
    )

    expect(screen.queryByTestId("attempt-review-view")).toBeNull()
    expect(screen.getByText("Chi tiết đáp án & giải thích từng câu hỏi")).toBeTruthy()
    expect(screen.getByText("Câu 1")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Xem lại bài làm/ }))
    expect(onChangeViewMode).toHaveBeenCalledWith("review")
  })

  it("shows error retry card when review fails to load", () => {
    const onRefetchReview = vi.fn()

    render(
      <ResultAnswerExplorer
        attemptId="att-1"
        result={sampleResult}
        viewMode="review"
        onChangeViewMode={vi.fn()}
        reviewData={undefined}
        isReviewLoading={false}
        isReviewError={true}
        reviewError={new Error("boom")}
        onRefetchReview={onRefetchReview}
        rowsBySkill={sampleRowsBySkill}
        availableSkills={["listening"]}
        hasWritingSection={false}
        currentTab="listening"
        filter="all"
        onSelectTab={vi.fn()}
        onSelectFilter={vi.fn()}
      />
    )

    expect(screen.getByText("Không tải được nội dung coi lại bài làm.")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(onRefetchReview).toHaveBeenCalledTimes(1)
  })
})
