import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherWritingGradingPage from "./page"
import {
  useAttemptGradingViewQuery,
  usePendingGradingQuery,
  useGradeWritingMutation,
} from "@/hooks/use-grading"
import { useAttemptEventsQuery } from "@/hooks/use-attempts"
import type { AttemptGradingView } from "@/lib/api/types"

const mockPush = vi.fn()
const mockMutate = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-1" }),
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string
    children: React.ReactNode
  }) => <a href={href}>{children}</a>,
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-grading", () => ({
  useAttemptGradingViewQuery: vi.fn(),
  usePendingGradingQuery: vi.fn(),
  useGradeWritingMutation: vi.fn(),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useAttemptEventsQuery: vi.fn(),
}))

function makeGradingView(
  writingTasks: AttemptGradingView["writingTasks"]
): AttemptGradingView {
  return {
    attemptId: "att-1",
    student: {
      id: "stu-1",
      fullName: "Nguyen Van A",
    },
    writingTasks,
  }
}

describe("TeacherWritingGradingPage (/teacher/grading/[attemptId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: { items: [] },
    } as unknown as ReturnType<typeof usePendingGradingQuery>)
    vi.mocked(useAttemptEventsQuery).mockReturnValue({
      data: { events: [] },
    } as unknown as ReturnType<typeof useAttemptEventsQuery>)
    vi.mocked(useGradeWritingMutation).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as unknown as ReturnType<typeof useGradeWritingMutation>)
  })

  afterEach(() => {
    cleanup()
  })

  it("tính đúng previewOverall theo công thức roundIeltsBand((t1 + t2 * 2) / 3) khi có cả 2 task", () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Describe the chart",
          promptDoc: null,
          media: [],
          studentContent: "Task 1 essay",
          wordCount: 160,
        },
        {
          task: 2,
          prompt: "Discuss both views",
          promptDoc: null,
          media: [],
          studentContent: "Task 2 essay",
          wordCount: 270,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    const { container } = render(<TeacherWritingGradingPage />)

    expect(screen.getByText("(Task 1 + Task 2 × 2) / 3")).toBeTruthy()
    expect(screen.getByText("Task 1 Band Score")).toBeTruthy()
    expect(screen.getByText("Task 2 Band Score")).toBeTruthy()

    const buttons60 = screen.getAllByRole("button", { name: "6.0" })
    const buttons65 = screen.getAllByRole("button", { name: "6.5" })
    fireEvent.click(buttons60[0]) // Task 1 = 6.0
    fireEvent.click(buttons65[1]) // Task 2 = 6.5 -> (6 + 13) / 3 = 6.333 -> 6.5

    expect(container.textContent).toContain("6.5")

    // Task 1 = 6.5, Task 2 = 7.5 -> (6.5 + 15) / 3 = 7.166 -> 7.0
    const buttons75 = screen.getAllByRole("button", { name: "7.5" })
    fireEvent.click(buttons65[0])
    fireEvent.click(buttons75[1])

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("div")?.parentElement
    expect(previewHeading?.textContent).toContain("7.0")
  })

  it("tự động chọn tab Task 2, ẩn thẻ chấm Task 1 và tính band theo task duy nhất khi đề chỉ có Task 2", () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Some people believe technology isolates people.",
          promptDoc: null,
          media: [],
          studentContent: "My Task 2 essay body content",
          wordCount: 265,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    render(<TeacherWritingGradingPage />)

    expect(screen.getByText(/Chỉ có Task 2/)).toBeTruthy()
    expect(screen.getByText("Yêu cầu ≥ 250 từ")).toBeTruthy()
    expect(screen.getByText("My Task 2 essay body content")).toBeTruthy()
    expect(screen.queryByText("Task 1 Band Score")).toBeNull()
    expect(screen.getByText("Task 2 Band Score")).toBeTruthy()
    expect(screen.getByText("Theo band Task duy nhất")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "7.0" }))

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("div")?.parentElement
    expect(previewHeading?.textContent).toContain("7.0")
  })

  it("ẩn thẻ chấm Task 2 và tính band theo Task 1 khi đề chỉ có Task 1", () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Chart description prompt",
          promptDoc: null,
          media: [],
          studentContent: "My Task 1 report",
          wordCount: 155,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    render(<TeacherWritingGradingPage />)

    expect(screen.getByText(/Chỉ có Task 1/)).toBeTruthy()
    expect(screen.getByText("Task 1 Band Score")).toBeTruthy()
    expect(screen.queryByText("Task 2 Band Score")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "6.0" }))

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("div")?.parentElement
    expect(previewHeading?.textContent).toContain("6.0")
  })

  it("render promptDoc qua RichDocView kèm media và fallback về prompt khi promptDoc null", () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Fallback text should not replace doc",
          promptDoc: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Rich prompt content from doc" }],
              },
            ],
          },
          media: [
            {
              id: "img-1",
              type: "image",
              url: "https://cdn.example.com/chart-1.png",
              originalName: "chart-1.png",
            },
          ],
          studentContent: "Student task 1 response",
          wordCount: 180,
        },
        {
          task: 2,
          prompt: "Plain fallback task 2 prompt",
          promptDoc: null,
          media: [],
          studentContent: "Student task 2 response",
          wordCount: 280,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    render(<TeacherWritingGradingPage />)

    expect(screen.getByText("Rich prompt content from doc")).toBeTruthy()
    expect(screen.queryByText("Fallback text should not replace doc")).toBeNull()
    const img = screen.getByAltText("chart-1.png") as HTMLImageElement
    expect(img.src).toBe("https://cdn.example.com/chart-1.png")

    const task2Tab = screen.getByRole("tab", { name: /Task 2/i })
    fireEvent.mouseDown(task2Tab)
    fireEvent.click(task2Tab)
    // Task 2 prompt fallback
    expect(screen.getByText("Plain fallback task 2 prompt")).toBeTruthy()
  })
})
