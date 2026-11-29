import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getClassAnalyticsApi, getExamAnalyticsApi } from "./analytics"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getClassAnalyticsApi", () => {
  it("ánh xạ classAverages + dựng needSupport cho điểm dưới trung bình lớp", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        class: { id: "c1", name: "IELTS A", code: "ABC" },
        totalStudents: 3,
        classAverages: { listening: 6.5, reading: 6.0, writing: null, overall: 6.2 },
        students: [
          { student: { id: "s1", fullName: "A" }, overall: 5.5 },
          { student: { id: "s2", fullName: "B" }, overall: 7.0 },
          { student: { id: "s3", fullName: "C" }, overall: null },
        ],
      },
    })

    const result = await getClassAnalyticsApi("c1")

    expect(result.classId).toBe("c1")
    expect(result.className).toBe("IELTS A")
    expect(result.studentsCount).toBe(3)
    expect(result.average).toEqual({
      listening: 6.5,
      reading: 6.0,
      writing: null,
      overall: 6.2,
    })
    expect(result.needSupport).toEqual([
      { studentId: "s1", fullName: "A", overall: 5.5 },
    ])
    expect(result.students).toEqual([
      {
        student: { id: "s1", fullName: "A", email: "" },
        attempts: 0,
        listening: null,
        reading: null,
        writing: null,
        overall: 5.5,
      },
      {
        student: { id: "s2", fullName: "B", email: "" },
        attempts: 0,
        listening: null,
        reading: null,
        writing: null,
        overall: 7.0,
      },
      {
        student: { id: "s3", fullName: "C", email: "" },
        attempts: 0,
        listening: null,
        reading: null,
        writing: null,
        overall: null,
      },
    ])
  })

  it("bảo toàn đầy đủ students[] gồm attempts, listening, reading, writing, overall", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        class: { id: "c1", name: "IELTS B" },
        totalStudents: 1,
        classAverages: { listening: 7.5, reading: 7.0, writing: 6.5, overall: 7.0 },
        students: [
          {
            student: { id: "s1", fullName: "Nguyễn A", email: "a@test.com" },
            attempts: 3,
            listening: 7.5,
            reading: 7.0,
            writing: 6.5,
            overall: 7.0,
          },
        ],
      },
    })

    const result = await getClassAnalyticsApi("c1")
    expect(result.students).toEqual([
      {
        student: { id: "s1", fullName: "Nguyễn A", email: "a@test.com" },
        attempts: 3,
        listening: 7.5,
        reading: 7.0,
        writing: 6.5,
        overall: 7.0,
      },
    ])
  })

  it("không crash khi thiếu average (dữ liệu rỗng)", async () => {
    mockClient.mockResolvedValueOnce({ data: {} })
    const result = await getClassAnalyticsApi("c-empty")
    expect(result.average).toEqual({
      listening: null,
      reading: null,
      writing: null,
      overall: null,
    })
    expect(result.needSupport).toEqual([])
    expect(result.students).toEqual([])
  })
})

describe("getExamAnalyticsApi", () => {
  it("giữ mẫu số, đáp án nhiễu và chỉ số D khi lọc theo lớp", async () => {
    const item = {
      questionId: "q1",
      prompt: "Điền một từ vào chỗ trống.",
      skill: "listening",
      part: 1,
      accuracy: 0.25,
      accuracyPct: 25,
      totalSubmitted: 8,
      blankCount: 4,
      blankRatePct: 50,
      wrongRatePct: 75,
      acceptedAnswer: "river",
      topWrongAnswer: { value: "road", count: 2, pct: 25 },
      discriminationIndex: -0.5,
    }
    mockClient.mockResolvedValueOnce({
      data: { totalSubmittedAttempts: 8, hardestQuestions: [item], allQuestionsAnalysis: [item] },
    })

    const result = await getExamAnalyticsApi("e1", "class-a")

    expect(mockClient).toHaveBeenLastCalledWith("/api/analytics/exams/e1?classId=class-a")
    expect(result.attemptCount).toBe(8)
    expect(result.hardestQuestions[0]).toMatchObject({ ...item, accuracy: 25 })
    expect(result.allQuestionsAnalysis?.[0]).toMatchObject({ ...item, accuracy: 25 })
  })
  it("đổi accuracy 0..1 sang percent và band number sang string", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        exam: { id: "e1", title: "Mock 01" },
        totalAttempts: 4,
        averageOverallBand: 6.25,
        sections: [{ title: "Listening Part 1", skill: "listening", accuracy: 0.84 }],
        bandDistribution: [{ band: 6.5, count: 3 }],
        hardestQuestions: [
          {
            questionId: "q1",
            prompt: "Q?",
            skill: "reading",
            part: 2,
            accuracy: 0.32,
          },
        ],
      },
    })

    const result = await getExamAnalyticsApi("e1")

    expect(result.examId).toBe("e1")
    expect(result.attemptCount).toBe(4)
    expect(result.averageBand).toBe(6.25)
    expect(result.bandDistribution).toEqual([{ band: "6.5", count: 3 }])
    expect(result.sectionAccuracy).toEqual([
      { label: "Listening Part 1", skill: "listening", accuracy: 84 },
    ])
    expect(result.hardestQuestions[0]).toMatchObject({
      questionId: "q1",
      skill: "reading",
      part: 2,
      accuracy: 32,
    })
  })
})
