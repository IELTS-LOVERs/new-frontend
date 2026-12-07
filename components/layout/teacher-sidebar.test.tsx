import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TeacherSidebarContent } from "./teacher-sidebar"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import type { User } from "@/lib/api/types"

let mockPathname = "/teacher"
const mockUsePendingGradingQuery = vi.fn()

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: ({ href = "/" }: { href?: string }) => <a href={href}>IELTS LOVERs</a>,
}))

vi.mock("@/hooks/use-auth", () => ({
  useLogoutMutation: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock("@/hooks/use-grading", () => ({
  usePendingGradingQuery: (...args: unknown[]) => mockUsePendingGradingQuery(...args),
}))

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
}))

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <span role="tooltip">{children}</span>
  ),
}))

function makeUser(role: User["role"], teacherProfile?: User["teacherProfile"]): User {
  return {
    id: `user-${role}`,
    fullName: role === "admin" ? "Quản trị Hệ thống" : "Cô Lan",
    email: `${role}@ieltslovers.local`,
    role,
    ...(teacherProfile ? { teacherProfile } : {}),
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockPathname = "/teacher"
  localStorage.clear()
  useAuthStore.getState().logout()
  useSidebarStore.getState().setCollapsed(false)
  useSidebarStore.getState().setCommandPaletteOpen(false)
  mockUsePendingGradingQuery.mockReset()
  mockUsePendingGradingQuery.mockReturnValue({
    data: { items: [], totalPending: 0 },
  })
})

afterEach(() => {
  cleanup()
})

