import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import {
  getRegisteredStudentsApi,
  getTeacherProfileApi,
  getUsersApi,
  updateTeacherProfileApi,
} from "./users"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getRegisteredStudentsApi", () => {
  it("gọi endpoint /api/users/students kèm bộ lọc và trả meta phân trang", async () => {
    mockClient.mockResolvedValueOnce({
      data: [
        {
          id: "s1",
          email: "an@example.com",
          fullName: "An",
          role: "student",
          status: "active",
          classes: [{ id: "c1", name: "IELTS 6.5", code: "ABC123" }],
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    const result = await getRegisteredStudentsApi({
      search: "an",
      unassigned: true,
      page: 2,
      limit: 20,
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/users/students?search=an&unassigned=true&page=2&limit=20"
    )
    expect(result.items[0].classes[0].name).toBe("IELTS 6.5")
    expect(result.meta?.total).toBe(1)
  })

  it("không gửi unassigned khi tắt bộ lọc", async () => {
    mockClient.mockResolvedValueOnce({ data: [] })

    await getRegisteredStudentsApi({ unassigned: false })

    expect(mockClient).toHaveBeenCalledWith("/api/users/students")
  })
})

describe("getUsersApi", () => {
  it("bảo toàn meta.summary cùng phân trang và truyền đúng query params", async () => {
    mockClient.mockResolvedValueOnce({
      data: [
        {
          id: "u1",
          email: "t1@test.com",
          fullName: "Teacher 1",
          role: "teacher",
          status: "active",
        },
      ],
      meta: {
        page: 1,
        limit: 20,
        total: 42,
        totalPages: 3,
        summary: {
          total: 42,
          byRole: { student: 35, teacher: 6, admin: 1 },
          byStatus: { pending: 4, active: 35, inactive: 1, suspended: 2, rejected: 0 },
        },
      },
    })

    const result = await getUsersApi({
      role: "teacher",
      status: "active",
      page: 1,
      limit: 20,
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/users?role=teacher&status=active&page=1&limit=20"
    )
    expect(result.meta?.total).toBe(42)
    expect(result.meta?.summary).toEqual({
      total: 42,
      byRole: { student: 35, teacher: 6, admin: 1 },
      byStatus: { pending: 4, active: 35, inactive: 1, suspended: 2, rejected: 0 },
    })
  })
})

describe("teacherProfile APIs", () => {
  it("getTeacherProfileApi gọi GET /api/users/:id/teacher-profile và trả TeacherProfileDetail", async () => {
    const profile = {
      mode: "grader" as const,
      assignedClassIds: ["c1"],
      assignedStudentIds: ["s1"],
      assignedClasses: [
        { id: "c1", name: "IELTS 6.5", code: "ABC123", teacherName: "Thầy Hùng" },
      ],
      assignedStudents: [
        { id: "s1", fullName: "Nguyễn An", email: "an@example.com" },
      ],
      canGradeWriting: true,
      canGradeSpeaking: false,
      canGradePaidRequests: false,
      updatedAt: "2026-12-06T10:00:00.000Z",
    }
    mockClient.mockResolvedValueOnce({ data: profile })

    const result = await getTeacherProfileApi("t1")

    expect(mockClient).toHaveBeenCalledWith("/api/users/t1/teacher-profile")
    expect(result).toEqual(profile)
  })

  it("updateTeacherProfileApi gọi PATCH /api/users/:id/teacher-profile với payload JSON", async () => {
    const updatedUser = {
      id: "t1",
      email: "gv@example.com",
      fullName: "Cô Lan",
      role: "teacher" as const,
      status: "active" as const,
      teacherProfile: {
        mode: "grader" as const,
        assignedClassIds: ["c1"],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      },
    }
    mockClient.mockResolvedValueOnce({ data: updatedUser })

    const payload = {
      mode: "grader" as const,
      assignedClassIds: ["c1"],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    }
    const result = await updateTeacherProfileApi("t1", payload)

    expect(mockClient).toHaveBeenCalledWith("/api/users/t1/teacher-profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    })
    expect(result.teacherProfile?.mode).toBe("grader")
  })
})
