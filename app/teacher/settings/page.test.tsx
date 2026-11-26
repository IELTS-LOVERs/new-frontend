import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherSettingsPage from "./page"
import { useAuthStore } from "@/stores/auth.store"
import { ApiError } from "@/lib/api/client"
import type { User } from "@/lib/api/types"

const mockSetTheme = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockUseMeQuery = vi.fn()
const mockUpdateMeMutate = vi.fn()
const mockChangePasswordMutate = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: mockSetTheme }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/hooks/use-auth", () => ({
  useMeQuery: () => mockUseMeQuery(),
  useUpdateMeMutation: () => ({ mutate: mockUpdateMeMutate, isPending: false }),
  useChangePasswordMutation: () => ({ mutate: mockChangePasswordMutate, isPending: false }),
}))

function makeUser(role: User["role"]): User {
  return {
    id: `u-${role}`,
    fullName: role === "admin" ? "Nguyễn Quản Trị" : "Cô Minh Lan",
    email: `${role}@ieltslovers.local`,
    phone: "0901234567",
    role,
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockSetTheme.mockReset()
  mockToastSuccess.mockReset()
  mockToastError.mockReset()
  mockUseMeQuery.mockReset()
  mockUpdateMeMutate.mockReset()
  mockChangePasswordMutate.mockReset()
  useAuthStore.getState().logout()
})

afterEach(() => {
  cleanup()
})

describe("TeacherSettingsPage", () => {
  it("renders teacher copy, /teacher breadcrumb, and teacher profile toast", () => {
    const teacher = makeUser("teacher")
    useAuthStore.getState().setAuth(teacher, "token-t")
    mockUseMeQuery.mockReturnValue({ isLoading: false, data: teacher })
    mockUpdateMeMutate.mockImplementation(
      (_payload: unknown, options: { onSuccess?: () => void }) => options.onSuccess?.()
    )

    render(<TeacherSettingsPage />)

    expect(screen.getByText("Hồ sơ giáo viên")).toBeTruthy()
    expect(screen.getByText("Giáo viên · IELTS LOVERs")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Tổng quan" }).getAttribute("href")).toBe("/teacher")

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }))
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã cập nhật hồ sơ giáo viên")
  })

  it("renders admin copy, /admin breadcrumb, and admin profile toast", () => {
    const admin = makeUser("admin")
    useAuthStore.getState().setAuth(admin, "token-a")
    mockUseMeQuery.mockReturnValue({ isLoading: false, data: admin })
    mockUpdateMeMutate.mockImplementation(
      (_payload: unknown, options: { onSuccess?: () => void }) => options.onSuccess?.()
    )

    render(<TeacherSettingsPage />)

    expect(screen.getByText("Hồ sơ quản trị viên")).toBeTruthy()
    expect(screen.getByText("Quản trị viên · IELTS LOVERs")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Tổng quan" }).getAttribute("href")).toBe("/admin")

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }))
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã cập nhật hồ sơ quản trị viên")
  })

  it("sends phone: null when phone input is cleared (F1-32)", () => {
    const teacher = makeUser("teacher")
    useAuthStore.getState().setAuth(teacher, "token-t")
    mockUseMeQuery.mockReturnValue({ isLoading: false, data: teacher })

    render(<TeacherSettingsPage />)

    const nameInput = screen.getByLabelText("Họ và tên")
    const phoneInput = screen.getByLabelText("Số điện thoại")
    fireEvent.change(nameInput, { target: { value: "  Cô Lan Mới  " } })
    fireEvent.change(phoneInput, { target: { value: "   " } })
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }))

    expect(mockUpdateMeMutate).toHaveBeenCalledWith(
      { fullName: "Cô Lan Mới", phone: null },
      expect.any(Object)
    )
  })

  it("validates password change, handles OLD_PASSWORD_INCORRECT inline, and exposes #password anchor", () => {
    const teacher = makeUser("teacher")
    useAuthStore.getState().setAuth(teacher, "token-t")
    mockUseMeQuery.mockReturnValue({ isLoading: false, data: teacher })

    render(<TeacherSettingsPage />)

    expect(document.getElementById("password")).toBeTruthy()

    const currentInput = screen.getByLabelText("Mật khẩu hiện tại") as HTMLInputElement
    const newInput = screen.getByLabelText("Mật khẩu mới") as HTMLInputElement
    const confirmInput = screen.getByLabelText("Xác nhận mật khẩu mới") as HTMLInputElement
    const submitBtn = screen.getByRole("button", { name: "Đổi mật khẩu" })

    fireEvent.change(currentInput, { target: { value: "oldpass123" } })
    fireEvent.change(newInput, { target: { value: "short" } })
    fireEvent.click(submitBtn)
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu mới cần tối thiểu 8 ký tự")
    expect(mockChangePasswordMutate).not.toHaveBeenCalled()

    fireEvent.change(newInput, { target: { value: "newpass1234" } })
    fireEvent.change(confirmInput, { target: { value: "mismatch123" } })
    fireEvent.click(submitBtn)
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu xác nhận không khớp")

    mockChangePasswordMutate.mockImplementationOnce(
      (_payload: unknown, options: { onError?: (err: unknown) => void }) =>
        options.onError?.(new ApiError(400, "OLD_PASSWORD_INCORRECT", "Mật khẩu cũ sai"))
    )
    fireEvent.change(confirmInput, { target: { value: "newpass1234" } })
    fireEvent.click(submitBtn)
    expect(screen.getByText("Mật khẩu cũ sai")).toBeTruthy()
    expect(currentInput.getAttribute("aria-invalid")).toBe("true")

    mockChangePasswordMutate.mockImplementationOnce(
      (_payload: unknown, options: { onSuccess?: () => void }) => options.onSuccess?.()
    )
    fireEvent.click(submitBtn)
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã đổi mật khẩu", expect.any(Object))
    expect(currentInput.value).toBe("")
    expect(newInput.value).toBe("")
    expect(confirmInput.value).toBe("")
  })

  it("switches theme when clicking Tối", () => {
    const teacher = makeUser("teacher")
    useAuthStore.getState().setAuth(teacher, "token-t")
    mockUseMeQuery.mockReturnValue({ isLoading: false, data: teacher })

    render(<TeacherSettingsPage />)

    fireEvent.click(screen.getByRole("button", { name: /Tối/ }))
    expect(mockSetTheme).toHaveBeenCalledWith("dark")
  })

  it("renders inline error card with retry button when meQuery fails and authUser is absent", () => {
    const refetch = vi.fn()
    mockUseMeQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new ApiError(500, "SERVER_ERROR", "Server unavailable"),
      data: undefined,
      refetch,
    })

    render(<TeacherSettingsPage />)

    expect(screen.getByText("Không tải được thông tin tài khoản")).toBeTruthy()
    expect(screen.getByText("Máy chủ đang gặp sự cố. Vui lòng thử lại sau.")).toBeTruthy()
    expect(screen.queryByLabelText("Họ và tên")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
