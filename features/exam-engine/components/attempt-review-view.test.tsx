import * as React from "react"
import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { AttemptReviewView } from "./attempt-review-view"
import type { AttemptResult, AttemptReviewResponse } from "@/lib/api/types"

describe("AttemptReviewView", () => {
  it("nhận diện writing_task_2 đặt ở section.part = 1 và ánh xạ đúng writingReview.task2", () => {
    const review: AttemptReviewResponse = {
      attemptId: "att-w2",
      status: "submitted",
      showScore: true,
      exam: {
        id: "exam-w2",
        title: "Standalone Writing Task 2",
        durationMinutes: 40,
        sections: [
          {
            id: "sec-w2",
            skill: "writing",
            part: 1,
            title: "Essay Practice",
            questionGroups: [
              {
                id: "grp-w2",
                groupType: "writing_task_2",
                instructions: "Write at least 250 words.",
                config: {},
                questions: [
                  {
                    id: "q-w2",
                    questionNumber: 1,
                    prompt: "Some people think technology isolates individuals.",
                  },
                ],
              },
            ],
          },
        ],
      },
      answers: [
        {
          questionId: "q-w2",
          value: "This essay argues that technology connects communities effectively.",
        },
      ],
    }

    const result: AttemptResult = {
      attemptId: "att-w2",
      status: "submitted",
      scores: {
        writingBand: 7.5,
        writingTask2Band: 7.5,
        overallBand: 7.5,
      },
      writingReview: {
        id: "rev-1",
        attemptId: "att-w2",
        task1: { score: 5.5, comment: "Task 1 comment (should not appear)" },
        task2: { score: 7.5, comment: "Clear thesis and strong cohesion." },
        overallWritingScore: 7.5,
        generalFeedback: "Well done.",
        createdAt: "2026-11-25T10:00:00Z",
        updatedAt: "2026-11-25T10:00:00Z",
      },
      details: [],
    }

    render(<AttemptReviewView review={review} result={result} attemptId="att-w2" />)

    expect(screen.getByRole("button", { name: "Writing Task 2" })).toBeTruthy()
    expect(screen.getByText("Task 2: 7.5")).toBeTruthy()
    expect(screen.getByText("Clear thesis and strong cohesion.")).toBeTruthy()
    expect(screen.queryByText("Task 1 comment (should not appear)")).toBeNull()
  })
})
