import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TeacherSidebarContent } from "./teacher-sidebar"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import type { User } from "@/lib/api/types"

let mockPathname = "/teacher"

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

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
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

function makeUser(role: User["role"]): User {
  return {
    id: `user-${role}`,
    fullName: role === "admin" ? "Quản trị Hệ thống" : "Cô Lan",
    email: `${role}@ieltslovers.local`,
    role,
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
})

afterEach(() => {
  cleanup()
})

describe("TeacherSidebarContent", () => {
  it("renders reorganized workflow navGroups in Vietnamese order including analytics and collections", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    const text = document.body.textContent ?? ""
    const expectedGroupTitles = [
      "Tổng quan & Phân tích",
      "Lớp học & Học viên",
      "Giao bài & Chấm điểm",
      "Học liệu & Đề thi",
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
    expect(screen.getByText("Thống kê & Phân tích").closest("a")?.getAttribute("href")).toBe("/teacher/analytics")
    expect(screen.getByText("Lớp học").closest("a")?.getAttribute("href")).toBe("/teacher/classes")
    expect(screen.getByText("Học viên").closest("a")?.getAttribute("href")).toBe("/teacher/students")
    expect(screen.getByText("Giao bài").closest("a")?.getAttribute("href")).toBe("/teacher/assignments")
    expect(screen.getByText("Bài nộp & Chấm điểm").closest("a")?.getAttribute("href")).toBe("/teacher/submissions")
    expect(screen.getByText("Ngân hàng câu hỏi").closest("a")?.getAttribute("href")).toBe("/teacher/questions")
    expect(screen.getByText("Kho đề thi").closest("a")?.getAttribute("href")).toBe("/teacher/exams")
    expect(screen.getByText("Luyện tập").closest("a")?.getAttribute("href")).toBe("/teacher/practices")
    expect(screen.getByText("Bộ đề").closest("a")?.getAttribute("href")).toBe("/teacher/collections")
    expect(screen.getByText("Kho tệp").closest("a")?.getAttribute("href")).toBe("/teacher/media")
  })

  it("renders quick-create Vietnamese labels without English suffixes and preserves deep-links", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    expect(screen.queryByText(/\(Exam\)/i)).toBeNull()
    expect(screen.queryByText(/\(Question\)/i)).toBeNull()
    expect(screen.queryByText(/\(Class\)/i)).toBeNull()
    expect(screen.queryByText(/\(Assign\)/i)).toBeNull()

    expect(screen.getByText("Đề thi mới").closest("a")?.getAttribute("href")).toBe("/teacher/exams/new")
    expect(screen.getByText("Câu hỏi mới").closest("a")?.getAttribute("href")).toBe("/teacher/questions?open=new")
    expect(screen.getByText("Lớp học mới").closest("a")?.getAttribute("href")).toBe("/teacher/classes?action=create")
    expect(screen.getByText("Giao bài tập").closest("a")?.getAttribute("href")).toBe("/teacher/assignments?action=assign")
  })

  it("hides Admin section for teachers even on admin paths and shows teacher footer subtitle", () => {
    mockPathname = "/admin/users"
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<TeacherSidebarContent />)

    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.queryByText("Tổng quan hệ thống")).toBeNull()
    expect(screen.getByText("Giáo viên phụ trách")).toBeTruthy()
  })

  it("renders Admin section for admins on teacher routes and shows admin footer subtitle", () => {
    mockPathname = "/teacher/exams"
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<TeacherSidebarContent />)

    expect(screen.getByText("Quản trị")).toBeTruthy()
    expect(screen.getByText("Tổng quan hệ thống").closest("a")?.getAttribute("href")).toBe("/admin")
    expect(screen.getByText("Người dùng").closest("a")?.getAttribute("href")).toBe("/admin/users")
    expect(screen.getByText("Quản trị viên")).toBeTruthy()
  })

  it("applies exact matching on /teacher and /admin, and prefix matching on /admin/users and /teacher/grading", () => {
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")

    mockPathname = "/teacher/analytics"
    const { rerender } = render(<TeacherSidebarContent />)
    expect(screen.getByText("Thống kê & Phân tích").closest("a")?.className).toContain("bg-secondary")
    expect(screen.getByText("Tổng quan").closest("a")?.className).not.toContain("bg-secondary")

    mockPathname = "/teacher/grading/attempt-1"
    rerender(<TeacherSidebarContent />)
    expect(screen.getByText("Bài nộp & Chấm điểm").closest("a")?.className).toContain("bg-secondary")

    mockPathname = "/admin"
    rerender(<TeacherSidebarContent />)
    expect(screen.getByText("Tổng quan hệ thống").closest("a")?.className).toContain("bg-secondary")
    expect(screen.getByText("Người dùng").closest("a")?.className).not.toContain("bg-secondary")

    mockPathname = "/admin/students/stu-1/progress"
    rerender(<TeacherSidebarContent />)
    expect(screen.getByText("Người dùng").closest("a")?.className).toContain("bg-secondary")
    expect(screen.getByText("Tổng quan hệ thống").closest("a")?.className).not.toContain("bg-secondary")
  })

  it("renders collapsed tooltips and aria-labels for admin and teacher items", () => {
    mockPathname = "/admin/users"
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    useSidebarStore.getState().setCollapsed(true)

    render(<TeacherSidebarContent />)

    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.getByRole("button", { name: "Mở rộng thanh điều hướng (Ctrl+B)" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Tổng quan hệ thống" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Người dùng" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Thống kê & Phân tích" })).toBeTruthy()
  })

  it("hides collapse toggle button and forces expanded layout when isMobile is true", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    useSidebarStore.getState().setCollapsed(true)

    render(<TeacherSidebarContent isMobile />)

    expect(screen.queryByRole("button", { name: /thanh điều hướng/i })).toBeNull()
    expect(screen.getByText("Tổng quan & Phân tích")).toBeTruthy()
  })
})
