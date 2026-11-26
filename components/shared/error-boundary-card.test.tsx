import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ErrorBoundaryCard } from "./error-boundary-card"
import { ApiError } from "@/lib/api/client"

describe("ErrorBoundaryCard", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("maps raw English errors to Vietnamese fallback and triggers onRetry", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    const onRetry = vi.fn()
    const rawError = new TypeError("Failed to fetch")

    render(
      <ErrorBoundaryCard
        error={rawError}
        onRetry={onRetry}
        homeHref="/student"
        homeLabel="Về trang học viên"
      />
    )

    expect(consoleSpy).toHaveBeenCalledWith(rawError)
    expect(screen.getByText("Đã xảy ra sự cố khi tải trang")).toBeTruthy()
    expect(screen.getByText(/Không thể kết nối tới máy chủ/)).toBeTruthy()
    expect(screen.queryByText(/Failed to fetch/)).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    const homeLink = screen.getByRole("link", { name: /Về trang học viên/ })
    expect(homeLink.getAttribute("href")).toBe("/student")
  })

  it("displays specific Vietnamese ApiError messages and optional digest without stack traces", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const err = Object.assign(new ApiError(500, "INTERNAL_SERVER_ERROR", "Lỗi dịch vụ chấm điểm"), {
      digest: "DIG-9921",
    })

    render(<ErrorBoundaryCard error={err} onRetry={vi.fn()} />)

    expect(screen.getByText("Lỗi dịch vụ chấm điểm")).toBeTruthy()
    expect(screen.getByText("Mã lỗi: DIG-9921")).toBeTruthy()
  })
})
