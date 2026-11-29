import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import ExamBuilderPage from "./page"
import { computeExamIssues } from "@/features/exams/lib/exam-issues"
import {
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
  usePublishExamMutation,
} from "@/hooks/use-exams"
import type { TeacherExamDetail } from "@/lib/api/exams"
import type { IExamCurriculum, IExamPostSubmissionResources, RichDoc } from "@/lib/api/types"

const mockUpdateMutateAsync = vi.fn()
const mockPublishMutateAsync = vi.fn()
const mockRefetch = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ examId: "exam-1" }),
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

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
  }: {
    src: string
    alt: string
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-exams", () => ({
  useTeacherExamDetailQuery: vi.fn(),
  useUpdateExamMutation: vi.fn(),
  usePublishExamMutation: vi.fn(),
}))

vi.mock("@/hooks/use-questions", () => ({
  useCreateQuestionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    plainText,
    onChange,
  }: {
    plainText?: string
    onChange?: (doc: RichDoc, text: string) => void
  }) => (
    <textarea
      aria-label="Rich text editor"
      value={plainText ?? ""}
      onChange={(e) =>
        onChange?.(
          {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: e.target.value }] }],
          },
          e.target.value
        )
      }
    />
  ),
}))

vi.mock("@/features/exams/components/exam-builder-sidebar", () => ({
  ExamBuilderSidebar: () => <div data-testid="builder-sidebar" />,
}))

vi.mock("@/features/questions/question-group-editor", () => ({
  QuestionGroupEditor: () => <div data-testid="question-group-editor" />,
}))

vi.mock("@/features/questions/question-type-picker-dialog", () => ({
  QuestionTypePickerDialog: () => null,
}))

vi.mock("@/features/exams/components/bank-group-sheet", () => ({
  BankGroupSheet: () => null,
}))

vi.mock("@/features/exams/components/band-conversion-dialog", () => ({
  BandConversionDialog: () => null,
}))

vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: () => null,
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: () => null,
}))

vi.mock("@/features/exams/components/exam-curriculum-dialog", () => ({
  ExamCurriculumDialog: ({
    open,
    onSuccess,
  }: {
    open: boolean
    onSuccess: (curriculum: IExamCurriculum) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() => onSuccess({ collectionName: "Cam 19", part: 2 })}
      >
        Lưu lộ trình mock
      </button>
    ) : null,
}))

vi.mock("@/features/exams/components/exam-resources-dialog", () => ({
  ExamResourcesDialog: ({
    open,
    onSuccess,
  }: {
    open: boolean
    onSuccess: (resources: IExamPostSubmissionResources) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() => onSuccess({ solutionNotes: "Ghi chú sau nộp mới" })}
      >
        Lưu học liệu mock
      </button>
    ) : null,
}))

