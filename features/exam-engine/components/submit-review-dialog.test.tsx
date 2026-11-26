import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { SubmitReviewDialog } from "./submit-review-dialog"
import type { CandidateExam } from "@/lib/api/types"

const simpleExam: CandidateExam = {
  id: "exam-simple",
  title: "Simple Exam",
  durationMinutes: 60,
  kind: "practice",
  sections: [
    {
      id: "sec-1",
      skill: "reading",
      part: 1,
      title: "Reading 1",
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
  ],
}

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

    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Xác nhận nộp bài thi")).toBeTruthy()
    expect(screen.getAllByText(/reading\s+· Part 1/i)).toHaveLength(2)

    const duplicateKeyWarnings = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(duplicateKeyWarnings).toHaveLength(0)

    consoleErrorSpy.mockRestore()
  })

  it("khóa nút Hủy/Nộp bài và chặn Escape khi submitting=true, đồng thời hoạt động bình thường khi submitting=false", () => {
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    const { rerender } = render(
      <SubmitReviewDialog
        open
        onOpenChange={onOpenChange}
        exam={simpleExam}
        answers={{}}
        flagged={{}}
        onConfirm={onConfirm}
        submitting
      />
    )

    const dialog = screen.getByRole("alertdialog")
    const cancelBtn = screen.getByRole("button", {
      name: "Quay lại làm tiếp",
    }) as HTMLButtonElement
    const submitBtn = screen.getByRole("button", {
      name: "Đang nộp…",
    }) as HTMLButtonElement

    expect(cancelBtn.disabled).toBe(true)
    expect(submitBtn.disabled).toBe(true)

    fireEvent.keyDown(dialog, { key: "Escape" })
    fireEvent.click(cancelBtn)
    fireEvent.click(submitBtn)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()

    rerender(
      <SubmitReviewDialog
        open
        onOpenChange={onOpenChange}
        exam={simpleExam}
        answers={{}}
        flagged={{}}
        onConfirm={onConfirm}
        submitting={false}
      />
    )

    const activeCancel = screen.getByRole("button", {
      name: "Quay lại làm tiếp",
    }) as HTMLButtonElement
    const activeSubmit = screen.getByRole("button", {
      name: "Nộp bài ngay",
    }) as HTMLButtonElement
    expect(activeCancel.disabled).toBe(false)
    expect(activeSubmit.disabled).toBe(false)

    fireEvent.click(activeSubmit)
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(activeCancel)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("bấm 'Nộp bài ngay' không tự đóng AlertDialog khi parent giữ open=true và chuyển submitting=true", () => {
    const onOpenChange = vi.fn()
    const onConfirmSpy = vi.fn()

    function ControlledSubmitHost() {
      const [open] = React.useState(true)
      const [submitting, setSubmitting] = React.useState(false)
      return (
        <SubmitReviewDialog
          open={open}
          onOpenChange={onOpenChange}
          exam={simpleExam}
          answers={{}}
          flagged={{}}
          submitting={submitting}
          onConfirm={() => {
            onConfirmSpy()
            setSubmitting(true)
          }}
        />
      )
    }

    render(<ControlledSubmitHost />)

    const submitBtn = screen.getByRole("button", { name: "Nộp bài ngay" })
    fireEvent.click(submitBtn)

    expect(onConfirmSpy).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()

    const dialog = screen.getByRole("alertdialog")
    expect(dialog).toBeTruthy()

    const pendingSubmitBtn = screen.getByRole("button", {
      name: "Đang nộp…",
    }) as HTMLButtonElement
    const cancelBtn = screen.getByRole("button", {
      name: "Quay lại làm tiếp",
    }) as HTMLButtonElement
    expect(pendingSubmitBtn.disabled).toBe(true)
    expect(cancelBtn.disabled).toBe(true)

    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })
})
