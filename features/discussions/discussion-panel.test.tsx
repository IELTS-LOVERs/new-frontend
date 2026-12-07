import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { TeacherExamDetail } from "@/lib/api/exams"
import type { BuilderExam, CommentDto, DiscussionListResponse, User } from "@/lib/api/types"
import { ExamSettingsPanel } from "@/features/exams/components/builder/exam-settings-panel"
import {
  toLocalExam,
  toUpdatePayload,
} from "@/features/exams/lib/exam-builder-helpers"
import { DiscussionPanel } from "./components/discussion-panel"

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
const mockToggleDiscussionVoteApi = vi.fn()
const mockPinDiscussionApi = vi.fn()
const mockUnpinDiscussionApi = vi.fn()
const mockHideDiscussionApi = vi.fn()
const mockRestoreDiscussionApi = vi.fn()
const mockDeleteDiscussionApi = vi.fn()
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
  getDiscussionRepliesApi: (...args: unknown[]) => mockGetDiscussionRepliesApi(...args),
  createDiscussionApi: (...args: unknown[]) => mockCreateDiscussionApi(...args),
  updateDiscussionApi: vi.fn(),
  deleteDiscussionApi: (...args: unknown[]) => mockDeleteDiscussionApi(...args),
  toggleDiscussionVoteApi: (...args: unknown[]) => mockToggleDiscussionVoteApi(...args),
  pinDiscussionApi: (...args: unknown[]) => mockPinDiscussionApi(...args),
  unpinDiscussionApi: (...args: unknown[]) => mockUnpinDiscussionApi(...args),
  hideDiscussionApi: (...args: unknown[]) => mockHideDiscussionApi(...args),
  restoreDiscussionApi: (...args: unknown[]) => mockRestoreDiscussionApi(...args),
  reportDiscussionApi: vi.fn(),
}))

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    onChange,
    ariaLabel,
  }: {
    onChange?: (doc: { type: "doc"; content: unknown[] }, plain: string) => void
    ariaLabel?: string
  }) => (
    <textarea
      aria-label={ariaLabel ?? "Soạn thảo nâng cao"}
      data-testid="mock-rich-editor"
      onChange={(e) =>
        onChange?.(
          {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: e.target.value }],
              },
            ],
          },
          e.target.value
        )
      }
    />
  ),
}))

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-student-1",
    email: "student@test.com",
    fullName: "Nguyễn Văn A",
    role: "student",
    status: "active",
    ...overrides,
  }
}

