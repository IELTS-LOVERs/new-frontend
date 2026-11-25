import type { AssignmentStatus, ExamKind } from "./types"

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    student: () => ["dashboard", "student"] as const,
    teacher: () => ["dashboard", "teacher"] as const,
  },
  classes: {
    all: ["classes"] as const,
    list: () => ["classes", "list"] as const,
    detail: (id: string) => ["classes", "detail", id] as const,
  },
  questions: {
    all: ["questions"] as const,
    list: (filters?: Record<string, unknown>) => ["questions", "list", filters] as const,
    detail: (id: string) => ["questions", "detail", id] as const,
  },
  exams: {
    all: ["exams"] as const,
    list: (filters?: Record<string, unknown>) => ["exams", "list", filters] as const,
    detail: (id: string) => ["exams", "detail", id] as const,
    teacherDetail: (id: string) => ["exams", "teacherDetail", id] as const,
  },
  assignments: {
    all: ["assignments"] as const,
    my: (params?: { classId?: string; status?: string }) =>
      params ? (["assignments", "my", params] as const) : (["assignments", "my"] as const),
    teacher: (params?: {
      classId?: string
      examId?: string
      status?: AssignmentStatus
      kind?: ExamKind
      page?: number
      limit?: number
    }) => ["assignments", "teacher", params] as const,
    detail: (id: string) => ["assignments", "detail", id] as const,
    progressAll: ["assignments", "progress"] as const,
    progress: (id: string) => ["assignments", "progress", id] as const,
  },
  attempts: {
    all: ["attempts"] as const,
    my: (filters?: Record<string, unknown>) => ["attempts", "my", filters] as const,
    submissionsAll: ["attempts", "submissions"] as const,
    submissions: (filters?: object) => ["attempts", "submissions", filters] as const,
    detail: (attemptId: string) => ["attempts", "detail", attemptId] as const,
    result: (attemptId: string) => ["attempts", "result", attemptId] as const,
    review: (attemptId: string) => ["attempts", "review", attemptId] as const,
    events: (attemptId: string) => ["attempts", "events", attemptId] as const,
  },
  grading: {
    pending: () => ["grading", "pending"] as const,
    detail: (attemptId: string) => ["grading", "detail", attemptId] as const,
  },
  antiCheat: {
    suspicious: (limit?: number) => ["antiCheat", "suspicious", limit] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    exam: (id: string) => ["analytics", "exam", id] as const,
    class: (id: string) => ["analytics", "class", id] as const,
    studentProgress: (studentId?: string) => ["analytics", "studentProgress", studentId] as const,
  },
  media: {
    list: (type?: string, page?: number, limit?: number) =>
      ["media", "list", type, page, limit] as const,
  },
  practice: {
    all: ["practice"] as const,
    catalog: (params?: object) => ["practice", "catalog", params] as const,
    heatmap: (params?: object) => ["practice", "heatmap", params] as const,
    weeklyReport: (classId: string, params?: object) =>
      ["practice", "weeklyReport", classId, params] as const,
  },
  collections: {
    all: ["collections"] as const,
    list: (filters?: Record<string, unknown>) => ["collections", "list", filters] as const,
    tree: () => ["collections", "tree"] as const,
    detail: (id: string) => ["collections", "detail", id] as const,
  },
}
