import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { ExamErrorState } from "./exam-recovery-gates"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: () => <div data-testid="brand-logo" />,
}))

describe("ExamErrorState", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders 'Thử lại' primary button and triggers onRetry callback", () => {
    const onRetry = vi.fn()
    render(
      <ExamErrorState
        error="Không thể tải bài thi."
        examKind="practice"
        onRetry={onRetry}
      />
    )

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Không thể mở bài thi"
    )
    expect(screen.getByText("Không thể tải bài thi.")).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Về danh mục luyện tập" }).getAttribute("href")
    ).toBe("/student/practice")

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("formats raw English/technical errors into Vietnamese via formatApiError", () => {
    render(<ExamErrorState error="HTTP 500 Internal Server Error" examKind="mock" />)

    expect(
      screen.getByText("Không thể khôi phục bài làm. Vui lòng thử lại.")
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })
})