describe("TeacherSidebarContent", () => {
  it("renders 4 workflow navGroups with Học liệu split into 2 canonical items", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    const text = document.body.textContent ?? ""
    const expectedGroupTitles = [
      "Tổng quan & Phân tích",
      "Lớp học & Học viên",
      "Giao bài & Chấm điểm",
      "Học liệu",
    ]

    let lastPos = -1
    for (const title of expectedGroupTitles) {
      expect(screen.getByText(title)).toBeTruthy()
      const pos = text.indexOf(title)
      expect(pos).toBeGreaterThan(lastPos)
      lastPos = pos
    }

    expect(screen.queryByText("Dashboard")).toBeNull()
    expect(screen.getByText("Tổng quan").closest("a")?.getAttribute("href")).toBe("/teacher")
    expect(screen.getByText("Thống kê & Phân tích").closest("a")?.getAttribute("href")).toBe(
      "/teacher/analytics"
    )
    expect(screen.getByText("Lớp học").closest("a")?.getAttribute("href")).toBe("/teacher/classes")
    expect(screen.getByText("Học viên").closest("a")?.getAttribute("href")).toBe("/teacher/students")
    expect(screen.getByText("Giao bài").closest("a")?.getAttribute("href")).toBe(
      "/teacher/assignments"
    )
    expect(screen.getByText("Bài nộp & Chấm điểm").closest("a")?.getAttribute("href")).toBe(
      "/teacher/submissions"
    )
    expect(screen.getByText("Đề thi & Bộ đề").closest("a")?.getAttribute("href")).toBe(
      "/teacher/materials/exams"
    )
    expect(screen.getByText("Ngân hàng & Kho tệp").closest("a")?.getAttribute("href")).toBe(
      "/teacher/materials/bank"
    )
  })

  it("renders quick-create Vietnamese labels and points Câu hỏi mới to the new materials bank hub", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    const quickCreateBtn = screen.getByRole("button", { name: "Tạo mới nhanh" })
    expect(quickCreateBtn.getAttribute("data-variant")).toBe("outline")
    expect(quickCreateBtn.getAttribute("data-size")).toBe("icon-sm")

    expect(screen.getByText("Đề thi mới").closest("a")?.getAttribute("href")).toBe(
      "/teacher/exams/new"
    )
    expect(screen.getByText("Câu hỏi mới").closest("a")?.getAttribute("href")).toBe(
      "/teacher/materials/bank?tab=questions&open=new"
    )
    expect(screen.getByText("Lớp học mới").closest("a")?.getAttribute("href")).toBe(
      "/teacher/classes?action=create"
    )
    expect(screen.getByText("Giao bài tập").closest("a")?.getAttribute("href")).toBe(
      "/teacher/assignments?action=assign"
    )
  })

  it("never renders Admin section inside TeacherSidebar even when logged in as admin", () => {
    mockPathname = "/teacher/materials/exams"
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<TeacherSidebarContent />)

    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.queryByText("Quản trị hệ thống")).toBeNull()
    expect(screen.queryByText("Tổng quan hệ thống")).toBeNull()
    expect(screen.queryByText("Quản lý người dùng")).toBeNull()
    expect(screen.getByText("Quản trị viên")).toBeTruthy()
  })

  it("renders tabular-nums pendingGradingCount badge on Bài nộp & Chấm điểm", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    mockUsePendingGradingQuery.mockReturnValue({
      data: { items: [], totalPending: 14 },
    })

    render(<TeacherSidebarContent />)

    const submissionsLink = screen.getByText("Bài nộp & Chấm điểm").closest("a")
    expect(submissionsLink?.textContent).toContain("14")
    const badge = submissionsLink?.querySelector('[data-slot="badge"]')
    expect(badge?.className).toContain("tabular-nums")
  })

  it("activates Materials items across both new and legacy route prefixes", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")

    mockPathname = "/teacher/collections/col-1"
    const { rerender } = render(<TeacherSidebarContent />)
    expect(screen.getByText("Đề thi & Bộ đề").closest("a")?.className).toContain("bg-surface")
    expect(screen.getByText("Ngân hàng & Kho tệp").closest("a")?.className).not.toContain(
      "bg-surface"
    )

    mockPathname = "/teacher/media"
    rerender(<TeacherSidebarContent />)
    expect(screen.getByText("Ngân hàng & Kho tệp").closest("a")?.className).toContain("bg-surface")

    mockPathname = "/teacher/grading/attempt-1"
    rerender(<TeacherSidebarContent />)
    expect(screen.getByText("Bài nộp & Chấm điểm").closest("a")?.className).toContain("bg-surface")
  })

  it("opens CommandPalette from the pinned Tìm kiếm… ⌘K button", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    const searchBtn = screen.getByRole("button", { name: "Tìm kiếm nhanh (⌘K)" })
    expect(searchBtn.textContent).toContain("Tìm kiếm…")
    expect(searchBtn.textContent).toContain("⌘K")

    fireEvent.click(searchBtn)
    expect(useSidebarStore.getState().commandPaletteOpen).toBe(true)
  })

  it("renders collapsed tooltips and aria-labels for teacher items", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    useSidebarStore.getState().setCollapsed(true)

    render(<TeacherSidebarContent />)

    expect(screen.queryByText("Tổng quan & Phân tích")).toBeNull()
    expect(screen.getByRole("button", { name: "Mở rộng thanh điều hướng (Ctrl+B)" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Tìm kiếm nhanh (⌘K)" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Đề thi & Bộ đề" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Ngân hàng & Kho tệp" })).toBeTruthy()
  })

  it("hides collapse toggle button and forces expanded layout when isMobile is true", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    useSidebarStore.getState().setCollapsed(true)

    render(<TeacherSidebarContent isMobile />)

    expect(screen.queryByRole("button", { name: /thanh điều hướng/i })).toBeNull()
    expect(screen.getByText("Tổng quan & Phân tích")).toBeTruthy()
    expect(screen.getByText("Học liệu")).toBeTruthy()
  })

  it("shows Chuyển sang Quản trị link to /admin only for admin users", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    const { unmount } = render(<TeacherSidebarContent />)
    expect(screen.queryByRole("link", { name: "Chuyển sang Quản trị" })).toBeNull()
    unmount()

    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<TeacherSidebarContent />)
    const adminSwitch = screen.getByRole("link", { name: "Chuyển sang Quản trị" })
    expect(adminSwitch.getAttribute("href")).toBe("/admin")
  })

  it("filters sidebar for grader teachers to only Bài nộp & Chấm điểm and Lớp học & Học viên", () => {
    mockPathname = "/teacher/submissions"
    useAuthStore.getState().setAuth(
      makeUser("teacher", {
        mode: "grader",
        assignedClassIds: ["c1"],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      }),
      "token-grader"
    )
    mockUsePendingGradingQuery.mockReturnValue({
      data: { items: [], totalPending: 5 },
    })

    render(<TeacherSidebarContent />)

    // Kept items
    const submissionsLink = screen.getByText("Bài nộp & Chấm điểm").closest("a")
    expect(submissionsLink?.getAttribute("href")).toBe("/teacher/submissions")
    expect(submissionsLink?.textContent).toContain("5")
    expect(screen.getByText("Lớp học").closest("a")?.getAttribute("href")).toBe("/teacher/classes")
    expect(screen.getByText("Học viên").closest("a")?.getAttribute("href")).toBe("/teacher/students")
    expect(screen.getByText("Giáo viên chấm bài")).toBeTruthy()
    expect(screen.getByRole("link", { name: /IELTS LOVERs/i }).getAttribute("href")).toBe(
      "/teacher/submissions"
    )

    // Hidden items for grader
    expect(screen.queryByText("Tổng quan")).toBeNull()
    expect(screen.queryByText("Tổng quan & Phân tích")).toBeNull()
    expect(screen.queryByText("Thống kê & Phân tích")).toBeNull()
    expect(screen.queryByText("Giao bài")).toBeNull()
    expect(screen.queryByText("Học liệu")).toBeNull()
    expect(screen.queryByText("Đề thi & Bộ đề")).toBeNull()
    expect(screen.queryByText("Ngân hàng & Kho tệp")).toBeNull()
    expect(screen.queryByRole("button", { name: "Tạo mới nhanh" })).toBeNull()
  })

  it("keeps full sidebar identical when teacherProfile.mode is full", () => {
    useAuthStore.getState().setAuth(
      makeUser("teacher", {
        mode: "full",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      }),
      "token-full"
    )

    render(<TeacherSidebarContent />)

    expect(screen.getByText("Tổng quan")).toBeTruthy()
    expect(screen.getByText("Học liệu")).toBeTruthy()
    expect(screen.getByText("Đề thi & Bộ đề")).toBeTruthy()
    expect(screen.getByText("Giao bài")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Tạo mới nhanh" })).toBeTruthy()
  })
})
