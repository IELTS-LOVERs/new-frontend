import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AttemptResult, AttemptReviewResponse, RichDoc } from "@/lib/api/types"
import { AttemptReviewView } from "./attempt-review-view"

vi.mock("@/features/exam-engine/components/group-renderer", () => ({
  GroupRenderer: ({
    group,
    richMedia,
  }: {
    group: { id: string }
    richMedia?: Record<string, string>
  }) => (
    <div
      data-testid={`group-${group.id}`}
      data-has-passage-media={richMedia?.["507f1f77bcf86cd799439033"] ? "true" : "false"}
    />
  ),
}))

vi.mock("@/features/exam-engine/components/exam-media", () => ({
  MediaImages: () => null,
  ExamImage: ({
    src,
    alt,
    className,
  }: {
    src: string
    alt: string
    className?: string
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}))

afterEach(() => {
  cleanup()
})

describe("Phase 2 Challenger — AttemptReviewView richMedia merge regression", () => {
  it("renders BOTH exam.richMedia (passageDoc/promptDoc) AND review.richMedia (explanationDoc) simultaneously when showScore=true", () => {
    const passageDoc: RichDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Reading passage text." }] },
        {
          type: "image",
          attrs: { mediaId: "507f1f77bcf86cd799439033", alt: "Passage figure" },
        },
      ],
    }

    const explanationDoc: RichDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Explanation text." }] },
        {
          type: "image",
          attrs: { mediaId: "507f1f77bcf86cd799439044", alt: "Explanation figure" },
        },
      ],
    }

    // Matches actual backend getAttemptReview() output:
    // - review.exam.richMedia holds candidate-visible doc images (passageDoc / promptDoc)
    // - review.richMedia holds post-submit doc images (explanationDoc / solutionNotesDoc)
    const review: AttemptReviewResponse = {
      attemptId: "att-merge-1",
      status: "submitted",
      showScore: true,
      richMedia: {
        "507f1f77bcf86cd799439044": "https://cdn.example.com/exp-figure.png",
      },
      exam: {
        id: "exam-merge-1",
        title: "Merge RichMedia Exam",
        kind: "practice",
        durationMinutes: 30,
        richMedia: {
          "507f1f77bcf86cd799439033": "https://cdn.example.com/passage-figure.png",
        },
        sections: [
          {
            id: "sec-1",
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            passageDoc,
            questionGroups: [
              {
                id: "grp-1",
                groupType: "true_false_not_given",
                instructions: "Read",
                config: {},
                questions: [{ id: "q1", questionNumber: 1, prompt: "Q1" }],
              },
            ],
          },
        ],
      },
      answers: [{ questionId: "q1", value: "TRUE" }],
    }

    const result: AttemptResult = {
      attemptId: "att-merge-1",
      examId: "exam-merge-1",
      status: "submitted",
      showScore: true,
      scores: { readingRaw: 1 },
      details: [
        {
          questionId: "q1",
          questionNumber: 1,
          skill: "reading",
          groupType: "true_false_not_given",
          studentAnswer: "TRUE",
          acceptedAnswers: ["TRUE"],
          isCorrect: true,
          explanationDoc,
        },
      ],
    }

    render(<AttemptReviewView review={review} result={result} attemptId="att-merge-1" />)

    const passageImg = screen.getByAltText("Passage figure") as HTMLImageElement
    expect(passageImg.getAttribute("src")).toBe("https://cdn.example.com/passage-figure.png")

    const expImg = screen.getByAltText("Explanation figure") as HTMLImageElement
    expect(expImg.getAttribute("src")).toBe("https://cdn.example.com/exp-figure.png")
  })
})
