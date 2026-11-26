import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "@/lib/api/types"
import type { UsersSummary } from "@/lib/api/users"
import {
  computeAdminUserCounts,
  copyPasswordToClipboard,
  PAGE_SIZE,
  randomPassword,
  ROLE_LABEL,
  STATUS_LABEL,
  validateAdminPassword,
} from "./user-helpers"

const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

describe("user-helpers", () => {
  beforeEach(() => {
    mockToastSuccess.mockReset()
    mockToastError.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("exports expected labels and PAGE_SIZE", () => {
    expect(PAGE_SIZE).toBe(20)
    expect(ROLE_LABEL.teacher).toBe("Giáo viên")
    expect(STATUS_LABEL.suspended).toBe("Bị khoá")
  })

  it("randomPassword generates a 10-char password from allowed alphanumeric charset without whitespace", () => {
    const pw = randomPassword()
    expect(pw).toHaveLength(10)
    expect(pw.trim()).toBe(pw)
    expect(pw).toMatch(/^[A-HJ-NP-Za-km-z2-9]+$/)

    const pw16 = randomPassword(16)
    expect(pw16).toHaveLength(16)
  })

  it("copyPasswordToClipboard resolves true and calls toast.success when clipboard write succeeds", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    })

    const ok = await copyPasswordToClipboard("Pass123456", "Đã sao chép")
    expect(ok).toBe(true)
    expect(writeText).toHaveBeenCalledWith("Pass123456")
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã sao chép")
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it("copyPasswordToClipboard resolves false and shows error when navigator.clipboard is missing", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    })

    const ok = await copyPasswordToClipboard("Pass123456", "Đã sao chép")
    expect(ok).toBe(false)
    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng sao chép thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalled()
  })

  it("copyPasswordToClipboard logs warning and shows error when writeText rejects", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const writeText = vi.fn().mockRejectedValue(new Error("Permission denied"))
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    })

    const ok = await copyPasswordToClipboard("Pass123456", "Đã sao chép")
    expect(ok).toBe(false)
    expect(warnSpy).toHaveBeenCalledWith("Clipboard write failed:", expect.any(Error))
    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng sao chép thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalled()
  })

  it("computeAdminUserCounts prefers meta.summary and falls back cleanly when summary is omitted", () => {
    const items: User[] = [
      { id: "1", email: "t1@example.com", fullName: "Teacher 1", role: "teacher", status: "active" },
      { id: "2", email: "s1@example.com", fullName: "Student 1", role: "student", status: "suspended" },
      { id: "3", email: "s2@example.com", fullName: "Student 2", role: "student", status: "pending" },
    ]
    const summary: UsersSummary = {
      total: 42,
      byRole: { student: 35, teacher: 5, admin: 2 },
      byStatus: { pending: 7, active: 30, inactive: 1, suspended: 3, rejected: 1 },
    }

    expect(computeAdminUserCounts(summary, 3, items)).toEqual({
      total: 42,
      pending: 7,
      teachers: 5,
      suspended: 3,
    })

    expect(computeAdminUserCounts(undefined, 15, items)).toEqual({
      total: 15,
      pending: 0,
      teachers: 1,
      suspended: 1,
    })

    expect(computeAdminUserCounts(undefined, undefined, items)).toEqual({
      total: 3,
      pending: 0,
      teachers: 1,
      suspended: 1,
    })

    const partialSummary = { total: 9 } as unknown as UsersSummary
    expect(computeAdminUserCounts(partialSummary, 3, items)).toEqual({
      total: 9,
      pending: 0,
      teachers: 1,
      suspended: 1,
    })
  })

  it("validateAdminPassword enforces >= 8 chars and rejects leading/trailing spaces", () => {
    expect(validateAdminPassword("short7")).toBe("Mật khẩu tối thiểu 8 ký tự")
    expect(validateAdminPassword("short7", "Mật khẩu mới tối thiểu 8 ký tự")).toBe(
      "Mật khẩu mới tối thiểu 8 ký tự"
    )
    expect(validateAdminPassword("        ")).toBe("Mật khẩu tối thiểu 8 ký tự")
    expect(validateAdminPassword(" Pass1234 ")).toBe(
      "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
    )
    expect(validateAdminPassword("ValidPass1")).toBeNull()
  })
})
