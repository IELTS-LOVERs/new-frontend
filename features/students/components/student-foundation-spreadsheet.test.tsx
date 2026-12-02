import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StudentFoundationSpreadsheet } from "./student-foundation-spreadsheet"

const mockUpdateStudentTrackingApi = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/lib/api/users", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/users")>()
  return {
    ...actual,
    updateStudentTrackingApi: (...args: unknown[]) =>
      mockUpdateStudentTrackingApi(...args),
  }
})

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("StudentFoundationSpreadsheet", () => {
  beforeEach(() => {
    mockUpdateStudentTrackingApi.mockReset()
    mockUpdateStudentTrackingApi.mockResolvedValue({ id: "stu-1" })
  })

  afterEach(() => {
    cleanup()
  })

  it("mặc định hiển thị dạng đọc sạch với 1 nút Chỉnh sửa; bật sửa để nhập điểm và Lưu quay lại hiển thị", async () => {
    const { container } = renderWithQuery(
      <StudentFoundationSpreadsheet
        students={[
          {
            id: "stu-1",
            fullName: "Nguyen Van A",
            email: "a@example.com",
            classLevelLabel: "10",
            targetBand: 6.5,
            tuitionFee: "7.2tr",
            milestoneTests: [
              { milestoneKey: "entrance", listening: 4.5, reading: 5.0 },
              { milestoneKey: "midterm_1", listening: 5.0 },
            ],
          },
        ]}
      />
    )

    // Không chứa chữ tiếng Anh kèm trong ngoặc hay hướng dẫn thừa
    expect(container.textContent).not.toContain("(Aim)")
    expect(container.textContent).not.toContain("(Fee)")
    expect(container.textContent).not.toContain("cuộn ngang để xem đủ cột")

    // Mặc định chỉ có 1 nút Chỉnh sửa, không spam nhiều nút Lưu hay nhiều ô nhập/calendar
    expect(screen.queryByRole("button", { name: /^Lưu/ })).toBeNull()
    expect(container.textContent).toContain("↑ +0.5")

    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }))

    const midtermL = screen.getByLabelText(
      "Nguyen Van A · Giữa kỳ 1 · Listening"
    ) as HTMLInputElement
    fireEvent.change(midtermL, { target: { value: "5.5" } })

    const targetInput = screen.getByLabelText(
      "Mục tiêu của Nguyen Van A"
    ) as HTMLInputElement
    fireEvent.change(targetInput, { target: { value: "7.0" } })

    const feeInput = screen.getByLabelText(
      "Học phí của Nguyen Van A"
    ) as HTMLInputElement
    fireEvent.change(feeInput, { target: { value: "Đã đóng 7.2tr" } })

    const saveBtn = screen.getByRole("button", { name: "Lưu (1)" })
    expect(saveBtn).not.toHaveProperty("disabled", true)
    fireEvent.click(saveBtn)

    await waitFor(() => {
      expect(mockUpdateStudentTrackingApi).toHaveBeenCalledWith(
        "stu-1",
        expect.objectContaining({
          classLevelLabel: "10",
          targetBand: 7,
          tuitionFee: "Đã đóng 7.2tr",
          milestoneTests: expect.arrayContaining([
            expect.objectContaining({
              milestoneKey: "midterm_1",
              listening: 5.5,
            }),
          ]),
        })
      )
    })

    // Sau khi lưu thành công, quay lại chế độ hiển thị với 1 nút Chỉnh sửa
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Chỉnh sửa" })).toBeTruthy()
    })
  })
})
