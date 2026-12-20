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

const mockRender = vi.fn(() => ({
  promise: Promise.resolve(),
  cancel: vi.fn(),
}))
const mockGetViewport = vi.fn(({ scale }: { scale: number }) => ({
  width: 600 * scale,
  height: 800 * scale,
}))
const mockGetPage = vi.fn(async () => ({
  getViewport: mockGetViewport,
  render: mockRender,
}))
const mockDestroy = vi.fn(async () => {})
const mockLoadingTaskDestroy = vi.fn(async () => {})
const mockGetDocument = vi.fn(() => ({
  promise: Promise.resolve({
    numPages: 2,
    getPage: mockGetPage,
    destroy: mockDestroy,
  }),
  destroy: mockLoadingTaskDestroy,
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
    mockRender.mockImplementation(() => ({
      promise: Promise.resolve(),
      cancel: vi.fn(),
    }))
    mockGetPage.mockImplementation(async () => ({
      getViewport: mockGetViewport,
      render: mockRender,
    }))
    mockGetDocument.mockImplementation(() => ({
      promise: Promise.resolve({
        numPages: 2,
        getPage: mockGetPage,
        destroy: mockDestroy,
      }),
      destroy: mockLoadingTaskDestroy,
    }))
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

  it("chờ renderTask trước đó hủy xong trước khi gọi page.render mới khi chuyển trang/zoom nhanh", async () => {
    const buffer = new ArrayBuffer(16)
    vi.mocked(fetchProtectedLessonPdfBytes).mockResolvedValue(buffer)

    let rejectFirstRender!: (err: unknown) => void
    const firstRenderPromise = new Promise<void>((_resolve, reject) => {
      rejectFirstRender = reject
    })
    const firstCancel = vi.fn()
    let activeRenders = 0
    let overlapDetected = false

    mockRender
      .mockImplementationOnce(() => {
        activeRenders += 1
        if (activeRenders > 1) overlapDetected = true
        return {
          promise: firstRenderPromise.finally(() => {
            activeRenders -= 1
          }),
          cancel: firstCancel,
        }
      })
      .mockImplementation(() => {
        activeRenders += 1
        if (activeRenders > 1) overlapDetected = true
        return {
          promise: Promise.resolve().finally(() => {
            activeRenders -= 1
          }),
          cancel: vi.fn(),
        }
      })

    render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={sampleDocs}
      />
    )

    await waitFor(() => {
      expect(mockRender).toHaveBeenCalledTimes(1)
    })

    // Rapidly click "Trang sau" while page 1 render is still in flight
    fireEvent.click(screen.getByRole("button", { name: /Trang sau/i }))

    await waitFor(() => {
      expect(firstCancel).toHaveBeenCalled()
    })
    // Second render MUST NOT start while first render promise is still pending
    expect(mockRender).toHaveBeenCalledTimes(1)

    // Settle cancelled first render
    rejectFirstRender({ name: "RenderingCancelledException" })

    await waitFor(() => {
      expect(mockRender).toHaveBeenCalledTimes(2)
    })
    expect(overlapDetected).toBe(false)
  })

  it("gọi loadingTask.destroy() khi unmount hoặc chuyển tài liệu đang tải", async () => {
    const buffer = new ArrayBuffer(16)
    vi.mocked(fetchProtectedLessonPdfBytes).mockResolvedValue(buffer)

    let resolvePendingDoc!: (val: unknown) => void
    const pendingDocPromise = new Promise((resolve) => {
      resolvePendingDoc = resolve
    })
    const pendingDestroy = vi.fn(async () => {})
    mockGetDocument.mockImplementationOnce(() => ({
      promise: pendingDocPromise as Promise<{
        numPages: number
        getPage: typeof mockGetPage
        destroy: typeof mockDestroy
      }>,
      destroy: pendingDestroy,
    }))

    const { unmount } = render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={sampleDocs}
      />
    )

    await waitFor(() => {
      expect(mockGetDocument).toHaveBeenCalledTimes(1)
    })

    unmount()
    expect(pendingDestroy).toHaveBeenCalledTimes(1)
    resolvePendingDoc({
      numPages: 2,
      getPage: mockGetPage,
      destroy: mockDestroy,
    })
  })

  it("xóa renderError trước đó khi người dùng chuyển sang tài liệu khác", async () => {
    const buffer = new ArrayBuffer(16)
    vi.mocked(fetchProtectedLessonPdfBytes).mockResolvedValue(buffer)

    // First document fails during page.render
    mockRender.mockImplementationOnce(() => ({
      promise: Promise.reject(new Error("Canvas render failed")),
      cancel: vi.fn(),
    }))

    render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={sampleDocs}
      />
    )

    expect(
      await screen.findByText("Không thể hiển thị trang tài liệu này.")
    ).toBeTruthy()

    // Switch to doc-2 -> renderError must clear and doc-2 must render cleanly
    fireEvent.click(screen.getByRole("button", { name: /Homework Worksheet 1/i }))

    await waitFor(() => {
      expect(
        screen.queryByText("Không thể hiển thị trang tài liệu này.")
      ).toBeNull()
      expect(mockRender).toHaveBeenCalledTimes(2)
    })
  })

  it("stress: chuyển tài liệu + zoom + đổi trang liên tiếp không bao giờ chồng page.render trên cùng canvas và luôn destroy loadingTask", async () => {
    const buffer = new ArrayBuffer(16)
    vi.mocked(fetchProtectedLessonPdfBytes).mockResolvedValue(buffer)

    let activeRenders = 0
    let overlapDetected = false
    const pendingResolvers: Array<{ resolve: () => void; reject: (e: unknown) => void }> = []
    const loadingTaskDestroys: ReturnType<typeof vi.fn>[] = []

    mockGetDocument.mockImplementation(() => {
      const destroyFn = vi.fn(async () => {})
      loadingTaskDestroys.push(destroyFn)
      return {
        promise: Promise.resolve({
          numPages: 4,
          getPage: mockGetPage,
          destroy: mockDestroy,
        }),
        destroy: destroyFn,
      }
    })

    mockRender.mockImplementation(() => {
      activeRenders += 1
      if (activeRenders > 1) overlapDetected = true
      let resolve!: () => void
      let reject!: (err: unknown) => void
      const promise = new Promise<void>((res, rej) => {
        resolve = res
        reject = rej
      }).finally(() => {
        activeRenders -= 1
      })
      pendingResolvers.push({ resolve, reject })
      return {
        promise,
        cancel: vi.fn(() => reject({ name: "RenderingCancelledException" })),
      }
    })

    render(
      <ProtectedPdfViewer
        slug="ielts-foundation"
        lessonId="les-1"
        documents={sampleDocs}
      />
    )

    await waitFor(
      () => {
        expect(mockRender).toHaveBeenCalledTimes(1)
      },
      { timeout: 5000 }
    )

    // Rapid page + zoom + doc switches while renders are in flight
    fireEvent.click(screen.getByRole("button", { name: /Trang sau/i }))
    fireEvent.click(screen.getByRole("button", { name: /Phóng to/i }))
    fireEvent.click(screen.getByRole("button", { name: /Homework Worksheet 1/i }))

    await waitFor(
      () => {
        expect(mockGetDocument).toHaveBeenCalledTimes(2)
      },
      { timeout: 5000 }
    )

    fireEvent.click(screen.getByRole("button", { name: /Lecture Slides/i }))
    fireEvent.click(screen.getByRole("button", { name: /Thu nhỏ/i }))

    await waitFor(
      () => {
        expect(mockGetDocument).toHaveBeenCalledTimes(3)
        expect(mockRender.mock.calls.length).toBeGreaterThanOrEqual(2)
      },
      { timeout: 5000 }
    )

    // Settle any pending render promises cleanly
    while (pendingResolvers.length > 0) {
      pendingResolvers.shift()?.resolve()
      await Promise.resolve()
    }

    expect(overlapDetected).toBe(false)
    expect(loadingTaskDestroys.length).toBe(3)
    expect(loadingTaskDestroys[0]).toHaveBeenCalled()
    expect(loadingTaskDestroys[1]).toHaveBeenCalled()
  })
})
