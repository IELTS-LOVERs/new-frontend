import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CourseBuilder } from "./course-builder"
import {
  createCourseChapterApi,
  grantCourseEnrollmentsApi,
  listCourseEnrollmentsApi,
  revokeCourseEnrollmentApi,
  updateTeacherCourseApi,
} from "@/lib/api/courses"
import type { TeacherCourseDetail } from "@/lib/api/types/courses"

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

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    value,
    legacyText,
    onChange,
  }: {
    value: unknown
    legacyText?: string | null
    onChange: (doc: unknown) => void
  }) => {
    const [text, setText] = React.useState(
      typeof value === "string" ? value : (legacyText ?? "")
    )
    return (
      <textarea
        aria-label="Soạn thảo RichText"
        data-legacy-text={legacyText ?? ""}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onChange({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: e.target.value }] }] })
        }}
      />
    )
  },
}))

vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: () => null,
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: () => ({
    data: {
      items: [
        { id: "exam-p1", title: "Practice Reading Test 1", kind: "practice", status: "published" },
      ],
    },
    isLoading: false,
  }),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: () => ({
    data: [{ id: "cls-1", name: "IELTS 6.5 Tối 2-4-6", code: "CLS65" }],
    isLoading: false,
  }),
}))

vi.mock("@/hooks/use-students", () => ({
  useRegisteredStudentsQuery: () => ({
    data: {
      items: [
        {
          id: "stu-1",
          fullName: "Trần Minh Anh",
          email: "minhanh@example.com",
          role: "student",
          status: "active",
        },
      ],
    },
    isLoading: false,
  }),
}))

vi.mock("@/lib/api/courses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/courses")>()
  return {
    ...actual,
    updateTeacherCourseApi: vi.fn(),
    createCourseChapterApi: vi.fn(),
    listCourseEnrollmentsApi: vi.fn(),
    grantCourseEnrollmentsApi: vi.fn(),
    revokeCourseEnrollmentApi: vi.fn(),
  }
})

