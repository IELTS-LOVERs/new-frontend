import type { AssignmentStatus, ExamKind, PendingGradingParams } from "./types"

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    student: () => ["dashboard", "student"] as const,
    teacher: (classId?: string) => classId
      ? (["dashboard", "teacher", classId] as const)
      : (["dashboard", "teacher"] as const),
    admin: () => ["dashboard", "admin"] as const,
    materialsSummary: () => ["dashboard", "materialsSummary"] as const,
  },
  users: {
    all: ["users"] as const,
    list: (params?: object) => ["users", params] as const,
    students: (params?: object) => ["users", "students", params] as const,
    teacherProfile: (id: string) => ["users", "teacherProfile", id] as const,
    warnings: (studentId: string) => ["users", "warnings", studentId] as const,
    myWarnings: ["users", "me", "warnings"] as const,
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
    pendingAll: ["grading", "pending"] as const,
    pending: (params?: PendingGradingParams) =>
      params && Object.values(params).some((v) => v !== undefined && v !== "")
        ? (["grading", "pending", params] as const)
        : (["grading", "pending"] as const),
    detail: (attemptId: string) => ["grading", "detail", attemptId] as const,
    speakingPendingAll: ["grading", "speaking", "pending"] as const,
    speakingPending: (params?: PendingGradingParams) =>
      params && Object.values(params).some((v) => v !== undefined && v !== "")
        ? (["grading", "speaking", "pending", params] as const)
        : (["grading", "speaking", "pending"] as const),
    speakingDetail: (attemptId: string) => ["grading", "speaking", "detail", attemptId] as const,
  },
  antiCheat: {
    all: ["antiCheat"] as const,
    suspicious: (limit?: number) => ["antiCheat", "suspicious", limit] as const,
    triage: (params?: object) => ["antiCheat", "triage", params] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    exam: (id: string, classId?: string) => classId
      ? (["analytics", "exam", id, classId] as const)
      : (["analytics", "exam", id] as const),
    class: (id: string, range?: string) => range
      ? (["analytics", "class", id, range] as const)
      : (["analytics", "class", id] as const),
    studentProgress: (studentId?: string) => ["analytics", "studentProgress", studentId] as const,
  },
  speaking: {
    all: ["speaking"] as const,
    list: (params?: object) => ["speaking", "list", params] as const,
    me: (params?: object) =>
      params ? (["speaking", "me", params] as const) : (["speaking", "me"] as const),
  },
  speakingRecordings: {
    all: ["speakingRecordings"] as const,
    list: (attemptId: string) => ["speakingRecordings", attemptId] as const,
  },
  media: {
    all: ["media"] as const,
    list: (type?: string, page?: number, limit?: number) =>
      ["media", "list", type, page, limit] as const,
  },
  practice: {
    all: ["practice"] as const,
    catalog: (params?: object) => ["practice", "catalog", params] as const,
    topics: (skill?: string) => ["practice", "topics", skill] as const,
    heatmap: (params?: object) => ["practice", "heatmap", params] as const,
    individualWeeklyReport: (classId: string, studentId: string, params?: object) =>
      ["practice", "individualWeeklyReport", classId, studentId, params] as const,
    weeklyReport: (classId: string, params?: object) =>
      ["practice", "weeklyReport", classId, params] as const,
  },
  dictionary: {
    all: ["dictionary"] as const,
    lookup: (dir: string, key: string) => ["dictionary", "lookup", dir, key] as const,
  },
  vocabulary: {
    all: ["vocabulary"] as const,
    list: (params?: object) => ["vocabulary", "list", params] as const,
    stats: () => ["vocabulary", "stats"] as const,
    tags: () => ["vocabulary", "tags"] as const,
    exists: (keys: readonly string[]) => ["vocabulary", "exists", keys] as const,
    reviewQueue: (limit?: number) => ["vocabulary", "reviewQueue", limit] as const,
  },
  lesson: {
    all: ["lesson"] as const,
    pre: (examId: string) => ["lesson", "pre", examId] as const,
    attempt: (attemptId: string) => ["lesson", "attempt", attemptId] as const,
  },
  collections: {
    all: ["collections"] as const,
    list: (filters?: Record<string, unknown>) => ["collections", "list", filters] as const,
    tree: () => ["collections", "tree"] as const,
    detail: (id: string) => ["collections", "detail", id] as const,
  },
  ai: {
    all: ["ai"] as const,
    quotaMe: () => ["ai", "quota", "me"] as const,
    job: (id: string) => ["ai", "job", id] as const,
    adminSettings: () => ["ai", "admin", "settings"] as const,
    adminUsage: (params?: object) => ["ai", "admin", "usage", params] as const,
    adminHealth: () => ["ai", "admin", "health"] as const,
  },
  writingRevisions: {
    all: ["writingRevisions"] as const,
    detail: (attemptId: string) => ["writingRevisions", attemptId] as const,
  },
  aiWritingFeedback: {
    all: ["aiWritingFeedback"] as const,
    detail: (attemptId: string) => ["aiWritingFeedback", attemptId] as const,
  },
  aiSpeakingFeedback: {
    all: ["aiSpeakingFeedback"] as const,
    detail: (attemptId: string) => ["aiSpeakingFeedback", attemptId] as const,
  },
  examImports: {
    all: ["examImports"] as const,
    list: (params?: { page?: number; limit?: number; status?: string }) =>
      params ? (["examImports", "list", params] as const) : (["examImports", "list"] as const),
    detail: (id: string) => ["examImports", "detail", id] as const,
  },
  placement: {
    all: ["placement"] as const,
    current: () => ["placement", "current"] as const,
    result: (attemptId: string) => ["placement", "result", attemptId] as const,
  },
  teacherPlacement: {
    all: ["teacherPlacement"] as const,
    invitations: (params?: object) =>
      params ? (["teacherPlacement", "invitations", params] as const) : (["teacherPlacement", "invitations"] as const),
    exams: () => ["teacherPlacement", "exams"] as const,
  },
  studyPlan: {
    all: ["studyPlan"] as const,
    current: () => ["studyPlan", "current"] as const,
    heatmap: (params?: object) =>
      params ? (["studyPlan", "heatmap", params] as const) : (["studyPlan", "heatmap"] as const),
    student: (studentId: string) => ["studyPlan", "student", studentId] as const,
  },
  discussions: {
    all: ["discussions"] as const,
    list: (examId: string, sort?: string) =>
      sort ? (["discussions", "list", examId, sort] as const) : (["discussions", "list", examId] as const),
    replies: (commentId: string) => ["discussions", "replies", commentId] as const,
    unanswered: (params?: object) =>
      params ? (["discussions", "unanswered", params] as const) : (["discussions", "unanswered"] as const),
  },
  billing: {
    all: ["billing"] as const,
    plans: () => ["billing", "plans"] as const,
    ordersMe: (params?: object) =>
      params ? (["billing", "orders", "me", params] as const) : (["billing", "orders", "me"] as const),
    order: (orderCode: string) => ["billing", "orders", "detail", orderCode] as const,
    subscriptionMe: () => ["billing", "subscription", "me"] as const,
    gradingRequests: (attemptId?: string) =>
      attemptId
        ? (["billing", "gradingRequests", attemptId] as const)
        : (["billing", "gradingRequests"] as const),
    adminPlans: () => ["billing", "admin", "plans"] as const,
    adminOrders: (params?: object) =>
      params ? (["billing", "admin", "orders", params] as const) : (["billing", "admin", "orders"] as const),
    adminSummary: () => ["billing", "admin", "summary"] as const,
  },
  courses: {
    all: ["courses"] as const,
    catalog: (params?: object) =>
      params ? (["courses", "catalog", params] as const) : (["courses", "catalog"] as const),
    detail: (slug: string) => ["courses", "detail", slug] as const,
    lesson: (slug: string, lessonId: string) =>
      ["courses", "lesson", slug, lessonId] as const,
    lessonDiscussions: (slug: string, lessonId: string, sort?: string) =>
      sort
        ? (["courses", "lessonDiscussions", slug, lessonId, sort] as const)
        : (["courses", "lessonDiscussions", slug, lessonId] as const),
    teacherAll: ["courses", "teacher"] as const,
    teacherList: () => ["courses", "teacher", "list"] as const,
    teacherDetail: (courseId: string) => ["courses", "teacher", "detail", courseId] as const,
    teacherEnrollments: (courseId: string, params?: object) =>
      params
        ? (["courses", "teacher", "enrollments", courseId, params] as const)
        : (["courses", "teacher", "enrollments", courseId] as const),
  },
  notifications: {
    all: ["notifications"] as const,
    list: (params?: object) =>
      params ? (["notifications", "list", params] as const) : (["notifications", "list"] as const),
  },
}
