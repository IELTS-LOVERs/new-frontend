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
import { ApiError } from "@/lib/api/client"
import type { CommentDto, DiscussionListResponse, User } from "@/lib/api/types"
import { CourseLessonQa } from "./course-lesson-qa"

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

const mockListCourseLessonDiscussionsApi = vi.fn()
const mockCreateCourseLessonDiscussionApi = vi.fn()
const mockUpdateDiscussionApi = vi.fn()
const mockDeleteDiscussionApi = vi.fn()
const mockToggleDiscussionVoteApi = vi.fn()
const mockPinDiscussionApi = vi.fn()
const mockUnpinDiscussionApi = vi.fn()
const mockHideDiscussionApi = vi.fn()
const mockRestoreDiscussionApi = vi.fn()
const mockReportDiscussionApi = vi.fn()
const mockToastError = vi.fn()
const mockToastSuccess = vi.fn()

let mockCurrentUser: User | null = null

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (
    selector: (s: { user: User | null; isAuthenticated: boolean }) => unknown
  ) =>
    selector({
      user: mockCurrentUser,
      isAuthenticated: Boolean(mockCurrentUser),
    }),
}))

vi.mock("@/lib/api/courses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/courses")>()
  return {
    ...actual,
    listCourseLessonDiscussionsApi: (...args: unknown[]) =>
      mockListCourseLessonDiscussionsApi(...args),
    createCourseLessonDiscussionApi: (...args: unknown[]) =>
      mockCreateCourseLessonDiscussionApi(...args),
  }
})

vi.mock("@/lib/api/discussions", () => ({
  getDiscussionRepliesApi: vi.fn(),
  updateDiscussionApi: (...args: unknown[]) => mockUpdateDiscussionApi(...args),
  deleteDiscussionApi: (...args: unknown[]) => mockDeleteDiscussionApi(...args),
  toggleDiscussionVoteApi: (...args: unknown[]) =>
    mockToggleDiscussionVoteApi(...args),
  pinDiscussionApi: (...args: unknown[]) => mockPinDiscussionApi(...args),
  unpinDiscussionApi: (...args: unknown[]) => mockUnpinDiscussionApi(...args),
  hideDiscussionApi: (...args: unknown[]) => mockHideDiscussionApi(...args),
  restoreDiscussionApi: (...args: unknown[]) => mockRestoreDiscussionApi(...args),
  reportDiscussionApi: (...args: unknown[]) => mockReportDiscussionApi(...args),
}))

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: () => <textarea aria-label="Mock editor" />,
}))

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "teacher-1",
    email: "teacher@test.com",
    fullName: "Cô Minh",
    role: "teacher",
    status: "active",
    teacherProfile: {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    },
    ...overrides,
  }
}

function makeComment(overrides: Partial<CommentDto> = {}): CommentDto {
  return {
    id: "c-1",
    examId: "exam-1",
    rootId: null,
    author: {
      id: "student-1",
      fullName: "Nguyễn Văn A",
      role: "student",
      avatarUrl: null,
    },
    body: "Cho em hỏi phần này ạ?",
    isSpoiler: false,
    upvoteCount: 1,
    upvotedByMe: false,
    replyCount: 0,
    reportCount: 0,
    isPinned: false,
    status: "visible",
    createdAt: "2026-12-01T10:00:00.000Z",
    canEdit: true,
    canDelete: true,
    canModerate: true,
    ...overrides,
  }
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

async function flushMicrotasks() {
  await new Promise((resolve) => setTimeout(resolve, 25))
}

describe("VOC-PLC-07 regression: CourseLessonQa mutation rejections do not cause UnhandledPromiseRejection", () => {
  let unhandledRejections: unknown[] = []
  const handleUnhandledRejection = (reason: unknown) => {
    unhandledRejections.push(reason)
  }

  beforeEach(() => {
    vi.clearAllMocks()
    unhandledRejections = []
    mockCurrentUser = makeUser()
    process.on("unhandledRejection", handleUnhandledRejection)
  })

  afterEach(() => {
    process.off("unhandledRejection", handleUnhandledRejection)
    cleanup()
  })

  it("handles failed pin, vote, and delete mutations without unhandledRejection", async () => {
    mockListCourseLessonDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [makeComment({ id: "c-qa-1", canModerate: true, canDelete: true })],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    mockPinDiscussionApi.mockRejectedValueOnce(
      new ApiError(400, "MAX_PINNED_REACHED", "Chỉ được ghim tối đa 3 lời giải.")
    )
    mockToggleDiscussionVoteApi.mockRejectedValueOnce(
      new ApiError(500, "INTERNAL_ERROR", "Không thể đánh dấu hữu ích.")
    )
    mockDeleteDiscussionApi.mockRejectedValueOnce(
      new ApiError(403, "FORBIDDEN", "Không có quyền xóa.")
    )

    renderWithQuery(<CourseLessonQa slug="course-1" lessonId="les-1" />)

    const voteBtn = await screen.findByRole("button", { name: /Hữu ích/i })
    fireEvent.click(voteBtn)
    await waitFor(() => {
      expect(mockToggleDiscussionVoteApi).toHaveBeenCalledWith("c-qa-1")
    })

    const menuTrigger = screen.getByRole("button", { name: /Thao tác bình luận/i })
    fireEvent.pointerDown(menuTrigger)
    fireEvent.click(menuTrigger)
    fireEvent.click(await screen.findByRole("menuitem", { name: /Ghim lời giải/i }))
    await waitFor(() => {
      expect(mockPinDiscussionApi).toHaveBeenCalledWith("c-qa-1")
    })

    fireEvent.pointerDown(menuTrigger)
    fireEvent.click(menuTrigger)
    fireEvent.click(await screen.findByRole("menuitem", { name: /Xóa bình luận/i }))
    fireEvent.click(await screen.findByRole("button", { name: /Xác nhận xóa/i }))
    await waitFor(() => {
      expect(mockDeleteDiscussionApi).toHaveBeenCalledWith("c-qa-1")
    })

    await flushMicrotasks()
    expect(mockToastError).toHaveBeenCalledTimes(3)
    expect(unhandledRejections).toHaveLength(0)
  })
})
