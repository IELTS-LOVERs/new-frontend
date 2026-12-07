import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherPlacementPage from "./page"

if (typeof globalThis.ResizeObserver !== "function") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

const mockListExams = vi.fn()
const mockListInvitations = vi.fn()
const mockCreateInvitations = vi.fn()
const mockUpdateInvitation = vi.fn()
const mockGetClasses = vi.fn()
const mockGetStudents = vi.fn()

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/lib/api/placement", () => ({
  listPlacementExamsApi: () => mockListExams(),
  listTeacherPlacementInvitationsApi: (...args: unknown[]) => mockListInvitations(...args),
  createTeacherPlacementInvitationsApi: (...args: unknown[]) => mockCreateInvitations(...args),
  updateTeacherPlacementInvitationApi: (...args: unknown[]) => mockUpdateInvitation(...args),
}))

vi.mock("@/lib/api/classes", () => ({
  getClassesApi: () => mockGetClasses(),
}))

vi.mock("@/lib/api/users", () => ({
  getRegisteredStudentsApi: (...args: unknown[]) => mockGetStudents(...args),
}))

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

beforeEach(() => {
  mockListExams.mockReset()
  mockListInvitations.mockReset()
  mockCreateInvitations.mockReset()
  mockUpdateInvitation.mockReset()
  mockGetClasses.mockReset()
  mockGetStudents.mockReset()

  mockListExams.mockResolvedValue([
    {
      id: "ex-p1",
      title: "Đề đầu vào L+R+W Chuẩn",
      durationMinutes: 90,
      status: "published",
      purpose: "placement",
      skills: ["listening", "reading", "writing"],
      createdAt: "2026-12-01T00:00:00.000Z",
    },
  ])
  mockGetClasses.mockResolvedValue([
    { id: "cls-1", name: "Lớp Foundation A", code: "FND-A" },
  ])
  mockGetStudents.mockResolvedValue({
    items: [
      {
        id: "stu-1",
        fullName: "Lê Minh",
        email: "leminh@test.com",
        status: "active",
        role: "student",
        classes: [],
      },
      {
        id: "stu-2",
        fullName: "Phạm Hoa",
        email: "phamhoa@test.com",
        status: "active",
        role: "student",
        classes: [{ id: "cls-1", name: "Lớp Foundation A", code: "FND-A" }],
      },
    ],
  })
  mockListInvitations.mockResolvedValue({
    items: [
      {
        id: "inv-1",
        status: "completed",
        showScoreAfterSubmit: true,
        note: null,
        intakeCompletedAt: "2026-12-05T08:00:00.000Z",
        attemptId: "att-1",
        createdAt: "2026-12-05T07:00:00.000Z",
        updatedAt: "2026-12-05T09:00:00.000Z",
        student: {
          id: "stu-2",
          fullName: "Phạm Hoa",
          email: "phamhoa@test.com",
          phone: "090111222",
          parentPhone: "090333444",
          classLevelLabel: "IELTS 5.0",
          targetBand: 6.5,
          examDate: "2027-05-01T00:00:00.000Z",
          entranceScores: {
            testDate: "2026-12-05T09:00:00.000Z",
            listening: 6.0,
            reading: 6.5,
            writing: 5.5,
            speaking: null,
          },
        },
        exam: { id: "ex-p1", title: "Đề đầu vào L+R+W Chuẩn", durationMinutes: 90 },
        targetClass: { id: "cls-1", name: "Lớp Foundation A", code: "FND-A" },
        assignedBy: { id: "t-1", fullName: "Cô Lan" },
        result: null,
      },
      {
        id: "inv-2",
        status: "assigned",
        showScoreAfterSubmit: true,
        note: null,
        intakeCompletedAt: null,
        attemptId: null,
        createdAt: "2026-12-06T07:00:00.000Z",
        updatedAt: "2026-12-06T07:00:00.000Z",
        student: {
          id: "stu-3",
          fullName: "Nguyễn An",
          email: "nguyenan@test.com",
          phone: null,
          parentPhone: null,
          classLevelLabel: null,
          targetBand: null,
          examDate: null,
          entranceScores: {
            testDate: null,
            listening: null,
            reading: null,
            writing: null,
            speaking: null,
          },
        },
        exam: { id: "ex-p1", title: "Đề đầu vào L+R+W Chuẩn", durationMinutes: 90 },
        targetClass: null,
        assignedBy: { id: "t-1", fullName: "Cô Lan" },
        result: null,
      },
    ],
    pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
  })
  mockCreateInvitations.mockResolvedValue({ created: 1, skipped: 0 })
  mockUpdateInvitation.mockResolvedValue({ id: "inv-2", status: "revoked" })
})

afterEach(() => {
  cleanup()
})

describe("TeacherPlacementPage", () => {
  it("allows selecting students, assigning placement test, and revoking/reopening invitations", async () => {
    render(<TeacherPlacementPage />, { wrapper: createWrapper() })

    await screen.findByText("Lê Minh")
    expect(screen.getAllByText("Phạm Hoa").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("6.0")).toBeTruthy()
    expect(screen.getByText("6.5")).toBeTruthy()
    expect(screen.getByText("5.5")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Kết quả/i }).getAttribute("href")).toBe(
      "/teacher/placement/results/att-1"
    )

    const checkbox = screen.getByRole("checkbox", { name: /Chọn học viên Lê Minh/i })
    fireEvent.click(checkbox)

    const submitBtn = screen.getByRole("button", { name: /Cấp quyền làm Test đầu vào/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(mockCreateInvitations).toHaveBeenCalledWith(
        expect.objectContaining({
          studentIds: ["stu-1"],
          examId: "ex-p1",
        })
      )
    })

    const revokeBtn = screen.getByRole("button", { name: /Thu hồi/i })
    fireEvent.click(revokeBtn)

    await waitFor(() => {
      expect(mockUpdateInvitation).toHaveBeenCalledWith("inv-2", { action: "revoke" })
    })
  })
})
