import * as React from "react"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ProtectedPdfViewer } from "./protected-pdf-viewer"
import { fetchProtectedLessonPdfBytes } from "@/lib/api/courses"
import { ApiError } from "@/lib/api/client"
import { useAuthStore } from "@/stores/auth.store"
import type { CourseDocumentDto } from "@/lib/api/types/courses"

const mockRender = vi.fn(() => ({ promise: Promise.resolve() }))
const mockGetViewport = vi.fn(({ scale }: { scale: number }) => ({
  width: 600 * scale,
  height: 800 * scale,
}))
const mockGetPage = vi.fn(async () => ({
  getViewport: mockGetViewport,
  render: mockRender,
}))
const mockDestroy = vi.fn(async () => {})
const mockGetDocument = vi.fn(() => ({
  promise: Promise.resolve({
    numPages: 2,
    getPage: mockGetPage,
    destroy: mockDestroy,
  }),
}))

vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: mockGetDocument,
}))

vi.mock("@/lib/api/courses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/courses")>()
  return {
    ...actual,
    fetchProtectedLessonPdfBytes: vi.fn(),
  }
})

const sampleDocs: CourseDocumentDto[] = [
  {
    id: "doc-1",
    title: "Handout Reading Lesson 1",
    category: "class_material",
    pageCount: 2,
  },
  {
    id: "doc-2",
    title: "Homework Worksheet 1",
    category: "homework",
    pageCount: 4,
  },
  {
    id: "doc-3",
    title: "Lecture Slides",
    category: "slide",
    pageCount: 10,
  },
]

describe("ProtectedPdfViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().setAuth(
      {
        id: "student-99",
        email: "hocvien@ieltslovers.local",
        fullName: "Nguyễn Học Viên",
        role: "student",
        status: "active",
      },
      "jwt-token-1"
    )

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ({}) as unknown as CanvasRenderingContext2D
    )
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("hiển thị empty state khi bài học không có tài liệu PDF", () => {
    render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={[]}
      />
    )
    expect(screen.getByText(/Chưa có tài liệu PDF/i)).toBeTruthy()
  })

  it("nhóm tài liệu theo category, tải PDF qua Bearer proxy, render canvas + watermark và chặn download/print/contextmenu", async () => {
    const buffer = new ArrayBuffer(16)
    vi.mocked(fetchProtectedLessonPdfBytes).mockResolvedValue(buffer)

    const { container } = render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={sampleDocs}
      />
    )

    expect(screen.getByText("Tài liệu trên lớp")).toBeTruthy()
    expect(screen.getByText("Bài tập về nhà")).toBeTruthy()
    expect(screen.getByText("Slide bài giảng")).toBeTruthy()

    await waitFor(() => {
      expect(fetchProtectedLessonPdfBytes).toHaveBeenCalledWith(
        "ielts-foundation",
        "les-1",
        "doc-1",
        expect.any(AbortSignal)
      )
      expect(mockGetDocument).toHaveBeenCalledWith({ data: buffer })
      expect(mockRender).toHaveBeenCalled()
    })

    // Zero <a download> or print controls
    expect(container.querySelector("a[download]")).toBeNull()
    expect(screen.queryByRole("button", { name: /tải xuống|in tài liệu/i })).toBeNull()

    // Watermark contains email and userId
    expect(
      screen.getAllByText(/hocvien@ieltslovers\.local · student-99/i).length
    ).toBeGreaterThan(0)

    // Canvas viewer has select-none & print:hidden and canvas preserves aspect ratio with h-auto
    const viewerSurface = container.querySelector('[data-slot="protected-pdf-surface"]')!
    expect(viewerSurface.className).toContain("select-none")
    expect(viewerSurface.className).toContain("print:hidden")
    const canvas = container.querySelector("canvas")!
    expect(canvas.className).toContain("h-auto")
    expect(canvas.className).toContain("max-w-full")

    // Context menu prevented
    const ctxEvent = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    viewerSurface.dispatchEvent(ctxEvent)
    expect(ctxEvent.defaultPrevented).toBe(true)

    // Ctrl+S & Ctrl+P prevented
    const saveEvent = new KeyboardEvent("keydown", {
      key: "s",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    viewerSurface.dispatchEvent(saveEvent)
    expect(saveEvent.defaultPrevented).toBe(true)

    // Page navigation works (1 -> 2)
    expect(screen.getByText("1 / 2")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Trang sau/i }))
    await waitFor(() => {
      expect(screen.getByText("2 / 2")).toBeTruthy()
    })
  })

  it("hiển thị trạng thái lỗi tiếng Việt và nút Thử lại khi tải PDF thất bại", async () => {
    vi.mocked(fetchProtectedLessonPdfBytes).mockRejectedValueOnce(
      new ApiError(403, "COURSE_LESSON_LOCKED", "Bài học đang bị khóa.")
    )

    render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={[sampleDocs[0]!]}
      />
    )

    expect(await screen.findByText("Bài học đang bị khóa.")).toBeTruthy()
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeTruthy()
  })
})
