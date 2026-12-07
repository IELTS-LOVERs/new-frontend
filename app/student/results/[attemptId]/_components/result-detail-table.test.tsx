import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { RichDoc, SkillType } from "@/lib/api/types"
import { ResultDetailTable } from "./result-detail-table"
import type { ResultQuestionRow } from "./result-helpers"

vi.mock("@/features/exam-engine/components/exam-media", () => ({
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

function makeRows(overrideDetail: Partial<NonNullable<ResultQuestionRow["detail"]>>): Record<SkillType, ResultQuestionRow[]> {
  return {
    listening: [],
    reading: [
      {
        questionId: "q1",
        order: 1,
        prompt: "Microforests grow fast.",
        groupType: "true_false_not_given",
        detail: {
          questionId: "q1",
          questionNumber: 1,
          skill: "reading",
          groupType: "true_false_not_given",
          studentAnswer: "TRUE",
          acceptedAnswers: ["TRUE"],
          isCorrect: true,
          ...overrideDetail,
        },
      },
    ],
    writing: [],
    speaking: [],
  }
}

describe("ResultDetailTable explanationDoc & explanation fallback", () => {
  it("renders explanationDoc via RichDocView with richMedia when isScoreHidden=false", () => {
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
                    { type: "text", text: "Trích dẫn: ", marks: [{ type: "bold" }] },
                    { type: "text", text: "saplings grow up to ten times faster." },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439022",
            alt: "Ảnh minh họa đáp án câu 1",
          },
        },
      ],
    }

    render(
      <ResultDetailTable
        rowsBySkill={makeRows({
          explanationDoc,
          explanation: "Legacy explanation should be superseded",
        })}
        availableSkills={["reading"]}
        hasWritingSection={false}
        isScoreHidden={false}
        richMedia={{
          "507f1f77bcf86cd799439022": "https://cdn.example.com/exp-1.png",
        }}
        currentTab="reading"
        filter="all"
        onSelectTab={vi.fn()}
        onSelectFilter={vi.fn()}
      />
    )

    expect(screen.getByText("Trích dẫn:").tagName).toBe("STRONG")
    expect(screen.getByText("saplings grow up to ten times faster.")).toBeTruthy()
    const img = screen.getByAltText("Ảnh minh họa đáp án câu 1") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/exp-1.png")
    expect(screen.queryByText("Legacy explanation should be superseded")).toBeNull()
  })

  it("renders legacy string explanation with whitespace-pre-line when explanationDoc is absent", () => {
    render(
      <ResultDetailTable
        rowsBySkill={makeRows({
          explanation: "Giải thích dòng 1.\nTrích dẫn dòng 2.",
        })}
        availableSkills={["reading"]}
        hasWritingSection={false}
        isScoreHidden={false}
        currentTab="reading"
        filter="all"
        onSelectTab={vi.fn()}
        onSelectFilter={vi.fn()}
      />
    )

    const expEl = screen.getByText(/Giải thích dòng 1\./)
    expect(expEl.className).toContain("whitespace-pre-line")
  })

  it("masks explanationDoc when isScoreHidden=true", () => {
    const explanationDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Đáp án bí mật không được lộ" }],
        },
      ],
    }

    render(
      <ResultDetailTable
        rowsBySkill={makeRows({
          explanationDoc,
          explanation: "Secret fallback",
        })}
        availableSkills={["reading"]}
        hasWritingSection={false}
        isScoreHidden={true}
        currentTab="reading"
        filter="all"
        onSelectTab={vi.fn()}
        onSelectFilter={vi.fn()}
      />
    )

    expect(screen.queryByText("Đáp án bí mật không được lộ")).toBeNull()
    expect(screen.queryByText("Secret fallback")).toBeNull()
  })
})
