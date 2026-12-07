import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import ExamPreviewPage from "./page"
import { useTeacherExamDetailQuery } from "@/hooks/use-exams"
import type { TeacherExamDetail } from "@/lib/api/exams"

const mockRefetch = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ examId: "exam-1" }),
  usePathname: () => "/teacher/exams/exam-1/preview",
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

vi.mock("@/hooks/use-exams", () => ({
  useTeacherExamDetailQuery: vi.fn(),
}))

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

function makePreviewExam(): TeacherExamDetail {
  return {
    id: "exam-1",
    title: "Cambridge 18 Preview",
    durationMinutes: 60,
    status: "published",
    kind: "mock",
    sections: [
      {
        id: "sec-1",
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "Sample passage text",
        instructions: "Answer questions 1-2",
        questionGroups: [
          {
            id: "grp-1",
            groupType: "short_answer",
            instructions: "Short answer",
            config: {},
            questions: [
              {
                id: "q-1",
                questionNumber: 1,
                prompt: "Question 1",
                acceptedAnswers: ["TRUE"],
                points: 1,
              },
            ],
          },
        ],
      },
      {
        id: "sec-2",
        skill: "writing",
        part: 1,
        title: "Writing Task 1",
        instructions: "Write at least 150 words.",
        questionGroups: [
          {
            id: "grp-2",
            groupType: "writing_task_1",
            instructions: "Describe the chart",
            config: { minWords: 150 },
            questions: [
              {
                id: "q-2",
                questionNumber: 1,
                prompt: "The chart shows...",
                acceptedAnswers: [],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
  }
}

describe("ExamPreviewPage (/teacher/exams/[examId]/preview)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRefetch.mockResolvedValue({})
    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makePreviewExam(),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("renders single WorkspaceHeader without duplicate BrandLogo and toggles accepted answers + sections", () => {
    render(<ExamPreviewPage />)

    expect(screen.getByText("Chế độ xem trước — không lưu kết quả")).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Cambridge 18 Preview" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Thoát/ }).getAttribute("href")).toBe(
      "/teacher/exams/exam-1"
    )
    expect(screen.queryByText("Đáp án chuẩn:")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Hiện đáp án đúng/ }))
    expect(screen.getByText("Đáp án chuẩn:")).toBeTruthy()
    expect(screen.getByText("TRUE")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Writing/ }))
    expect(screen.getByText("Đề bài Task 1")).toBeTruthy()
    expect(screen.getByText("Yêu cầu tối thiểu 150 từ")).toBeTruthy()
  })

  it("threads exam.richMedia into RichDocView and renders question explanationDoc when showAnswers=true", () => {
    const richExam = makePreviewExam()
    richExam.richMedia = {
      "507f1f77bcf86cd799439077": "https://cdn.example.com/preview-passage.png",
    }
    richExam.sections[0].passageDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Passage rich text" }] },
        {
          type: "image",
          attrs: { mediaId: "507f1f77bcf86cd799439077", alt: "Ảnh preview bài đọc" },
        },
      ],
    }
    richExam.sections[0].questionGroups![0].questions[0].explanationDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Giải thích chi tiết cho giáo viên xem trước." }],
        },
      ],
    }

    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: richExam,
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    render(<ExamPreviewPage />)

    const img = screen.getByAltText("Ảnh preview bài đọc") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/preview-passage.png")
    expect(screen.queryByText("Giải thích chi tiết cho giáo viên xem trước.")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Hiện đáp án đúng/ }))
    expect(screen.getByText("Giải thích chi tiết cho giáo viên xem trước.")).toBeTruthy()
  })
})
