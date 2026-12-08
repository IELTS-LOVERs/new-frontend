import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AdminSidebarContent } from "./admin-sidebar"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import type { User } from "@/lib/api/types"

let mockPathname = "/admin"
const mockPush = vi.fn()
const mockUseUsersQuery = vi.fn()
const mockUseAntiCheatTriageQuery = vi.fn()
const mockSetTheme = vi.fn()

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: mockSetTheme }),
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

vi.mock("@/hooks/use-admin", () => ({
  useUsersQuery: (...args: unknown[]) => mockUseUsersQuery(...args),
  useAntiCheatTriageQuery: (...args: unknown[]) =>
    mockUseAntiCheatTriageQuery(...args),
}))

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({
    children,
    onSelect,
  }: {
    children: React.ReactNode
    onSelect?: (event: { preventDefault: () => void }) => void
  }) => (
    <div
      onClick={() => onSelect?.({ preventDefault: () => {} })}
    >
      {children}
    </div>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <span role="tooltip">{children}</span>
  ),
}))

function makeAdmin(): User {
  return {
    id: "admin-1",
    fullName: "Quản trị Hệ thống",
    email: "admin@ieltslovers.local",
    role: "admin",
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockPathname = "/admin"
  localStorage.clear()
  useAuthStore.getState().setAuth(makeAdmin(), "token-a")
  useSidebarStore.getState().setCollapsed(false)
  useSidebarStore.getState().setCommandPaletteOpen(false)
  mockSetTheme.mockReset()
  mockUseUsersQuery.mockReset()
  mockUseAntiCheatTriageQuery.mockReset()
  mockUseUsersQuery.mockReturnValue({
    data: { items: [], meta: { total: 5, page: 1, limit: 1, totalPages: 5 } },
  })
  mockUseAntiCheatTriageQuery.mockReturnValue({
    data: {
      items: [{ attemptId: "att-1" }],
      meta: { total: 2, page: 1, limit: 1, totalPages: 2 },
    },
  })
})

afterEach(() => {
  cleanup()
})

describe("AdminSidebarContent", () => {
  it("renders independent Admin navigation and account links", () => {
    render(<AdminSidebarContent />)

    expect(screen.getByText("Quản trị hệ thống")).toBeTruthy()
    expect(screen.getByText("Tổng quan hệ thống").closest("a")?.getAttribute("href")).toBe("/admin")
    expect(screen.getByText("Quản lý người dùng").closest("a")?.getAttribute("href")).toBe(
      "/admin/users"
    )
    expect(
      screen.getByText("Giám sát & Chống gian lận").closest("a")?.getAttribute("href")
    ).toBe("/admin/monitoring")
    expect(
      screen.getByText("AI & Hạn mức").closest("a")?.getAttribute("href")
    ).toBe("/admin/ai")
    expect(
      screen.getByText("Thanh toán & Gói PRO").closest("a")?.getAttribute("href")
    ).toBe("/admin/billing")
    expect(screen.queryByText("Mở Không gian Giáo viên")).toBeNull()
    expect(document.querySelector('a[href^="/teacher"]')).toBeNull()
    expect(screen.getByText("Cài đặt tài khoản").closest("a")?.getAttribute("href")).toBe("/admin/settings")

    expect(screen.queryByText("Đề thi & Bộ đề")).toBeNull()
    expect(screen.queryByText("Ngân hàng & Kho tệp")).toBeNull()
    expect(screen.queryByText("Lớp học & Học viên")).toBeNull()
  })

  it("renders tabular-nums badges for pending users and suspicious attempts", () => {
    render(<AdminSidebarContent />)

    const usersLink = screen.getByText("Quản lý người dùng").closest("a")
    expect(usersLink?.textContent).toContain("5")
    expect(usersLink?.querySelector('[data-slot="badge"]')?.className).toContain("tabular-nums")

    const monitoringLink = screen.getByText("Giám sát & Chống gian lận").closest("a")
    expect(monitoringLink?.textContent).toContain("2")
    expect(monitoringLink?.querySelector('[data-slot="badge"]')?.className).toContain(
      "tabular-nums"
    )
    expect(mockUseAntiCheatTriageQuery).toHaveBeenCalledWith(
      { riskTier: "actionable", reviewStatus: "pending", limit: 1 },
      true
    )
  })

  it("hides suspicious badge when count is 0 and activates /admin/students under Quản lý người dùng", () => {
    mockPathname = "/admin/students/stu-1/progress"
    mockUseAntiCheatTriageQuery.mockReturnValue({
      data: { items: [], meta: { total: 0, page: 1, limit: 1, totalPages: 0 } },
    })
    mockUseUsersQuery.mockReturnValue({
      data: { items: [], meta: { total: 0, page: 1, limit: 1, totalPages: 0 } },
    })

    render(<AdminSidebarContent />)

    const usersLink = screen.getByText("Quản lý người dùng").closest("a")
    const monitoringLink = screen.getByText("Giám sát & Chống gian lận").closest("a")
    expect(usersLink?.className).toContain("bg-surface")
    expect(usersLink?.querySelector('[data-slot="badge"]')).toBeNull()
    expect(monitoringLink?.querySelector('[data-slot="badge"]')).toBeNull()
  })

  it("opens command palette from pinned search and toggles theme from SidebarUserFooter menu", () => {
    render(<AdminSidebarContent />)

    fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm nhanh (⌘K)" }))
    expect(useSidebarStore.getState().commandPaletteOpen).toBe(true)

    fireEvent.click(screen.getByText("Giao diện"))
    expect(mockSetTheme).toHaveBeenCalledWith("dark")
  })
})
