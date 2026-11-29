import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import {
  bulkCreateAssignmentsApi,
  getAssignmentProgressApi,
  getTeacherAssignmentsApi,
  updateAssignmentApi,
} from "./assignments"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
  downloadCsv: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getAssignmentProgressApi", () => {
  it("làm phẳng student lồng nhau + scores thành cột UI", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        assignment: {
          id: "a1",
          examTitle: "Mock 01",
          deadline: "2026-11-11T00:00:00.000Z",
          class: { id: "c1", name: "IELTS A", code: "ABC" },
        },
        overview: {
          totalStudents: 2,
          submittedCount: 1,
          inProgressCount: 0,
          notStartedCount: 1,
          averageBand: 7.5,
        },
        students: [
          {
            student: { id: "s1", fullName: "Nguyễn A", email: "a@test.com" },
            status: "submitted",
            scores: { listeningBand: 7, readingBand: 8, writingBand: 6.5, overallBand: 7.5 },
            submittedAt: "2026-10-01T00:00:00.000Z",
            suspicious: true,
          },
          {
            student: { id: "s2", fullName: "Trần B", email: "b@test.com" },
            status: "not_started",
          },
        ],
      },
    })

    const result = await getAssignmentProgressApi("a1")

    expect(result.examTitle).toBe("Mock 01")
    expect(result.className).toBe("IELTS A")
    expect(result.averageBand).toBe(7.5)
    expect(result.students).toHaveLength(2)
    expect(result.students[0]).toMatchObject({
      studentId: "s1",
      studentName: "Nguyễn A",
      studentEmail: "a@test.com",
      status: "submitted",
      listening: 7,
      reading: 8,
      writing: 6.5,
      overall: 7.5,
      needsCheck: true,
      attemptId: null,
    })
    expect(result.students[1]).toMatchObject({
      studentId: "s2",
      studentName: "Trần B",
      status: "not_started",
      listening: null,
      needsCheck: false,
    })
  })

  it("không crash khi thiếu dữ liệu", async () => {
    mockClient.mockResolvedValueOnce({ data: {} })
    const result = await getAssignmentProgressApi("a-x")
    expect(result.id).toBe("a-x")
    expect(result.examId).toBe("")
    expect(result.examSkills).toEqual([])
    expect(result.averageBand).toBeNull()
    expect(result.students).toEqual([])
  })

  it("ánh xạ examId, examSkills, attemptId và attemptCount khi backend trả về", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        assignment: {
          id: "a1",
          examId: "e99",
          examTitle: "Writing Mock",
          examSkills: ["writing"],
          deadline: null,
          maxAttempts: 2,
          status: "active",
        },
        overview: { averageBand: 6.5 },
        students: [
          {
            student: { id: "s1", fullName: "A", email: "a@test.com" },
            attemptId: "att-99",
            attemptCount: 1,
            status: "expired",
            scores: { writingBand: 6.5, overallBand: 6.5 },
          },
        ],
      },
    })

    const result = await getAssignmentProgressApi("a1")
    expect(result.examId).toBe("e99")
    expect(result.examSkills).toEqual(["writing"])
    expect(result.students[0]).toMatchObject({
      attemptId: "att-99",
      attemptCount: 1,
      status: "expired",
    })
  })
})

describe("getTeacherAssignmentsApi & updateAssignmentApi", () => {
  it("truyền status và kind filter trong query string", async () => {
    mockClient.mockResolvedValueOnce({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } })
    await getTeacherAssignmentsApi({ classId: "c1", status: "archived", kind: "mock", page: 2, limit: 10 })
    expect(mockClient).toHaveBeenCalledWith(
      "/api/assignments?classId=c1&status=archived&kind=mock&page=2&limit=10"
    )
  })

  it("hỗ trợ deadline: null khi PATCH assignment", async () => {
    mockClient.mockResolvedValueOnce({
      data: { id: "a1", deadline: null, status: "active" },
    })
    const res = await updateAssignmentApi("a1", { deadline: null })
    expect(mockClient).toHaveBeenCalledWith("/api/assignments/a1", {
      method: "PATCH",
      body: JSON.stringify({ deadline: null }),
    })
    expect(res.deadline).toBeNull()
  })

  it("gọi POST /api/assignments/bulk khi giao hàng loạt cho nhiều lớp", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        createdCount: 2,
        assignments: [
          {
            id: "a1",
            examId: "e1",
            classId: "c1",
            studentId: null,
            deadline: "2026-12-01T16:59:00.000Z",
            status: "active",
            maxAttempts: 2,
            shuffleQuestions: true,
            showScoreAfterSubmit: true,
          },
          {
            id: "a2",
            examId: "e1",
            classId: "c2",
            studentId: null,
            deadline: "2026-12-01T16:59:00.000Z",
            status: "active",
            maxAttempts: 2,
            shuffleQuestions: true,
            showScoreAfterSubmit: true,
          },
        ],
      },
    })

    const payload = {
      examId: "e1",
      classIds: ["c1", "c2"],
      deadline: "2026-12-01T16:59:00.000Z",
      maxAttempts: 2,
      shuffleQuestions: true,
      showScoreAfterSubmit: true,
    }
    const res = await bulkCreateAssignmentsApi(payload)

    expect(mockClient).toHaveBeenCalledWith("/api/assignments/bulk", {
      method: "POST",
      body: JSON.stringify(payload),
    })
    expect(res.createdCount).toBe(2)
    expect(res.assignments).toHaveLength(2)
  })
})
