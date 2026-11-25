import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import NewExamPage from "./page"

const mockReplace = vi.fn()
const mockMutateAsync = vi.fn()
let mockKindParam = "mock"

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: () => [mockKindParam, vi.fn()],
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-exams", () => ({
  useCreateExamMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

describe("NewExamPage (/teacher/exams/new)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockKindParam = "mock"
    mockMutateAsync.mockResolvedValue({
      id: "507f1f77bcf86cd799439011",
      title: "Mock",
      durationMinutes: 165,
      status: "draft",
      sectionsCount: 9,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("ở chế độ mock mặc định giữ heading 'Tạo đề thi mới' và tạo Full IELTS 9 sections", async () => {
    render(<NewExamPage />)

    expect(
      screen.getByRole("heading", { name: /Tạo đề thi mới/ })
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Chuyển sang tạo Bài luyện tập" }).getAttribute("href")
    ).toBe("/teacher/exams/new?kind=practice")

    fireEvent.click(screen.getByRole("button", { name: /Full IELTS \(L \+ R \+ W\)/ }))
    fireEvent.click(screen.getByRole("button", { name: /^Tạo đề thi/ }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "mock",
          scoringMode: "band",
          curriculum: undefined,
        })
      )
    })
    const payload = mockMutateAsync.mock.calls[0][0] as { sections: unknown[] }
    expect(payload.sections).toHaveLength(9)
    expect(mockReplace).toHaveBeenCalledWith("/teacher/exams/507f1f77bcf86cd799439011/edit")
  })

  it("ở chế độ practice không hiển thị mô tả 'đúng 1 section' và cho phép tạo 'Tuỳ chỉnh nhiều phần' rỗng với curriculum=undefined", async () => {
    mockKindParam = "practice"
    render(<NewExamPage />)

    expect(screen.queryByText(/đúng 1 section/i)).toBeNull()
    expect(
      screen.getByText(/Chọn mẫu luyện tập theo từng phần lẻ/i)
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Chuyển sang tạo Đề thi (Mock)" }).getAttribute("href")
    ).toBe("/teacher/exams/new")

    fireEvent.click(screen.getByRole("button", { name: /Tuỳ chỉnh nhiều phần/i }))
    fireEvent.click(screen.getByRole("button", { name: "Tạo bài luyện tập" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "practice",
          scoringMode: "raw",
          sections: [],
          curriculum: undefined,
        })
      )
    })
  })

  it("ở chế độ practice chọn Reading Passage 2 gửi section part=2 và curriculum={ part: 2 }, còn Full Reading không gắn curriculum.part", async () => {
    mockKindParam = "practice"
    render(<NewExamPage />)

    fireEvent.click(screen.getByRole("button", { name: /Reading Passage lẻ/i }))
    fireEvent.click(screen.getByRole("button", { name: "Passage 2" }))
    fireEvent.click(screen.getByRole("button", { name: "Tạo bài luyện tập" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "practice",
          scoringMode: "raw",
          curriculum: { part: 2 },
        })
      )
    })
    const singlePayload = mockMutateAsync.mock.calls[0][0] as {
      sections: Array<{ part: number }>
    }
    expect(singlePayload.sections).toHaveLength(1)
    expect(singlePayload.sections[0].part).toBe(2)

    mockMutateAsync.mockClear()
    fireEvent.click(screen.getByRole("button", { name: /Reading \(Full 3 Passages\)/i }))
    fireEvent.click(screen.getByRole("button", { name: "Tạo bài luyện tập" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "practice",
          curriculum: undefined,
        })
      )
    })
    const fullPayload = mockMutateAsync.mock.calls[0][0] as { sections: unknown[] }
    expect(fullPayload.sections).toHaveLength(3)
  })
})