function makeComment(overrides: Partial<CommentDto> = {}): CommentDto {
  return {
    id: "c-1",
    examId: "exam-1",
    rootId: null,
    author: {
      id: "user-other",
      fullName: "Trần Thị B",
      role: "student",
      avatarUrl: null,
    },
    body: "Cho em hỏi câu 3 tại sao chọn B ạ?",
    isSpoiler: false,
    upvoteCount: 4,
    upvotedByMe: false,
    replyCount: 0,
    reportCount: 0,
    isPinned: false,
    status: "visible",
    createdAt: "2026-12-01T10:00:00.000Z",
    canEdit: false,
    canDelete: false,
    canModerate: false,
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

describe("DiscussionPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCurrentUser = makeUser()
  })

  afterEach(() => {
    cleanup()
  })

  it("renders locked state card without leaking comments when API returns 403 DISCUSSION_LOCKED", async () => {
    mockListDiscussionsApi.mockRejectedValueOnce(
      new ApiError(403, "DISCUSSION_LOCKED", "Locked", {
        locked: true,
        totalCount: 12,
      })
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" questionCount={10} />)

    expect(
      await screen.findByText(
        "Nộp bài (và được công bố kết quả) để xem 12 thảo luận và lời giải được ghim"
      )
    ).toBeTruthy()
    expect(screen.queryByPlaceholderText(/Đặt câu hỏi/i)).toBeNull()
    expect(screen.queryByText("Lời giải được ghim")).toBeNull()
  })

  it("passes lockedPreview=true and renders locked state cleanly when API returns 200 { locked: true }", async () => {
    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: true,
      totalCount: 7,
      pinned: [],
      items: [],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    renderWithQuery(<DiscussionPanel examId="exam-1" lockedPreview />)

    expect(
      await screen.findByText(
        "Nộp bài (và được công bố kết quả) để xem 7 thảo luận và lời giải được ghim"
      )
    ).toBeTruthy()
    expect(mockListDiscussionsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        examId: "exam-1",
        lockedPreview: true,
      })
    )
    expect(screen.queryByPlaceholderText(/Đặt câu hỏi/i)).toBeNull()
    expect(screen.queryByText("Lời giải được ghim")).toBeNull()
  })

  it("renders Vietnamese empty state with kubai icon when there are no comments", async () => {
    const emptyRes: DiscussionListResponse = {
      locked: false,
      totalCount: 0,
      pinned: [],
      items: [],
      nextCursor: null,
    }
    mockListDiscussionsApi.mockResolvedValueOnce(emptyRes)

    const { container } = renderWithQuery(
      <DiscussionPanel examId="exam-1" questionCount={10} />
    )

    expect(
      await screen.findByText("Chưa có thảo luận — hãy là người đầu tiên đặt câu hỏi")
    ).toBeTruthy()
    expect(container.querySelector("svg")).toBeTruthy()
  })

  it("renders pinned explanations with --brand-accent left border, role badges, RichDocView, and plain-text XSS safety", async () => {
    const pinnedTeacher = makeComment({
      id: "pin-1",
      isPinned: true,
      author: {
        id: "teacher-1",
        fullName: "Cô Minh",
        role: "teacher",
        avatarUrl: null,
      },
      body: "Đoạn B có từ khóa chính.",
      bodyDoc: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Giải thích chuẩn: ", marks: [{ type: "bold" }] },
              { type: "text", text: "Đoạn B nêu rõ nguyên nhân." },
            ],
          },
        ],
      },
    })

    const studentXssComment = makeComment({
      id: "c-xss",
      author: {
        id: "student-2",
        fullName: "Lê C",
        role: "admin",
        avatarUrl: null,
      },
      body: '<img src=x onerror=alert(1)> https://evil.example',
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 2,
      pinned: [pinnedTeacher],
      items: [studentXssComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    const { container } = renderWithQuery(
      <DiscussionPanel examId="exam-1" questionCount={10} />
    )

    expect(await screen.findByText("Lời giải được ghim")).toBeTruthy()
    const pinnedSection = screen.getByTestId("pinned-explanations")
    expect(pinnedSection.className).toContain("border-l-[var(--brand-accent)]")
    expect(screen.getByText("Giáo viên")).toBeTruthy()
    expect(screen.getByText("Quản trị")).toBeTruthy()
    expect(screen.getByText("Giải thích chuẩn:")).toBeTruthy()
    expect(screen.getByText("Đoạn B nêu rõ nguyên nhân.")).toBeTruthy()

    // Plain-text body is rendered as text node, never parsed as HTML or linkified
    expect(
      screen.getByText("<img src=x onerror=alert(1)> https://evil.example")
    ).toBeTruthy()
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector('a[href="https://evil.example"]')).toBeNull()
  })

  it("disables self-upvote on own comments and optimistically toggles upvote on others", async () => {
    const ownComment = makeComment({
      id: "c-own",
      author: {
        id: "user-student-1",
        fullName: "Nguyễn Văn A",
        role: "student",
        avatarUrl: null,
      },
      upvoteCount: 2,
    })
    const otherComment = makeComment({
      id: "c-other",
      author: {
        id: "user-other",
        fullName: "Bạn B",
        role: "student",
        avatarUrl: null,
      },
      upvoteCount: 5,
      upvotedByMe: false,
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 2,
      pinned: [],
      items: [ownComment, otherComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockToggleDiscussionVoteApi.mockResolvedValueOnce({
      upvoted: true,
      upvoteCount: 6,
    })

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const voteButtons = await screen.findAllByRole("button", { name: /Hữu ích/i })
    expect((voteButtons[0] as HTMLButtonElement).disabled).toBe(true)
    expect((voteButtons[1] as HTMLButtonElement).disabled).toBe(false)

    fireEvent.click(voteButtons[1])
    await waitFor(() => {
      expect(mockToggleDiscussionVoteApi).toHaveBeenCalledWith("c-other")
    })
    expect(voteButtons[1].textContent).toContain("6")
  })

  it("loads 1-level replies on click and attaches reply-to-reply to rootId with @AuthorName", async () => {
    const rootComment = makeComment({
      id: "root-1",
      replyCount: 4,
      replies: [
        makeComment({
          id: "rep-1",
          rootId: "root-1",
          author: {
            id: "u-rep-1",
            fullName: "Minh Anh",
            role: "student",
            avatarUrl: null,
          },
          body: "Mình cũng thắc mắc câu này.",
        }),
      ],
    })

    mockListDiscussionsApi.mockResolvedValue({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [rootComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    mockGetDiscussionRepliesApi.mockResolvedValueOnce({
      items: [
        makeComment({
          id: "rep-2",
          rootId: "root-1",
          author: {
            id: "u-rep-2",
            fullName: "Tuấn",
            role: "student",
            avatarUrl: null,
          },
          body: "Xem lại đoạn 2 nhé.",
        }),
      ],
      nextCursor: null,
    })

    mockCreateDiscussionApi.mockResolvedValueOnce(
      makeComment({
        id: "rep-new",
        rootId: "root-1",
        replyToUserId: "u-rep-1",
        replyToName: "Minh Anh",
        body: "@Minh Anh cảm ơn bạn",
      })
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const loadMoreBtn = await screen.findByRole("button", {
      name: /Xem thêm phản hồi/i,
    })
    fireEvent.click(loadMoreBtn)

    await waitFor(() => {
      expect(mockGetDiscussionRepliesApi).toHaveBeenCalledWith("root-1", undefined, 20)
    })
    expect(await screen.findByText("Xem lại đoạn 2 nhé.")).toBeTruthy()

    // Reply to a reply ("Minh Anh")
    const replyButtons = screen.getAllByRole("button", { name: /^Trả lời$/i })
    fireEvent.click(replyButtons[1])

    const replyInput = screen.getByPlaceholderText(/Phản hồi @Minh Anh/i)
    fireEvent.change(replyInput, { target: { value: "@Minh Anh cảm ơn bạn" } })
    const replyBtn = screen.getByRole("button", { name: /Gửi phản hồi/i })
    fireEvent.submit(replyBtn.closest("form")!)

    await waitFor(() => {
      expect(mockCreateDiscussionApi).toHaveBeenCalledWith(
        expect.objectContaining({
          examId: "exam-1",
          rootId: "root-1",
          replyToUserId: "u-rep-1",
          body: "@Minh Anh cảm ơn bạn",
        })
      )
    })
  })

  it("hides root composer & moderation/pin/bodyDoc tools for grader teacher while allowing replies", async () => {
    mockCurrentUser = makeUser({
      id: "grader-1",
      role: "teacher",
      fullName: "GV Chấm",
      teacherProfile: {
        mode: "grader",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      },
    })

    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [makeComment({ id: "root-1", canModerate: false })],
      nextCursor: null,
    } satisfies DiscussionListResponse)

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    expect(await screen.findByText("Cho em hỏi câu 3 tại sao chọn B ạ?")).toBeTruthy()
    // Root composer and RichText tab are hidden for grader
    expect(screen.queryByPlaceholderText(/Đặt câu hỏi hoặc chia sẻ/i)).toBeNull()
    expect(screen.queryByRole("tab", { name: /Định dạng nâng cao/i })).toBeNull()
    // Reply button is available
    expect(screen.getByRole("button", { name: /^Trả lời$/i })).toBeTruthy()
    // Grader has no moderation actions (Pin, Hide, Delete)
    const menuBtn = screen.queryByRole("button", { name: /Thao tác bình luận/i })
    if (menuBtn) {
      fireEvent.pointerDown(menuBtn)
      fireEvent.click(menuBtn)
      expect(screen.queryByRole("menuitem", { name: /Ghim lời giải/i })).toBeNull()
      expect(screen.queryByRole("menuitem", { name: /Ẩn bình luận/i })).toBeNull()
      expect(screen.queryByRole("menuitem", { name: /Xóa bình luận/i })).toBeNull()
    }
  })

  it("shows RichText bodyDoc tab and Pin/Hide AlertDialog moderation for full teacher/admin", async () => {
    mockCurrentUser = makeUser({
      id: "teacher-full-1",
      role: "teacher",
      fullName: "GV Full",
      teacherProfile: {
        mode: "full",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      },
    })

    const studentComment = makeComment({
      id: "c-mod-1",
      canModerate: true,
      canEdit: true,
      canDelete: true,
    })

    mockListDiscussionsApi.mockResolvedValue({
      locked: false,
      totalCount: 1,
      pinned: [],
      items: [studentComment],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockHideDiscussionApi.mockResolvedValueOnce({
      ...studentComment,
      status: "hidden",
      moderationReason: "Spam quảng cáo",
    })

    renderWithQuery(<DiscussionPanel examId="exam-1" questionCount={5} />)

    expect(await screen.findByRole("tab", { name: /Định dạng nâng cao/i })).toBeTruthy()

    // Open moderation menu
    const menuTrigger = screen.getByRole("button", { name: /Thao tác bình luận/i })
    fireEvent.pointerDown(menuTrigger)
    fireEvent.click(menuTrigger)

    const hideMenuItem = await screen.findByRole("menuitem", { name: /Ẩn bình luận/i })
    fireEvent.click(hideMenuItem)

    const reasonInput = await screen.findByLabelText(/Lý do ẩn/i)
    fireEvent.change(reasonInput, { target: { value: "Spam quảng cáo" } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận ẩn/i }))

    await waitFor(() => {
      expect(mockHideDiscussionApi).toHaveBeenCalledWith("c-mod-1", "Spam quảng cáo")
    })
  })

  it("shows exact Vietnamese rate-limit toast when create returns 429", async () => {
    mockListDiscussionsApi.mockResolvedValueOnce({
      locked: false,
      totalCount: 0,
      pinned: [],
      items: [],
      nextCursor: null,
    } satisfies DiscussionListResponse)
    mockCreateDiscussionApi.mockRejectedValueOnce(
      new ApiError(429, "TOO_MANY_REQUESTS", "Too many requests")
    )

    renderWithQuery(<DiscussionPanel examId="exam-1" />)

    const textarea = await screen.findByPlaceholderText(/Đặt câu hỏi hoặc chia sẻ/i)
    fireEvent.change(textarea, { target: { value: "Câu hỏi kiểm tra rate limit" } })
    const submitBtn = screen.getByRole("button", { name: /Gửi thảo luận/i })
    fireEvent.submit(submitBtn.closest("form")!)

    await waitFor(() => {
      expect(mockCreateDiscussionApi).toHaveBeenCalledTimes(1)
    })
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Bạn đăng quá nhanh, thử lại sau ít phút"
      )
    })
  })
})

describe("ExamSettingsPanel & builder round-trip for purpose & discussionEnabled", () => {
  afterEach(() => {
    cleanup()
  })

  it("round-trips purpose and discussionEnabled through toLocalExam and toUpdatePayload", () => {
    const detail: TeacherExamDetail = {
      id: "507f1f77bcf86cd799439011",
      title: "Placement Exam 1",
      durationMinutes: 60,
      status: "draft",
      kind: "mock",
      purpose: "placement",
      discussionEnabled: false,
      sections: [],
    }

    const local = toLocalExam(detail)
    expect(local.purpose).toBe("placement")
    expect(local.discussionEnabled).toBe(false)

    const payload = toUpdatePayload(local, "", "")
    expect(payload.purpose).toBe("placement")
    expect(payload.discussionEnabled).toBe(false)
  })

  it("renders Mục đích đề Select for mock exams and Bật thảo luận (Practice) Switch for practice exams", () => {
    const onUpdateExam = vi.fn()
    const baseExam: BuilderExam = {
      id: "exam-b1",
      title: "Test Practice",
      durationMinutes: 30,
      status: "draft",
      kind: "practice",
      purpose: "standard",
      discussionEnabled: true,
      sections: [],
    }

    const { rerender } = render(
      <ExamSettingsPanel
        exam={baseExam}
        examReadonly={false}
        openAt=""
        closeAt=""
        issues={[]}
        errors={[]}
        warnings={[]}
        onUpdateExam={onUpdateExam}
        onChangeOpenAt={vi.fn()}
        onChangeCloseAt={vi.fn()}
        onOpenSharedAudioPicker={vi.fn()}
        onOpenBandDialog={vi.fn()}
        onOpenBannerPicker={vi.fn()}
        onSelectSection={vi.fn()}
      />
    )

    expect(screen.getByText("Mục đích đề")).toBeTruthy()
    const discussionSwitch = screen.getByRole("switch", {
      name: /Bật thảo luận \(Practice\)/i,
    })
    expect(discussionSwitch.getAttribute("aria-checked")).toBe("true")
    fireEvent.click(discussionSwitch)
    expect(onUpdateExam).toHaveBeenCalledWith({ discussionEnabled: false })

    rerender(
      <ExamSettingsPanel
        exam={{ ...baseExam, kind: "mock", purpose: "placement" }}
        examReadonly={false}
        openAt=""
        closeAt=""
        issues={[]}
        errors={[]}
        warnings={[]}
        onUpdateExam={onUpdateExam}
        onChangeOpenAt={vi.fn()}
        onChangeCloseAt={vi.fn()}
        onOpenSharedAudioPicker={vi.fn()}
        onOpenBandDialog={vi.fn()}
        onOpenBannerPicker={vi.fn()}
        onSelectSection={vi.fn()}
      />
    )

    expect(screen.queryByRole("switch", { name: /Bật thảo luận/i })).toBeNull()
    expect(screen.getByText("Kiểm tra đầu vào")).toBeTruthy()
  })
})
