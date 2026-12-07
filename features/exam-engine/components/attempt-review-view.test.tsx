import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AttemptResult, AttemptReviewResponse, RichDoc } from "@/lib/api/types"
import { AttemptReviewView } from "./attempt-review-view"

vi.mock("@/features/exam-engine/components/group-renderer", () => ({
  GroupRenderer: ({ group }: { group: { id: string } }) => (
    <div data-testid={`group-${group.id}`} />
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

function buildFixtures(opts: {
  showScore: boolean
  explanation?: string | null
  explanationDoc?: RichDoc | null
  passageDoc?: RichDoc | null
}): { review: AttemptReviewResponse; result: AttemptResult } {
  const review: AttemptReviewResponse = {
    attemptId: "att-review-1",
    status: "submitted",
    showScore: opts.showScore,
    richMedia: {
      "507f1f77bcf86cd799439033": "https://cdn.example.com/passage-diagram.png",
      "507f1f77bcf86cd799439044": "https://cdn.example.com/exp-diagram.png",
    },
    exam: {
      id: "exam-1",
      title: "Reading Review Test",
      kind: "practice",
      durationMinutes: 30,
      sections: [
        {
          id: "sec-1",
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          instructions: "Answer questions 1–2.",
          passageText: "Fallback passage",
          passageDoc: opts.passageDoc ?? null,
          questionGroups: [
            {
              id: "grp-1",
              groupType: "true_false_not_given",
              instructions: "Choose TRUE, FALSE or NOT GIVEN.",
              config: {},
              questions: [
                {
                  id: "q1",
                  questionNumber: 1,
                  prompt: "Statement 1",
                },
              ],
            },
          ],
        },
      ],
    },
    answers: [{ questionId: "q1", value: "TRUE" }],
  }

  const result: AttemptResult = {
    attemptId: "att-review-1",
    examId: "exam-1",
    status: "submitted",
    showScore: opts.showScore,
    scores: opts.showScore ? { readingRaw: 1, overallBand: 6.0 } : {},
    details: [
      {
        questionId: "q1",
        questionNumber: 1,
        skill: "reading",
        groupType: "true_false_not_given",
        studentAnswer: "TRUE",
        acceptedAnswers: opts.showScore ? ["TRUE"] : [],
        isCorrect: opts.showScore,
        explanation: opts.explanation ?? null,
        explanationDoc: opts.explanationDoc ?? null,
      },
    ],
  }

  return { review, result }
}

describe("AttemptReviewView richMedia & explanationDoc", () => {
  it("renders passageDoc and explanationDoc via RichDocView with review.richMedia when showScore=true", () => {
    const passageDoc: RichDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Passage body text." }] },
        {
          type: "image",
          attrs: { mediaId: "507f1f77bcf86cd799439033", alt: "Sơ đồ bài đọc" },
        },
      ],
    }
    const explanationDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    { type: "text", text: "Giải thích: ", marks: [{ type: "bold" }] },
                    { type: "text", text: "Đoạn 1 nêu rõ thông tin này." },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "image",
          attrs: { mediaId: "507f1f77bcf86cd799439044", alt: "Ảnh giải thích" },
        },
      ],
    }

    const { review, result } = buildFixtures({
      showScore: true,
      passageDoc,
      explanationDoc,
      explanation: "Legacy explanation should not duplicate",
    })

    render(
      <AttemptReviewView review={review} result={result} attemptId="att-review-1" />
    )

    const passageImg = screen.getByAltText("Sơ đồ bài đọc") as HTMLImageElement
    expect(passageImg.getAttribute("src")).toBe(
      "https://cdn.example.com/passage-diagram.png"
    )

    expect(screen.getByText("Đoạn 1 nêu rõ thông tin này.")).toBeTruthy()
    const expImg = screen.getByAltText("Ảnh giải thích") as HTMLImageElement
    expect(expImg.getAttribute("src")).toBe("https://cdn.example.com/exp-diagram.png")
    expect(screen.queryByText("Legacy explanation should not duplicate")).toBeNull()
  })

  it("renders legacy string explanation with whitespace-pre-line when explanationDoc is missing", () => {
    const { review, result } = buildFixtures({
      showScore: true,
      explanation: "Giải thích dòng 1.\nTừ khóa dòng 2.",
      explanationDoc: null,
    })

    render(
      <AttemptReviewView review={review} result={result} attemptId="att-review-1" />
    )

    const expEl = screen.getByText(/Giải thích dòng 1\./)
    expect(expEl.className).toContain("whitespace-pre-line")
  })

  it("masks explanationDoc and explanation when showScore=false (isScoreHidden)", () => {
    const explanationDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Nội dung giải thích bị ẩn" }],
        },
      ],
    }

    const { review, result } = buildFixtures({
      showScore: false,
      explanationDoc,
      explanation: "Hidden plain explanation",
    })

    render(
      <AttemptReviewView review={review} result={result} attemptId="att-review-1" />
    )

    expect(screen.queryByText("Nội dung giải thích bị ẩn")).toBeNull()
    expect(screen.queryByText("Hidden plain explanation")).toBeNull()
  })
})
