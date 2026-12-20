import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherCourseEditPage from "../edit/page"
import TeacherCoursePreviewPage from "./page"
import type { TeacherCourseDetail } from "@/lib/api/types/courses"

const mockUseParams = vi.fn()
const mockUseTeacherCourseDetailQuery = vi.fn()
const mockUpdateCourseLessonProgressApi = vi.fn()
const mockEnrollInCourseApi = vi.fn()

vi.mock("@/lib/api/courses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/courses")>()
  return {
    ...actual,
    updateCourseLessonProgressApi: (...args: unknown[]) =>
      mockUpdateCourseLessonProgressApi(...args),
    enrollInCourseApi: (...args: unknown[]) => mockEnrollInCourseApi(...args),
  }
})

vi.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
}))

vi.mock("next/dynamic", () => ({
  default: () => {
    const MockCourseBuilder = ({ course }: { course: TeacherCourseDetail }) => (
      <div data-testid="mock-course-builder">{course.title}</div>
    )
    return MockCourseBuilder
  },
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

vi.mock("@/hooks/use-courses", () => ({
  useTeacherCourseDetailQuery: (courseId: string) =>
    mockUseTeacherCourseDetailQuery(courseId),
}))

function makeTeacherCourse(
  overrides: Partial<TeacherCourseDetail> = {}
): TeacherCourseDetail {
  return {
    id: "course-123",
    slug: "ielts-reading-mastery",
    title: "IELTS Reading Mastery",
    subtitle: "Làm chủ chiến lược Reading từ 5.5 lên 7.5+",
    descriptionDoc: null,
    descriptionText: "Mô tả chi tiết khóa học Reading chuyên sâu.",
    outcomes: ["Nắm vững Skimming & Scanning", "Xử lý True/False/Not Given"],
    coverMediaId: null,
    coverUrl: null,
    levelTag: "Band 5.5 → 7.5",
    skills: ["reading"],
    accessModel: "pro_or_standalone",
    priceVnd: 1290000,
    defaultDurationDays: 180,
    unlockMode: "sequential",
    status: "draft",
    stats: {
      enrolledCount: 0,
      lessonCount: 2,
      totalDurationSec: 1800,
    },
    sortOrder: 1,
    chapters: [
      {
        id: "ch-1",
        title: "Chương 1: Nền tảng",
        summary: "Khởi động kỹ năng đọc hiểu",
        order: 1,
        lessons: [
          {
            id: "les-1",
            chapterId: "ch-1",
            title: "Bài 1: Tổng quan Reading",
            order: 1,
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
                title: "Handout Bài 1",
                category: "class_material",
                mediaId: "media-1",
                pageCount: 5,
              },
            ],
            practiceExamId: null,
            requirePracticeSubmit: false,
            summaryDoc: null,
            summaryText: "Tóm tắt bài học số 1.",
            status: "published",
          },
          {
            id: "les-2",
            chapterId: "ch-1",
            title: "Bài 2: Matching Headings",
            order: 2,
            isFreePreview: false,
            video: null,
            documents: [],
            practiceExamId: "exam-practice-2",
            requirePracticeSubmit: true,
            summaryDoc: null,
            summaryText: "Tóm tắt bài học số 2.",
            status: "draft",
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe("FE-CTR-01: Teacher course edit link & preview page", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseParams.mockReturnValue({ courseId: "course-123" })
  })

  afterEach(() => {
    cleanup()
  })

  it("links from TeacherCourseEditPage to /teacher/courses/[courseId]/preview instead of /student/courses/[slug]", () => {
    const course = makeTeacherCourse()
    mockUseTeacherCourseDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: course,
      error: null,
      refetch: vi.fn(),
    })

    render(<TeacherCourseEditPage />)

    const previewLink = screen.getByRole("link", {
      name: /Xem trước trang học viên/i,
    })
    expect(previewLink).toHaveAttribute(
      "href",
      "/teacher/courses/course-123/preview"
    )
    expect(previewLink.getAttribute("href")).not.toContain("/student/courses/")
  })

  it("renders draft course preview with Vietnamese banner, back link, course overview, and interactive lesson switcher", () => {
    const course = makeTeacherCourse()
    mockUseTeacherCourseDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: course,
      error: null,
      refetch: vi.fn(),
    })

    render(<TeacherCoursePreviewPage />)

    expect(mockUseTeacherCourseDetailQuery).toHaveBeenCalledWith("course-123")
    expect(
      screen.getByText("Chế độ xem trước của giảng viên")
    ).toBeInTheDocument()
    expect(screen.getByText("Bản nháp")).toBeInTheDocument()

    const backLink = screen.getByRole("link", {
      name: /Quay lại chỉnh sửa/i,
    })
    expect(backLink).toHaveAttribute("href", "/teacher/courses/course-123/edit")

    // Course details
    expect(screen.getAllByText("IELTS Reading Mastery").length).toBeGreaterThan(0)
    expect(
      screen.getByText("Nắm vững Skimming & Scanning")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Mô tả chi tiết khóa học Reading chuyên sâu.")
    ).toBeInTheDocument()

    // First lesson preview is active initially
    expect(screen.getByTitle("Bài 1: Tổng quan Reading")).toBeInTheDocument()
    expect(screen.getByText("Tóm tắt bài học số 1.")).toBeInTheDocument()

    // Switch to lesson 2
    const lesson2Button = screen.getByRole("button", {
      name: /Bài 2: Matching Headings/i,
    })
    fireEvent.click(lesson2Button)

    expect(screen.getByText("Tóm tắt bài học số 2.")).toBeInTheDocument()
    expect(
      screen.getByText("Bài học dạng tài liệu & thực hành")
    ).toBeInTheDocument()
  })

  it("renders published course documents & practice preview without invoking saveCourseProgress or enroll mutations", () => {
    const course = makeTeacherCourse({ status: "published" })
    mockUseTeacherCourseDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: course,
      error: null,
      refetch: vi.fn(),
    })

    render(<TeacherCoursePreviewPage />)

    expect(screen.getByText("Đã xuất bản")).toBeInTheDocument()

    // Switch to Documents tab
    const docTab = screen.getByRole("tab", { name: /Tài liệu PDF/i })
    fireEvent.mouseDown(docTab)
    fireEvent.click(docTab)
    expect(screen.getByText("Handout Bài 1")).toBeInTheDocument()

    // Switch to lesson 2 and Practice tab
    fireEvent.click(
      screen.getByRole("button", { name: /Bài 2: Matching Headings/i })
    )
    const practiceTab = screen.getByRole("tab", { name: /Thực hành/i })
    fireEvent.mouseDown(practiceTab)
    fireEvent.click(practiceTab)
    expect(screen.getByText(/Mã đề: exam-practice-2/i)).toBeInTheDocument()

    expect(mockUpdateCourseLessonProgressApi).not.toHaveBeenCalled()
    expect(mockEnrollInCourseApi).not.toHaveBeenCalled()
  })

  it("handles invalid or missing courseId cleanly with QueryError fallback", () => {
    mockUseParams.mockReturnValue({ courseId: "invalid-id" })
    mockUseTeacherCourseDetailQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      data: undefined,
      error: new Error("Course not found"),
      refetch: vi.fn(),
    })

    render(<TeacherCoursePreviewPage />)

    expect(
      screen.getByRole("link", { name: /Quay lại trình soạn thảo/i })
    ).toHaveAttribute("href", "/teacher/courses/invalid-id/edit")
    expect(
      screen.getByText("Không tải được bản xem trước khóa học.")
    ).toBeInTheDocument()

    cleanup()
    mockUseParams.mockReturnValue({ courseId: "" })
    mockUseTeacherCourseDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: undefined,
      error: null,
      refetch: vi.fn(),
    })

    render(<TeacherCoursePreviewPage />)
    expect(
      screen.getByText("Không tải được bản xem trước khóa học.")
    ).toBeInTheDocument()
  })
})
