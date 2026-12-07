import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AppShellController } from "./app-shell-controller"
import { TeacherShell } from "./teacher-shell"
import { WorkspaceHeader, WorkspaceShell } from "./workspace-header"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import type { User } from "@/lib/api/types"

let mockPathname = "/teacher/materials/exams"

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: vi.fn() }),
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

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }),
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: ({ href = "/" }: { href?: string }) => <a href={href}>IELTS LOVERs</a>,
}))

vi.mock("@/components/layout/offline-banner", () => ({
  OfflineBanner: () => null,
}))

vi.mock("@/components/layout/resume-banner", () => ({
  ResumeBanner: () => <div data-testid="resume-banner" />,
}))

vi.mock("@/components/layout/command-palette", () => ({
  CommandPalette: ({ open, isTeacher }: { open: boolean; isTeacher: boolean }) => (
    <div data-testid="command-palette" data-open={String(open)} data-teacher={String(isTeacher)} />
  ),
}))

vi.mock("@/hooks/use-auth", () => ({
  useLogoutMutation: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock("@/hooks/use-grading", () => ({
  usePendingGradingQuery: () => ({ data: { items: [], totalPending: 0 } }),
}))

vi.mock("@/hooks/use-admin", () => ({
  useUsersQuery: () => ({ data: { items: [], meta: { total: 0 } } }),
  useAntiCheatTriageQuery: () => ({ data: { items: [], meta: { total: 0 } } }),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: () => ({ data: [] }),
}))

vi.mock("@/features/vocabulary/hooks/use-vocabulary", () => ({
  useVocabularyStatsQuery: () => ({ data: { dueToday: 0 } }),
}))

function makeUser(role: User["role"]): User {
  return {
    id: `u-${role}`,
    fullName: "Test User",
    email: `${role}@ieltslovers.local`,
    role,
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockPathname = "/teacher/materials/exams"
  localStorage.clear()
  useAuthStore.getState().logout()
  useSidebarStore.getState().setCollapsed(false)
  useSidebarStore.getState().setCommandPaletteOpen(false)
})

afterEach(() => {
  cleanup()
})

describe("WorkspaceHeader & Shells", () => {
  it("renders a single 48px desktop WorkspaceHeader with breadcrumbs and actions without search or theme toggle", () => {
    render(
      <WorkspaceHeader
        breadcrumbs={[{ label: "Lớp học", href: "/teacher/classes" }, { label: "IELTS 6.5", href: "/teacher/classes/c1" }]}
        title="Báo cáo tuần"
        actions={<button type="button">Xuất CSV</button>}
      />
    )

    const header = document.querySelector('[data-slot="workspace-header"]')
    expect(header?.className).toContain("h-12")
    expect(screen.getByRole("heading", { level: 1, name: "Báo cáo tuần" })).toBeTruthy()
    expect(screen.getByText("Lớp học").closest("a")?.getAttribute("href")).toBe("/teacher/classes")
    expect(screen.getByRole("button", { name: "Xuất CSV" })).toBeTruthy()
    expect(screen.queryByText(/Tìm kiếm/)).toBeNull()
    expect(screen.queryByRole("button", { name: /giao diện/i })).toBeNull()
  })

  it("mounts AdminSidebar (not TeacherSidebar) inside WorkspaceShell for role='admin'", () => {
    mockPathname = "/admin/monitoring"
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")

    render(
      <TooltipProvider>
        <WorkspaceShell role="admin">
          <div>Nội dung Admin</div>
        </WorkspaceShell>
      </TooltipProvider>
    )

    expect(screen.getByRole("navigation", { name: "Điều hướng quản trị" })).toBeTruthy()
    expect(screen.queryByRole("navigation", { name: "Điều hướng giáo viên" })).toBeNull()
    expect(screen.getByRole("link", { name: "Giám sát & Chống gian lận" }).getAttribute("href")).toBe("/admin/monitoring")
    // Legacy page without WorkspaceHeader: only mobile top bar renders, no desktop WorkspaceHeaderBar
    expect(document.querySelector('[data-slot="mobile-top-bar"]')?.textContent).toContain("Giám sát & Chống gian lận")
    expect(document.querySelector('[data-slot="workspace-header"]')).toBeNull()
  })

  it("registers page WorkspaceHeader inside WorkspaceShell into the single desktop bar", () => {
    mockPathname = "/student/exams"
    useAuthStore.getState().setAuth(makeUser("student"), "token-s")

    render(
      <TooltipProvider>
        <WorkspaceShell role="student">
          <WorkspaceHeader
            title="Bài thi & Bài giao"
            actions={<button type="button">Lọc bài</button>}
          />
        </WorkspaceShell>
      </TooltipProvider>
    )

    const desktopHeaders = document.querySelectorAll('[data-slot="workspace-header"]')
    expect(desktopHeaders.length).toBe(1)
    expect(screen.getByRole("heading", { level: 1, name: "Bài thi & Bài giao" })).toBeTruthy()
  })

  it("enables Studio mode (hides sidebar & mobile bar and sets p-0 on main) on /teacher/exams/*/edit and /teacher/grading/*", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")

    mockPathname = "/teacher/exams/ex-1/edit"
    const { rerender } = render(
      <TooltipProvider>
        <TeacherShell>
          <div>Studio Edit</div>
        </TeacherShell>
      </TooltipProvider>
    )

    expect(screen.queryByRole("navigation", { name: "Điều hướng giáo viên" })).toBeNull()
    expect(document.querySelector('[data-slot="mobile-top-bar"]')).toBeNull()
    expect(document.querySelector('[data-slot="workspace-sheet"]')).toBeNull()
    expect(screen.getByRole("main").className).toContain("p-0")

    mockPathname = "/teacher/grading/att-1"
    rerender(
      <TooltipProvider>
        <TeacherShell>
          <div>Studio Grading</div>
        </TeacherShell>
      </TooltipProvider>
    )
    expect(screen.queryByRole("navigation", { name: "Điều hướng giáo viên" })).toBeNull()
    expect(document.querySelector('[data-slot="mobile-top-bar"]')).toBeNull()
    expect(document.querySelector('[data-slot="workspace-sheet"]')).toBeNull()
    expect(screen.getByRole("main").className).toContain("p-0")

    mockPathname = "/teacher/materials/exams"
    rerender(
      <TooltipProvider>
        <TeacherShell>
          <div>Normal Materials</div>
        </TeacherShell>
      </TooltipProvider>
    )
    expect(screen.getByRole("navigation", { name: "Điều hướng giáo viên" })).toBeTruthy()
    expect(document.querySelector('[data-slot="mobile-top-bar"]')).toBeTruthy()
    const sheet = document.querySelector('[data-slot="workspace-sheet"]')
    expect(sheet?.className).toContain("lg:rounded-xl")
    expect(sheet?.className).toContain("lg:bg-surface")
    expect(sheet?.className).toContain("lg:overflow-clip")
    expect(screen.getByRole("main").className).toContain("lg:p-8")
  })

  it("handles Ctrl+K and Ctrl+B shortcuts while ignoring Ctrl+B inside typing elements", () => {
    render(
      <div>
        <AppShellController role="student" />
        <input aria-label="Ô nhập liệu" />
      </div>
    )

    expect(screen.getByTestId("resume-banner")).toBeTruthy()
    expect(useSidebarStore.getState().commandPaletteOpen).toBe(false)

    fireEvent.keyDown(window, { key: "k", ctrlKey: true })
    expect(useSidebarStore.getState().commandPaletteOpen).toBe(true)

    const input = screen.getByLabelText("Ô nhập liệu")
    fireEvent.keyDown(input, { key: "b", ctrlKey: true })
    expect(useSidebarStore.getState().isCollapsed).toBe(false)

    fireEvent.keyDown(window, { key: "b", ctrlKey: true })
    expect(useSidebarStore.getState().isCollapsed).toBe(true)
  })
})
