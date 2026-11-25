import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { SubmitReviewDialog } from "./submit-review-dialog"
import type { CandidateExam } from "@/lib/api/types"

describe("SubmitReviewDialog", () => {
  afterEach(() => {
    cleanup()
  })

  it("F1-22: render section trùng skill+part với id rỗng ('') không gây cảnh báo duplicate key", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    const examWithEmptyIds: CandidateExam = {
      id: "exam-empty-sec-ids",
      title: "Duplicate Section Keys Test",
      durationMinutes: 60,
      kind: "practice",
      sections: [
        {
          id: "",
          skill: "reading",
          part: 1,
          title: "Reading 1A",
          questionGroups: [
            {
              id: "g1",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [{ id: "q1", questionNumber: 1, prompt: "Q1" }],
            },
          ],
        },
        {
          id: "",
          skill: "reading",
          part: 1,
          title: "Reading 1B",
          questionGroups: [
            {
              id: "g2",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [{ id: "q2", questionNumber: 2, prompt: "Q2" }],
            },
          ],
        },
      ],
    }

    render(
      <SubmitReviewDialog
        open
        onOpenChange={vi.fn()}
        exam={examWithEmptyIds}
        answers={{}}
        flagged={{}}
        onConfirm={vi.fn()}
        submitting={false}
      />
    )

    expect(screen.getByText("Xác nhận nộp bài thi")).toBeTruthy()
    expect(screen.getAllByText(/reading\s+· Part 1/i)).toHaveLength(2)

    const duplicateKeyWarnings = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(duplicateKeyWarnings).toHaveLength(0)

    consoleErrorSpy.mockRestore()
  })
})
