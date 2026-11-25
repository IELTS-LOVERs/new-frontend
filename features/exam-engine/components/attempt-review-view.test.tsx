import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AttemptReviewView } from "./attempt-review-view"
import type { AttemptResult, AttemptReviewResponse } from "@/lib/api/types"

describe("AttemptReviewView", () => {
  afterEach(() => {
    cleanup()
  })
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

  it("renders all sample answers when detectedTask === 'both' and clears sticky header on reading", () => {
    const review: AttemptReviewResponse = {
      attemptId: "att-both",
      status: "submitted",
      showScore: true,
      exam: {
        id: "exam-both",
        title: "Full Writing & Reading",
        durationMinutes: 60,
        sections: [
          {
            id: "sec-w",
            skill: "writing",
            part: 1,
            title: "Writing Full",
            questionGroups: [
              {
                id: "grp-1",
                groupType: "writing_task_1",
                instructions: "Task 1 instructions",
                config: { sampleAnswer: "Sample answer for Task 1 chart." },
                questions: [{ id: "q-1", questionNumber: 1, prompt: "Chart" }],
              },
              {
                id: "grp-2",
                groupType: "writing_task_2",
                instructions: "Task 2 instructions",
                config: { sampleAnswer: "Sample answer for Task 2 essay." },
                questions: [{ id: "q-2", questionNumber: 2, prompt: "Essay" }],
              },
            ],
          },
          {
            id: "sec-r",
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            passageText: "Passage body",
            questionGroups: [],
          },
        ],
      },
      answers: [],
    }

    const result: AttemptResult = {
      attemptId: "att-both",
      status: "submitted",
      scores: {},
      details: [],
    }

    const { container } = render(
      <AttemptReviewView review={review} result={result} attemptId="att-both" />
    )

    expect(screen.getByText("Bài mẫu Task 1")).toBeTruthy()
    expect(screen.getByText("Sample answer for Task 1 chart.")).toBeTruthy()
    expect(screen.getByText("Bài mẫu Task 2")).toBeTruthy()
    expect(screen.getByText("Sample answer for Task 2 essay.")).toBeTruthy()

    const readingTab = screen.getByRole("button", { name: "Reading P1" })
    fireEvent.click(readingTab)
    expect(screen.getByText("Passage body")).toBeTruthy()
    const stickyCard = container.querySelector(".lg\\:top-18")
    expect(stickyCard).toBeTruthy()
  })
})
