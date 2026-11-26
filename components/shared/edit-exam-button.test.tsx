import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { EditExamButton } from "./edit-exam-button"

const mockPush = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

describe("EditExamButton", () => {
  beforeEach(() => {
    mockPush.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders default label and navigates to the exam editor on click", () => {
    render(<EditExamButton examId="exam-123" />)

    const button = screen.getByRole("button", { name: "Sửa" })
    fireEvent.click(button)
    expect(mockPush).toHaveBeenCalledWith("/teacher/exams/exam-123/edit")
  })

  it("does not spread status, hasAttempts, or hasAssignments onto the DOM <button>", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})

    render(
      <EditExamButton
        examId="exam-456"
        status="published"
        hasAttempts
        hasAssignments
        label="Chỉnh sửa đề"
        variant="default"
        size="sm"
        className="custom-edit-btn"
      />
    )

    const button = screen.getByRole("button", { name: "Chỉnh sửa đề" })
    expect(button.hasAttribute("status")).toBe(false)
    expect(button.hasAttribute("hasattempts")).toBe(false)
    expect(button.hasAttribute("hasAttempts")).toBe(false)
    expect(button.hasAttribute("hasassignments")).toBe(false)
    expect(button.hasAttribute("hasAssignments")).toBe(false)
    expect(button.className).toContain("custom-edit-btn")
    expect(errorSpy).not.toHaveBeenCalled()
  })
})
