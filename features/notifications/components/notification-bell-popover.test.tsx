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
import { NotificationBellPopover } from "./notification-bell-popover"
import {
  listNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from "@/lib/api/notifications"
import { useAuthStore } from "@/stores/auth.store"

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

vi.mock("@/lib/api/notifications", () => ({
  listNotificationsApi: vi.fn(),
  markNotificationReadApi: vi.fn(),
  markAllNotificationsReadApi: vi.fn(),
}))

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("NotificationBellPopover", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().logout()
  })

  afterEach(() => {
    cleanup()
  })

  it("không crash và trả về null khi không có QueryClientProvider hoặc chưa đăng nhập", () => {
    const { container: noQc } = render(<NotificationBellPopover />)
    expect(noQc.firstChild).toBeNull()

    const { container: noAuth } = renderWithQuery(<NotificationBellPopover />)
    expect(noAuth.firstChild).toBeNull()
  })

  it("hiển thị badge số chưa đọc, mở danh sách, đánh dấu đã đọc và điều hướng an toàn", async () => {
    useAuthStore.getState().setAuth(
      {
        id: "u1",
        email: "s1@ieltslovers.local",
        fullName: "Học viên 1",
        role: "student",
        status: "active",
      },
      "token-1"
    )

    vi.mocked(listNotificationsApi).mockResolvedValue({
      items: [
        {
          id: "n-1",
          type: "grading_done",
          title: "Giáo viên đã chấm xong Writing",
          body: "Nhấn để xem nhận xét chi tiết bài thi của bạn.",
          linkUrl: "/student/results/att-1",
          isRead: false,
          createdAt: "2026-12-08T10:00:00.000Z",
        },
        {
          id: "n-2",
          type: "system",
          title: "Thông báo hệ thống",
          body: "Liên kết ngoài không hợp lệ sẽ bị bỏ qua.",
          linkUrl: "https://evil.example.com/phish",
          isRead: false,
          createdAt: "2026-12-08T09:00:00.000Z",
        },
      ],
      unreadCount: 2,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    })

    vi.mocked(markNotificationReadApi).mockResolvedValue({
      id: "n-1",
      type: "grading_done",
      title: "Giáo viên đã chấm xong Writing",
      body: "Nhấn để xem nhận xét chi tiết bài thi của bạn.",
      linkUrl: "/student/results/att-1",
      isRead: true,
      createdAt: "2026-12-08T10:00:00.000Z",
    })
    vi.mocked(markAllNotificationsReadApi).mockResolvedValue({ updatedCount: 2 })

    renderWithQuery(<NotificationBellPopover />)

    const bellBtn = await screen.findByRole("button", {
      name: /Thông báo \(2 chưa đọc\)/i,
    })
    expect(screen.getByText("2")).toBeTruthy()

    fireEvent.click(bellBtn)

    expect(
      await screen.findByText("Giáo viên đã chấm xong Writing")
    ).toBeTruthy()

    // Unsafe external link notification renders as button (no external <a>) and marks read
    const unsafeBtn = screen
      .getByText("Thông báo hệ thống")
      .closest("button")
    expect(unsafeBtn).toBeTruthy()
    expect(
      screen.getByText("Thông báo hệ thống").closest("a")
    ).toBeNull()
    fireEvent.click(unsafeBtn!)
    await waitFor(() => {
      expect(markNotificationReadApi).toHaveBeenCalledWith("n-2")
    })

    // Reopen popover & verify safe relative link renders <a href="/student/results/att-1"> and marks read on click
    fireEvent.click(bellBtn)
    const safeLink = (
      await screen.findByText("Giáo viên đã chấm xong Writing")
    ).closest("a")
    expect(safeLink).toBeTruthy()
    expect(safeLink?.getAttribute("href")).toBe("/student/results/att-1")
    fireEvent.click(safeLink!)
    await waitFor(() => {
      expect(markNotificationReadApi).toHaveBeenCalledWith("n-1")
    })

    // Reopen & click "Đánh dấu đã đọc tất cả"
    fireEvent.click(bellBtn)
    fireEvent.click(
      await screen.findByRole("button", { name: /Đánh dấu đã đọc tất cả/i })
    )
    await waitFor(() => {
      expect(markAllNotificationsReadApi).toHaveBeenCalledTimes(1)
    })
  })

  it("chặn control chars (/\\t/, /\\n/, /\\r/) và backslash trong linkUrl thông báo", async () => {
    useAuthStore.getState().setAuth(
      {
        id: "u1",
        email: "s1@ieltslovers.local",
        fullName: "Học viên 1",
        role: "student",
        status: "active",
      },
      "token-1"
    )

    vi.mocked(listNotificationsApi).mockResolvedValue({
      items: [
        {
          id: "n-tab",
          type: "system",
          title: "Link chứa tab",
          body: "Kiểm tra chặn /\\t/evil.com",
          linkUrl: "/\t/evil.com",
          isRead: false,
          createdAt: "2026-12-08T10:00:00.000Z",
        },
        {
          id: "n-nl",
          type: "system",
          title: "Link chứa newline",
          body: "Kiểm tra chặn /\\n/evil.com",
          linkUrl: "/\n/evil.com",
          isRead: false,
          createdAt: "2026-12-08T09:30:00.000Z",
        },
        {
          id: "n-cr",
          type: "system",
          title: "Link chứa CR",
          body: "Kiểm tra chặn /\\r/evil.com",
          linkUrl: "/\r/evil.com",
          isRead: false,
          createdAt: "2026-12-08T09:00:00.000Z",
        },
      ],
      unreadCount: 3,
      pagination: { page: 1, limit: 20, total: 3, totalPages: 1 },
    })

    renderWithQuery(<NotificationBellPopover />)

    const bellBtn = await screen.findByRole("button", {
      name: /Thông báo \(3 chưa đọc\)/i,
    })
    fireEvent.click(bellBtn)

    for (const title of ["Link chứa tab", "Link chứa newline", "Link chứa CR"]) {
      const node = await screen.findByText(title)
      expect(node.closest("a")).toBeNull()
      expect(node.closest("button")).toBeTruthy()
    }
  })
})
