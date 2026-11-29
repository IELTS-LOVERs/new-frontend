import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { CommandPalette } from "./command-palette"
import { useAuthStore } from "@/stores/auth.store"
import type { User } from "@/lib/api/types"

const mockPush = vi.fn()
const mockSetTheme = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseExamsQuery = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: mockSetTheme }),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: (...args: unknown[]) => mockUseExamsQuery(...args),
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

function makeUser(role: User["role"]): User {
  return {
    id: `user-${role}`,
    fullName: role === "admin" ? "Admin" : role === "teacher" ? "Cô Lan" : "Minh Anh",
    email: `${role}@ieltslovers.local`,
    role,
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockPush.mockReset()
  mockSetTheme.mockReset()
  mockUseClassesQuery.mockReset()
  mockUseExamsQuery.mockReset()
  useAuthStore.getState().logout()

  mockUseClassesQuery.mockReturnValue({
    data: [{ id: "cls-1", name: "IELTS Foundation 6.5", code: "FND65" }],
  })
  mockUseExamsQuery.mockReturnValue({
    data: {
      items: [{ id: "ex-1", title: "Cambridge 18 Test 1", status: "published" }],
    },
  })
})

afterEach(() => {
  cleanup()
})

describe("CommandPalette", () => {
  it("shows Admin (including monitoring), Quick Actions, Teacher Materials hubs, classes, and exams for admin", () => {
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<CommandPalette open onOpenChange={vi.fn()} isTeacher />)

    expect(mockUseClassesQuery).toHaveBeenCalledWith(true)
    expect(mockUseExamsQuery).toHaveBeenCalledWith({ limit: 50 }, true)

    expect(screen.getByText("Quản trị")).toBeTruthy()
    expect(screen.getByText("Tổng quan hệ thống")).toBeTruthy()
    expect(screen.getByText("Quản lý người dùng")).toBeTruthy()
    expect(screen.getByText("Giám sát & Chống gian lận")).toBeTruthy()
    expect(screen.getByText("Hành động nhanh")).toBeTruthy()
    expect(screen.getByText("Tạo đề thi mới")).toBeTruthy()
    expect(screen.getByText("Đề thi & Bộ đề")).toBeTruthy()
    expect(screen.getByText("Ngân hàng & Kho tệp")).toBeTruthy()
    expect(screen.getByText("IELTS Foundation 6.5")).toBeTruthy()
    expect(screen.getByText("Cambridge 18 Test 1")).toBeTruthy()
    expect(screen.getByText("Chuyển giao diện Sáng / Tối")).toBeTruthy()
  })

  it("keeps the Admin workspace focused on admin commands", () => {
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<CommandPalette open onOpenChange={vi.fn()} isTeacher={false} />)

    expect(mockUseClassesQuery).toHaveBeenCalledWith(false)
    expect(screen.queryByText("Đề thi & Bộ đề")).toBeNull()
    expect(screen.getByText("Cài đặt tài khoản")).toBeTruthy()
    expect(screen.getByText("Tổng quan hệ thống")).toBeTruthy()
    expect(screen.getByText("Quản lý người dùng")).toBeTruthy()
    expect(screen.getByText("Giám sát & Chống gian lận")).toBeTruthy()
  })

  it("omits Admin group for teacher users while keeping teacher hubs and quick actions", () => {
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<CommandPalette open onOpenChange={vi.fn()} isTeacher />)

    expect(mockUseClassesQuery).toHaveBeenCalledWith(true)
    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.queryByText("Tổng quan hệ thống")).toBeNull()
    expect(screen.getByText("Hành động nhanh")).toBeTruthy()
    expect(screen.getByText("Đề thi & Bộ đề")).toBeTruthy()
    expect(screen.getByText("Ngân hàng & Kho tệp")).toBeTruthy()
  })

  it("isolates student users from teacher queries and renders canonical student routes", () => {
    useAuthStore.getState().setAuth(makeUser("student"), "token-s")
    render(<CommandPalette open onOpenChange={vi.fn()} isTeacher />)

    expect(mockUseClassesQuery).toHaveBeenCalledWith(false)
    expect(mockUseExamsQuery).toHaveBeenCalledWith({ limit: 50 }, false)
    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.queryByText("Hành động nhanh")).toBeNull()
    expect(screen.queryByText("Ngân hàng & Kho tệp")).toBeNull()
    expect(screen.getByText("Bài thi & Bài giao")).toBeTruthy()
    expect(screen.getByText("Tiến độ & Kết quả")).toBeTruthy()
    expect(screen.getByText("Hồ sơ & Mục tiêu")).toBeTruthy()
    expect(screen.getByText("Chuyển giao diện Sáng / Tối")).toBeTruthy()
  })

  it("filters items accent-insensitively via cmdk and navigates with ArrowDown + Enter", () => {
    const onOpenChange = vi.fn()
    useAuthStore.getState().setAuth(makeUser("admin"), "token-a")
    render(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)

    const input = screen.getByPlaceholderText("Tìm trang, lớp, đề thi hoặc hành động...")
    fireEvent.change(input, { target: { value: "quan ly nguoi dung" } })

    expect(screen.getByText("Quản lý người dùng")).toBeTruthy()
    expect(screen.queryByText("Đề thi & Bộ đề")).toBeNull()

    fireEvent.keyDown(input, { key: "Enter" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(mockPush).toHaveBeenCalledWith("/admin/users")

    fireEvent.change(input, { target: { value: "" } })
    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(mockPush).toHaveBeenCalledWith("/admin/users")
  })

  it("blocks teacher queries and hides teacher tools when user is null even if isTeacher is true", () => {
    render(<CommandPalette open onOpenChange={vi.fn()} isTeacher />)

    expect(mockUseClassesQuery).toHaveBeenCalledWith(false)
    expect(mockUseExamsQuery).toHaveBeenCalledWith({ limit: 50 }, false)
    expect(screen.queryByText("Quản trị")).toBeNull()
    expect(screen.queryByText("Hành động nhanh")).toBeNull()
    expect(screen.queryByText("Ngân hàng & Kho tệp")).toBeNull()
    expect(screen.queryByText("Đề thi & Bộ đề")).toBeNull()
    expect(screen.queryByText("IELTS Foundation 6.5")).toBeNull()
    expect(screen.queryByText("Cambridge 18 Test 1")).toBeNull()
  })

  it("recovers selection when async query data arrives after an empty search", () => {
    const onOpenChange = vi.fn()
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    mockUseClassesQuery.mockReturnValue({ data: [] })
    mockUseExamsQuery.mockReturnValue({ data: { items: [] } })

    const { rerender } = render(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)
    const input = screen.getByPlaceholderText("Tìm trang, lớp, đề thi hoặc hành động...")

    fireEvent.change(input, { target: { value: "lop dac biet" } })
    expect(screen.getByText(/Không tìm thấy kết quả/)).toBeTruthy()

    fireEvent.keyDown(input, { key: "ArrowDown" })

    mockUseClassesQuery.mockReturnValue({
      data: [{ id: "c99", name: "Lớp đặc biệt", code: "SPEC" }],
    })
    rerender(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)

    expect(screen.getByText("Lớp đặc biệt")).toBeTruthy()
    fireEvent.keyDown(input, { key: "Enter" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(mockPush).toHaveBeenCalledWith("/teacher/classes/c99")
  })

  it("keeps the remaining item highlighted and selectable when classes shrink", () => {
    const onOpenChange = vi.fn()
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    mockUseClassesQuery.mockReturnValue({
      data: [
        { id: "c1", name: "Alpha 1", code: "A1" },
        { id: "c2", name: "Alpha 2", code: "A2" },
        { id: "c3", name: "Alpha 3", code: "A3" },
      ],
    })
    mockUseExamsQuery.mockReturnValue({ data: { items: [] } })

    const { rerender } = render(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)
    const input = screen.getByPlaceholderText("Tìm trang, lớp, đề thi hoặc hành động...")

    fireEvent.change(input, { target: { value: "alpha" } })
    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "ArrowDown" })

    const thirdItem = screen.getByText("Alpha 3").closest('[data-slot="command-item"]')
    expect(thirdItem?.getAttribute("data-selected")).toBe("true")

    mockUseClassesQuery.mockReturnValue({
      data: [{ id: "c1", name: "Alpha 1", code: "A1" }],
    })
    rerender(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)

    expect(screen.queryByText("Alpha 2")).toBeNull()
    expect(screen.queryByText("Alpha 3")).toBeNull()

    const remainingItem = screen.getByText("Alpha 1").closest('[data-slot="command-item"]')
    expect(remainingItem?.getAttribute("data-selected")).toBe("true")

    fireEvent.keyDown(input, { key: "Enter" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(mockPush).toHaveBeenCalledWith("/teacher/classes/c1")
  })

  it("matches 'media' and 'kho tep' to Ngân hàng & Kho tệp and runs theme toggle", () => {
    const onOpenChange = vi.fn()
    useAuthStore.getState().setAuth(makeUser("teacher"), "token-t")
    render(<CommandPalette open onOpenChange={onOpenChange} isTeacher />)

    const input = screen.getByPlaceholderText("Tìm trang, lớp, đề thi hoặc hành động...")

    fireEvent.change(input, { target: { value: "media" } })
    expect(screen.getByText("Ngân hàng & Kho tệp")).toBeTruthy()

    fireEvent.change(input, { target: { value: "kho tep" } })
    expect(screen.getByText("Ngân hàng & Kho tệp")).toBeTruthy()

    fireEvent.change(input, { target: { value: "chuyen giao dien" } })
    expect(screen.getByText("Chuyển giao diện Sáng / Tối")).toBeTruthy()
    fireEvent.keyDown(input, { key: "Enter" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(mockSetTheme).toHaveBeenCalledWith("dark")
  })
})
