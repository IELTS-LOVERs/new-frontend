import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { TeacherProfileDetail, User } from "@/lib/api/types"
import { TeacherPermissionDialog } from "./teacher-permission-dialog"

const mockUseTeacherProfileQuery = vi.fn()
const mockUpdateMutate = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseUsersQuery = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

let mockUpdatePending = false

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/hooks/use-admin", () => ({
  useTeacherProfileQuery: (...args: unknown[]) => mockUseTeacherProfileQuery(...args),
  useUpdateTeacherProfileMutation: () => ({
    isPending: mockUpdatePending,
    mutate: mockUpdateMutate,
  }),
  useUsersQuery: (...args: unknown[]) => mockUseUsersQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
}))

const SAMPLE_TEACHER: User = {
  id: "t-1",
  email: "lan@ieltslovers.vn",
  fullName: "Cô Lan",
  role: "teacher",
  status: "active",
}

const SAMPLE_PROFILE_GRADER: TeacherProfileDetail = {
  mode: "grader",
  assignedClassIds: ["c-1"],
  assignedStudentIds: ["s-1"],
  assignedClasses: [
    { id: "c-1", name: "IELTS 6.5 Tối", code: "CLS65A", teacherName: "Thầy Hùng" },
  ],
  assignedStudents: [
    { id: "s-1", fullName: "Nguyễn Minh An", email: "an@example.com" },
  ],
  canGradeWriting: true,
  canGradeSpeaking: false,
  canGradePaidRequests: false,
  updatedAt: "2026-12-06T08:00:00.000Z",
}

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }

  mockUpdatePending = false
  mockUseTeacherProfileQuery.mockReset()
  mockUpdateMutate.mockReset()
  mockUseClassesQuery.mockReset()
  mockUseUsersQuery.mockReset()
  mockToastSuccess.mockReset()
  mockToastError.mockReset()

  mockUseTeacherProfileQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: SAMPLE_PROFILE_GRADER,
    refetch: vi.fn(),
  })

  mockUseClassesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: [
      { id: "c-1", name: "IELTS 6.5 Tối", code: "CLS65A", studentsCount: 12 },
      {
        id: "c-2",
        name: "IELTS 7.0 Sáng",
        code: "CLS70B",
        studentsCount: 8,
        teacher: { id: "t-2", fullName: "Cô Mai" },
      },
    ],
    refetch: vi.fn(),
  })

  mockUseUsersQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: {
      items: [
        {
          id: "s-1",
          fullName: "Nguyễn Minh An",
          email: "an@example.com",
          role: "student",
          status: "active",
        },
        {
          id: "s-2",
          fullName: "Trần Bảo Châu",
          email: "chau@example.com",
          role: "student",
          status: "active",
        },
      ],
    },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("TeacherPermissionDialog", () => {
  it("renders loading skeleton while teacher profile is loading", () => {
    mockUseTeacherProfileQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
      refetch: vi.fn(),
    })

    render(
      <TeacherPermissionDialog teacher={SAMPLE_TEACHER} open onOpenChange={vi.fn()} />
    )

    expect(screen.getByTestId("teacher-permission-skeleton")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Lưu phân quyền/i })).toBeNull()
  })

  it("renders error alert with formatApiError and retry button when profile fails to load", () => {
    const refetch = vi.fn()
    mockUseTeacherProfileQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new ApiError(500, "INTERNAL_ERROR", "Không kết nối được máy chủ"),
      data: undefined,
      refetch,
    })

    render(
      <TeacherPermissionDialog teacher={SAMPLE_TEACHER} open onOpenChange={vi.fn()} />
    )

    expect(screen.getByRole("alert").textContent).toContain("Không kết nối được máy chủ")
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("hydrates grader mode, selected class/student chips, switches, and submits PATCH payload", async () => {
    const onOpenChange = vi.fn()
    render(
      <TeacherPermissionDialog teacher={SAMPLE_TEACHER} open onOpenChange={onOpenChange} />
    )

    expect(screen.getAllByText(/IELTS 6\.5 Tối/).length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText(/Thầy Hùng/).length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText(/Nguyễn Minh An/).length).toBeGreaterThanOrEqual(2)

    const writingSwitch = screen.getByRole("switch", { name: /Chấm Writing/i })
    const speakingSwitch = screen.getByRole("switch", { name: /Chấm Speaking/i })
    expect(writingSwitch.getAttribute("aria-checked")).toBe("true")
    expect(speakingSwitch.getAttribute("aria-checked")).toBe("false")

    // Toggle Speaking ON
    fireEvent.click(speakingSwitch)
    expect(speakingSwitch.getAttribute("aria-checked")).toBe("true")

    // Add second class and second student from pickers
    fireEvent.click(screen.getByText("IELTS 7.0 Sáng"))
    fireEvent.click(screen.getByText("Trần Bảo Châu"))

    // Remove first student chip
    fireEvent.click(screen.getByRole("button", { name: /Bỏ chọn học viên Nguyễn Minh An/i }))

    fireEvent.click(screen.getByRole("button", { name: /Lưu phân quyền/i }))

    expect(mockUpdateMutate).toHaveBeenCalledTimes(1)
    const [vars, callbacks] = mockUpdateMutate.mock.calls[0] as [
      { id: string; payload: Record<string, unknown> },
      { onSuccess: () => void; onError: (err: unknown) => void },
    ]
    expect(vars).toEqual({
      id: "t-1",
      payload: {
        mode: "grader",
        assignedClassIds: ["c-1", "c-2"],
        assignedStudentIds: ["s-2"],
        canGradeWriting: true,
        canGradeSpeaking: true,
        canGradePaidRequests: false,
      },
    })

    act(() => callbacks.onError(new ApiError(400, "VALIDATION_ERROR", "Lớp không tồn tại")))
    expect(mockToastError).toHaveBeenCalledWith("Lớp không tồn tại")
    expect(onOpenChange).not.toHaveBeenCalled()

    act(() => callbacks.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã cập nhật phân quyền cho Cô Lan")
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("hides grader pickers when switching to Toàn quyền (đứng lớp / soạn đề) and renders empty states when no classes/students", () => {
    mockUseTeacherProfileQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        ...SAMPLE_PROFILE_GRADER,
        assignedClassIds: [],
        assignedStudentIds: [],
        assignedClasses: [],
        assignedStudents: [],
      },
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })
    mockUseUsersQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
      refetch: vi.fn(),
    })

    render(
      <TeacherPermissionDialog teacher={SAMPLE_TEACHER} open onOpenChange={vi.fn()} />
    )

    expect(screen.getByText(/Chưa có lớp học nào/i)).toBeTruthy()
    expect(screen.getByText(/Không tìm thấy học viên phù hợp/i)).toBeTruthy()

    const fullRadio = screen.getByRole("radio", { name: /Toàn quyền/i })
    fireEvent.click(fullRadio)

    expect(screen.queryByRole("switch", { name: /Chấm Writing/i })).toBeNull()
    expect(screen.queryByText(/Lớp phụ trách/i)).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Lưu phân quyền/i }))
    expect(mockUpdateMutate).toHaveBeenCalledWith(
      {
        id: "t-1",
        payload: {
          mode: "full",
          assignedClassIds: [],
          assignedStudentIds: [],
          canGradeWriting: true,
          canGradeSpeaking: false,
          canGradePaidRequests: false,
        },
      },
      expect.any(Object)
    )
  })
})
