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
import { DiscussionPanel } from "./discussion-panel"

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

const mockListDiscussionsApi = vi.fn()
const mockGetDiscussionRepliesApi = vi.fn()
const mockCreateDiscussionApi = vi.fn()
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
  useAuthStore: (selector: (s: { user: User | null }) => unknown) =>
    selector({ user: mockCurrentUser }),
}))

vi.mock("@/lib/api/discussions", () => ({
  listDiscussionsApi: (...args: unknown[]) => mockListDiscussionsApi(...args),
  getDiscussionRepliesApi: (...args: unknown[]) =>
    mockGetDiscussionRepliesApi(...args),
  createDiscussionApi: (...args: unknown[]) => mockCreateDiscussionApi(...args),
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
    body: "Cho em hỏi câu 1 ạ?",
    isSpoiler: false,
    upvoteCount: 3,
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

describe("VOC-PLC-07: DiscussionPanel mutation rejections do not cause UnhandledPromiseRejection", () => {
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

  it("handles failed pinMutation (400 max pins) without unhandledRejection", async () => {
    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [makeComment({ id: "c-pin-fail", canModerate: true })],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockPinDiscussionApi.mockRejectedValueOnce(
      new ApiError(400, "MAX_PINNED_REACHED", "Chỉ được ghim tối đa 3 lời giải.")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const menuTrigger = await screen.findByRole("button", {
      name: /Thao tác bình luận/i,
    })
    fireEvent.pointerDown(menuTrigger)
    fireEvent.click(menuTrigger)

    const pinItem = await screen.findByRole("menuitem", {
      name: /Ghim lời giải/i,
    })
    fireEvent.click(pinItem)

    await waitFor(() => {
      expect(mockPinDiscussionApi).toHaveBeenCalledWith("c-pin-fail")
      expect(mockToastError).toHaveBeenCalledWith(
        "Chỉ được ghim tối đa 3 lời giải."
      )
    })
    await flushMicrotasks()
    expect(unhandledRejections).toHaveLength(0)
  })

  it("handles failed voteMutation in both PinnedExplanations and DiscussionItem without unhandledRejection", async () => {
    const pinnedComment = makeComment({
      id: "c-pinned-1",
      isPinned: true,
      upvoteCount: 10,
    })
    const regularComment = makeComment({
      id: "c-regular-1",
      isPinned: false,
      upvoteCount: 2,
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 2,
      pinned: [pinnedComment],
      items: [regularComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockToggleDiscussionVoteApi.mockRejectedValue(
      new ApiError(500, "INTERNAL_ERROR", "Không thể đánh dấu hữu ích.")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const voteButtons = await screen.findAllByRole("button", {
      name: /Hữu ích/i,
    })
    expect(voteButtons).toHaveLength(2)

    fireEvent.click(voteButtons[0]!)
    fireEvent.click(voteButtons[1]!)

    await waitFor(() => {
      expect(mockToggleDiscussionVoteApi).toHaveBeenCalledTimes(2)
      expect(mockToastError).toHaveBeenCalledWith("Không thể đánh dấu hữu ích.")
    })
    await flushMicrotasks()
    expect(unhandledRejections).toHaveLength(0)
  })

  it("handles failed deleteMutation, hideMutation, restoreMutation, and reportMutation without unhandledRejection", async () => {
    mockCurrentUser = makeUser({ id: "teacher-1", role: "teacher" })

    const visibleComment = makeComment({
      id: "c-vis",
      author: {
        id: "student-2",
        fullName: "Học viên B",
        role: "student",
        avatarUrl: null,
      },
      canEdit: false,
      canDelete: true,
      canModerate: true,
    })
    const hiddenComment = makeComment({
      id: "c-hid",
      status: "hidden",
      canEdit: false,
      canDelete: false,
      canModerate: true,
    })
    const pinnedToUnpin = makeComment({
      id: "c-unpin",
      isPinned: true,
      canEdit: false,
      canDelete: false,
      canModerate: true,
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 3,
      pinned: [pinnedToUnpin],
      items: [visibleComment, hiddenComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    mockDeleteDiscussionApi.mockRejectedValueOnce(
      new ApiError(403, "FORBIDDEN", "Không có quyền xóa.")
    )
    mockHideDiscussionApi.mockRejectedValueOnce(
      new ApiError(400, "BAD_REQUEST", "Không thể ẩn.")
    )
    mockRestoreDiscussionApi.mockRejectedValueOnce(
      new ApiError(500, "SERVER_ERROR", "Không thể khôi phục.")
    )
    mockUnpinDiscussionApi.mockRejectedValueOnce(
      new ApiError(400, "BAD_REQUEST", "Không thể bỏ ghim.")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const menuTriggers = await screen.findAllByRole("button", {
      name: /Thao tác bình luận/i,
    })
    expect(menuTriggers).toHaveLength(3)

    // 1. Unpin pinned comment fails
    fireEvent.pointerDown(menuTriggers[0]!)
    fireEvent.click(menuTriggers[0]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Bỏ ghim lời giải/i })
    )
    await waitFor(() => {
      expect(mockUnpinDiscussionApi).toHaveBeenCalledWith("c-unpin")
    })

    // 2. Delete visible comment fails
    fireEvent.pointerDown(menuTriggers[1]!)
    fireEvent.click(menuTriggers[1]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Xóa bình luận/i })
    )
    fireEvent.click(await screen.findByRole("button", { name: /Xác nhận xóa/i }))
    await waitFor(() => {
      expect(mockDeleteDiscussionApi).toHaveBeenCalledWith("c-vis")
    })

    // 3. Hide visible comment fails
    fireEvent.pointerDown(menuTriggers[1]!)
    fireEvent.click(menuTriggers[1]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Ẩn bình luận/i })
    )
    const reasonInput = await screen.findByLabelText(/Lý do ẩn bình luận/i)
    fireEvent.change(reasonInput, { target: { value: "Vi phạm" } })
    fireEvent.click(await screen.findByRole("button", { name: /Xác nhận ẩn/i }))
    await waitFor(() => {
      expect(mockHideDiscussionApi).toHaveBeenCalledWith("c-vis", "Vi phạm")
    })

    // 4. Restore hidden comment fails
    fireEvent.pointerDown(menuTriggers[2]!)
    fireEvent.click(menuTriggers[2]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Khôi phục bình luận/i })
    )
    await waitFor(() => {
      expect(mockRestoreDiscussionApi).toHaveBeenCalledWith("c-hid")
    })

    await flushMicrotasks()
    expect(mockToastError).toHaveBeenCalledTimes(4)
    expect(unhandledRejections).toHaveLength(0)
  })

  it("handles failed reportMutation and failed reply/edit submissions without unhandledRejection", async () => {
    mockCurrentUser = makeUser({
      id: "student-viewer",
      role: "student",
      teacherProfile: undefined,
    })

    const otherComment = makeComment({
      id: "c-report-1",
      author: {
        id: "student-other",
        fullName: "Bạn Khác",
        role: "student",
        avatarUrl: null,
      },
      canEdit: false,
      canDelete: false,
      canModerate: false,
    })
    const ownComment = makeComment({
      id: "c-own-edit",
      author: {
        id: "student-viewer",
        fullName: "Viewer",
        role: "student",
        avatarUrl: null,
      },
      canEdit: true,
      canDelete: false,
      canModerate: false,
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 2,
      pinned: [],
      items: [otherComment, ownComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    mockReportDiscussionApi.mockRejectedValueOnce(
      new ApiError(409, "ALREADY_REPORTED", "Bạn đã báo cáo bình luận này.")
    )
    mockCreateDiscussionApi.mockRejectedValueOnce(
      new ApiError(400, "BAD_REQUEST", "Phản hồi thất bại.")
    )
    mockUpdateDiscussionApi.mockRejectedValueOnce(
      new ApiError(403, "EDIT_WINDOW_EXPIRED", "Hết thời gian chỉnh sửa.")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    // 1. Report fails
    const menuTriggers = await screen.findAllByRole("button", {
      name: /Thao tác bình luận/i,
    })
    fireEvent.pointerDown(menuTriggers[0]!)
    fireEvent.click(menuTriggers[0]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Báo cáo vi phạm/i })
    )
    await waitFor(() => {
      expect(mockReportDiscussionApi).toHaveBeenCalledWith("c-report-1")
    })

    // 2. Reply fails (caught in DiscussionComposer)
    const replyBtns = screen.getAllByRole("button", { name: /^Trả lời$/i })
    fireEvent.click(replyBtns[0]!)
    const replyInput = screen.getByPlaceholderText(/Phản hồi @Bạn Khác/i)
    fireEvent.change(replyInput, { target: { value: "Thử phản hồi lỗi" } })
    fireEvent.submit(
      screen.getByRole("button", { name: /Gửi phản hồi/i }).closest("form")!
    )
    await waitFor(() => {
      expect(mockCreateDiscussionApi).toHaveBeenCalledTimes(1)
    })

    // 3. Edit fails (caught in DiscussionComposer)
    fireEvent.pointerDown(menuTriggers[1]!)
    fireEvent.click(menuTriggers[1]!)
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Chỉnh sửa/i })
    )
    const editInput = screen.getByPlaceholderText(/Chỉnh sửa nội dung bình luận/i)
    fireEvent.change(editInput, { target: { value: "Nội dung sửa mới" } })
    fireEvent.submit(
      screen.getByRole("button", { name: /Lưu chỉnh sửa/i }).closest("form")!
    )
    await waitFor(() => {
      expect(mockUpdateDiscussionApi).toHaveBeenCalledTimes(1)
    })

    await flushMicrotasks()
    expect(mockToastError).toHaveBeenCalledTimes(3)
    expect(unhandledRejections).toHaveLength(0)
  })

  it("handles failed loadMoreDiscussionReplies in DiscussionItem without unhandledRejection", async () => {
    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [
        makeComment({
          id: "c-more-replies",
          replyCount: 3,
          replies: [],
          canModerate: false,
          canEdit: false,
          canDelete: false,
        }),
      ],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockGetDiscussionRepliesApi.mockRejectedValueOnce(
      new ApiError(500, "INTERNAL_ERROR", "Không tải được phản hồi.")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const loadMoreBtn = await screen.findByRole("button", {
      name: /Xem thêm phản hồi \(3\)/i,
    })
    fireEvent.click(loadMoreBtn)

    await waitFor(() => {
      expect(mockGetDiscussionRepliesApi).toHaveBeenCalledWith(
        "c-more-replies",
        undefined,
        20
      )
    })
    await flushMicrotasks()
    expect(mockToastError).toHaveBeenCalledWith("Không tải được phản hồi.")
    expect(unhandledRejections).toHaveLength(0)
  })
})