function makeTeacherExam(overrides: Partial<TeacherExamDetail> = {}): TeacherExamDetail {
  return {
    id: "exam-1",
    title: "Original Exam Title",
    durationMinutes: 60,
    status: "draft",
    kind: "practice",
    curriculum: { collectionName: "Cam 18", part: 1 },
    sections: [
      {
        id: "sec-1",
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "",
        passageDoc: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Passage content stored in RichDoc" }],
            },
          ],
        },
        questionGroups: [
          {
            id: "grp-1",
            groupType: "short_answer",
            instructions: "Answer the question",
            config: {},
            questions: [
              {
                id: "q-1",
                questionNumber: 1,
                prompt: "Question 1",
                acceptedAnswers: ["answer"],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe("ExamBuilderPage (/teacher/exams/[examId]/edit)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateMutateAsync.mockResolvedValue({ id: "exam-1" })
    mockPublishMutateAsync.mockResolvedValue({ id: "exam-1" })
    mockRefetch.mockResolvedValue({})
    vi.mocked(useUpdateExamMutation).mockReturnValue({
      mutateAsync: mockUpdateMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateExamMutation>)
    vi.mocked(usePublishExamMutation).mockReturnValue({
      mutateAsync: mockPublishMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof usePublishExamMutation>)
  })

  afterEach(() => {
    cleanup()
  })

  it("tự động flush bản chỉnh sửa đang chờ debounce (< 1500ms) ngay khi unmount", () => {
    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeTeacherExam(),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    const { unmount } = render(<ExamBuilderPage />)

    const titleInput = screen.getByDisplayValue("Original Exam Title")
    fireEvent.change(titleInput, { target: { value: "Edited Before Unmount" } })

    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()

    unmount()

    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Edited Before Unmount",
      })
    )
  })

  it("đồng bộ lại lộ trình và học liệu sau khi cập nhật nhưng không ghi đè thay đổi đang soạn", () => {
    const initialExam = makeTeacherExam()
    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: initialExam,
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    const { rerender } = render(<ExamBuilderPage />)

    expect(screen.getByText("Cam 18")).toBeTruthy()

    // Cập nhật lộ trình qua dialog -> gọi refetch và kích hoạt resync có kiểm soát
    fireEvent.click(screen.getByRole("button", { name: /Lộ trình/ }))
    fireEvent.click(screen.getByRole("button", { name: "Lưu lộ trình mock" }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Cam 19")).toBeTruthy()

    // Query trả dữ liệu mới từ server khi chưa có local dirty edit -> đồng bộ sạch
    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeTeacherExam({
        title: "Synced From Server",
        curriculum: { collectionName: "Cam 19", part: 2 },
        postSubmissionResources: { solutionNotes: "Ghi chú mới" },
      }),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    rerender(<ExamBuilderPage />)
    expect(screen.getByDisplayValue("Synced From Server")).toBeTruthy()

    // Nếu giáo viên đang có local dirty edit rồi cập nhật học liệu -> giữ nguyên title đang gõ
    const titleInput = screen.getByDisplayValue("Synced From Server")
    fireEvent.change(titleInput, { target: { value: "Unsaved Local Title" } })

    fireEvent.click(screen.getByRole("button", { name: /Học liệu sau nộp/ }))
    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu mock" }))

    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeTeacherExam({
        title: "Stale Server Title",
        curriculum: { collectionName: "Cam 19", part: 2 },
        postSubmissionResources: { solutionNotes: "Ghi chú sau nộp mới" },
      }),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    rerender(<ExamBuilderPage />)
    expect(screen.getByDisplayValue("Unsaved Local Title")).toBeTruthy()
  })

  it("không báo cảnh báo thiếu bài đọc khi passageDoc có nội dung dù passageText rỗng, và cảnh báo khi cả hai cùng rỗng", () => {
    const examWithRichPassage = makeTeacherExam()
    const issuesWithRich = computeExamIssues(examWithRichPassage)
    expect(issuesWithRich.some((i) => i.message.includes("thiếu nội dung bài đọc"))).toBe(
      false
    )

    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: examWithRichPassage,
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    render(<ExamBuilderPage />)
    expect(screen.getByText("Đề đã sẵn sàng xuất bản!")).toBeTruthy()
    expect(screen.queryByText(/thiếu nội dung bài đọc/)).toBeNull()

    cleanup()

    const examWithoutPassage = makeTeacherExam({
      sections: [
        {
          id: "sec-1",
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "",
          passageDoc: { type: "doc", content: [{ type: "paragraph", content: [] }] },
          questionGroups: [
            {
              id: "grp-1",
              groupType: "short_answer",
              instructions: "Answer",
              config: {},
              questions: [
                {
                  id: "q-1",
                  questionNumber: 1,
                  prompt: "Q1",
                  acceptedAnswers: ["a"],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    const issuesEmpty = computeExamIssues(examWithoutPassage)
    expect(issuesEmpty.some((i) => i.message.includes("thiếu nội dung bài đọc"))).toBe(true)

    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: examWithoutPassage,
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    render(<ExamBuilderPage />)
    expect(screen.getByText(/thiếu nội dung bài đọc/)).toBeTruthy()
  })

  it("liên kết quay lại trỏ về /teacher/materials/exams?tab=practice và cho phép thu gọn/mở bảng cài đặt", () => {
    vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeTeacherExam({ kind: "practice" }),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)

    render(<ExamBuilderPage />)

    expect(
      screen.getByRole("link", { name: "Đề thi & Bộ đề" }).getAttribute("href")
    ).toBe("/teacher/materials/exams?tab=practice")

    const toggleBtn = screen.getByRole("button", { name: "Thu gọn bảng cài đặt" })
    fireEvent.click(toggleBtn)
    expect(screen.getByRole("button", { name: "Mở bảng cài đặt" })).toBeTruthy()
  })
})