const sampleCourse: TeacherCourseDetail = {
  id: "course-1",
  slug: "ielts-writing-7",
  title: "Intensive Writing 7.0",
  subtitle: "Chiến lược đạt Band 7.0 Task 1 & Task 2",
  descriptionDoc: null,
  descriptionText: "Khóa học Writing chuyên sâu.",
  outcomes: ["Viết Task 1 mạch lạc"],
  coverMediaId: null,
  coverUrl: null,
  levelTag: "5.5 → 7.0",
  skills: ["writing"],
  accessModel: "pro_or_standalone",
  priceVnd: 1200000,
  defaultDurationDays: 180,
  unlockMode: "sequential",
  status: "draft",
  stats: { enrolledCount: 1, lessonCount: 1, totalDurationSec: 600 },
  sortOrder: 0,
  chapters: [
    {
      id: "ch-1",
      title: "Chương 1: Task 1 Overview",
      summary: null,
      order: 0,
      lessons: [
        {
          id: "les-1",
          chapterId: "ch-1",
          title: "Bài 1: Phân tích biểu đồ xu hướng",
          order: 0,
          isFreePreview: true,
          video: {
            provider: "youtube",
            sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            videoId: "dQw4w9WgXcQ",
            durationSec: 600,
            completionThresholdPct: 80,
          },
          documents: [
            {
              id: "doc-1",
              title: "Slide bài 1",
              category: "slide",
              mediaId: "med-1",
              pageCount: 12,
            },
          ],
          practiceExamId: "exam-p1",
          requirePracticeSubmit: true,
          summaryDoc: null,
          summaryText: null,
          status: "published",
        },
      ],
    },
  ],
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("CourseBuilder", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
    vi.mocked(listCourseEnrollmentsApi).mockResolvedValue({
      items: [
        {
          id: "enr-1",
          userId: "stu-1",
          studentName: "Trần Minh Anh",
          studentEmail: "minhanh@example.com",
          status: "active",
          source: "admin",
          enrolledAt: "2026-12-01T00:00:00.000Z",
          expiresAt: "2027-06-01T00:00:00.000Z",
          completedLessonsCount: 1,
          progressPct: 50,
          lastLessonId: "les-1",
          lastLessonTitle: "Bài 1: Phân tích biểu đồ xu hướng",
          lastAccessedAt: "2026-12-08T00:00:00.000Z",
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
    vi.mocked(updateTeacherCourseApi).mockResolvedValue({})
    vi.mocked(createCourseChapterApi).mockResolvedValue({ id: "ch-new" })
    vi.mocked(grantCourseEnrollmentsApi).mockResolvedValue({
      grantedCount: 1,
      userIds: ["stu-1"],
    })
    vi.mocked(revokeCourseEnrollmentApi).mockResolvedValue({})
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("hiển thị cây chương/bài học, lưu thông tin khóa học và thêm chương mới", async () => {
    renderWithQuery(<CourseBuilder course={sampleCourse} />)

    expect(screen.getByDisplayValue("Intensive Writing 7.0")).toBeTruthy()
    expect(screen.getByText("Chương 1: Task 1 Overview")).toBeTruthy()
    expect(screen.getByText("Bài 1: Phân tích biểu đồ xu hướng")).toBeTruthy()

    // Save course metadata
    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi khóa học/i }))
    await waitFor(() => {
      expect(updateTeacherCourseApi).toHaveBeenCalledWith(
        "course-1",
        expect.objectContaining({
          title: "Intensive Writing 7.0",
          slug: "ielts-writing-7",
        })
      )
    })

    // Add new chapter
    const chapterInput = screen.getByPlaceholderText(/Tên chương mới/i)
    fireEvent.change(chapterInput, { target: { value: "Chương 2: Task 2 Essay" } })
    fireEvent.click(screen.getByRole("button", { name: /Thêm chương/i }))

    await waitFor(() => {
      expect(createCourseChapterApi).toHaveBeenCalledWith("course-1", {
        title: "Chương 2: Task 2 Essay",
      })
    })
  })

  it("chuyển sang tab Học viên & Tiến độ, hiển thị bảng tiến độ và hỗ trợ cấp/thu hồi quyền", async () => {
    renderWithQuery(<CourseBuilder course={sampleCourse} />)

    const studentsTab = screen.getByRole("tab", { name: /Học viên & Tiến độ/i })
    fireEvent.mouseDown(studentsTab)
    fireEvent.click(studentsTab)

    expect(await screen.findByText("Trần Minh Anh")).toBeTruthy()
    expect(screen.getByText("50%")).toBeTruthy()

    // Open grant access dialog
    fireEvent.click(screen.getByRole("button", { name: /Cấp quyền học viên/i }))
    expect(await screen.findByText(/Cấp quyền truy cập khóa học/i)).toBeTruthy()
  })

  it("đồng bộ metadata khi prop course thay đổi, truyền legacyText và không hiển thị mã isFreePreview", async () => {
    const { rerender } = renderWithQuery(<CourseBuilder course={sampleCourse} />)

    const editor = screen.getByLabelText("Soạn thảo RichText")
    expect(editor.getAttribute("data-legacy-text")).toBe("Khóa học Writing chuyên sâu.")

    // Open lesson modal to check Vietnamese label without raw prop name
    fireEvent.click(screen.getByRole("button", { name: /Sửa/i }))
    expect(await screen.findByText("Cho học thử miễn phí")).toBeTruthy()
    expect(screen.queryByText(/isFreePreview/i)).toBeNull()

    // Update course prop (simulating server refetch or route param switch)
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <CourseBuilder
          course={{
            ...sampleCourse,
            id: "course-2",
            title: "Speaking Band 7.5",
            descriptionText: "Mô tả khóa Speaking",
          }}
        />
      </QueryClientProvider>
    )

    expect(screen.getByDisplayValue("Speaking Band 7.5")).toBeTruthy()
    const updatedEditor = screen
      .getAllByLabelText("Soạn thảo RichText")
      .find((el) => el.getAttribute("data-legacy-text") === "Mô tả khóa Speaking")
    expect(updatedEditor).toBeTruthy()
  })
})
