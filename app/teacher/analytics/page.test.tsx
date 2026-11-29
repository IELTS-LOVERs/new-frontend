import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherAnalyticsPage from "./page"
import {
  pickDefaultClassId,
  pickDefaultExamId,
} from "./_components/analytics-defaults"
import { useClassesQuery, useClassDetailQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import { useClassAnalyticsQuery, useExamAnalyticsQuery } from "@/hooks/use-analytics"
import type {
  ClassAnalytics,
  ClassDetail,
  ClassRosterStudent,
  ClassSummary,
  ExamAnalytics,
} from "@/lib/api/types"

const queryStore = new Map<string, string | null>()

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  parseAsStringLiteral: () => ({
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  }),
  useQueryState: (key: string, parser?: { defaultValue?: string }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? null)
      : (parser?.defaultValue ?? null)
    const [val, setVal] = React.useState<string | null>(initial)
    const setter = React.useCallback(
      (next: string | null) => {
        const resolved = next ?? parser?.defaultValue ?? null
        queryStore.set(key, next)
        setVal(resolved)
        return Promise.resolve(new URLSearchParams())
      },
      [key, parser?.defaultValue]
    )
    return [val, setter] as const
  },
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
  useClassDetailQuery: vi.fn(),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useClassAnalyticsQuery: vi.fn(),
  useExamAnalyticsQuery: vi.fn(),
}))

vi.mock("@/features/analytics/components/student-progress-sheet", () => ({
  StudentProgressSheet: ({
    student,
    onClose,
  }: {
    student: ClassRosterStudent | null
    onClose: () => void
  }) =>
    student ? (
      <div data-testid="student-progress-sheet" data-student-id={student.id}>
        <span>{student.fullName}</span>
        <button type="button" onClick={onClose}>
          Đóng sheet
        </button>
      </div>
    ) : null,
}))

const SAMPLE_CLASSES: ClassSummary[] = [
  {
    id: "class-1",
    name: "IELTS 6.5",
    code: "CLS01",
    studentsCount: 2,
    assignmentsCount: 1,
  },
]

const SAMPLE_CLASS_DETAIL: ClassDetail = {
  id: "class-1",
  name: "IELTS 6.5",
  code: "CLS01",
  studentsCount: 2,
  students: [
    { id: "st-1", fullName: "Nguyen A", email: "a@example.com", targetBand: 6.5 },
    { id: "st-2", fullName: "Tran B", email: "b@example.com", targetBand: 7.0 },
  ],
}

const SAMPLE_CLASS_ANALYTICS: ClassAnalytics = {
  classId: "class-1",
  className: "IELTS 6.5",
  studentsCount: 2,
  targetBand: 6.8,
  average: { listening: 6.5, reading: 6.5, writing: 6.0, overall: 6.5 },
  assignmentSeries: [
    {
      assignmentId: "asg-1",
      title: "Bài kiểm tra 1",
      date: "2026-11-20T00:00:00Z",
      label: "Bài 1",
      examKind: "mock",
      meanBand: 6.5,
      medianBand: 6.5,
      listeningMean: 6.5,
      readingMean: 6.5,
      writingMean: 6.0,
      meanPracticePct: null,
      submittedCount: 2,
      totalStudents: 2,
      submissionRatePct: 100,
    },
  ],
  needSupport: [{ studentId: "st-1", fullName: "Nguyen A", overall: 5.0 }],
  students: [
    {
      student: { id: "st-1", fullName: "Nguyen A", email: "a@example.com" },
      attempts: 2,
      listening: 5.0,
      reading: 5.0,
      writing: 5.0,
      overall: 5.0,
    },
    {
      student: { id: "st-2", fullName: "Tran B", email: "b@example.com" },
      attempts: 2,
      listening: 7.5,
      reading: 7.5,
      writing: 7.0,
      overall: 7.5,
    },
  ],
}

const SAMPLE_EXAM_ANALYTICS: ExamAnalytics = {
  examId: "exam-1",
  examTitle: "Cambridge 19 Test 1",
  attemptCount: 12,
  averageBand: 6.5,
  bandDistribution: [{ band: "6.5", count: 5 }],
  sectionAccuracy: [{ label: "Section 1", skill: "listening", accuracy: 78 }],
  hardestQuestions: [
    {
      questionId: "q-1",
      prompt: "What is X?",
      skill: "reading",
      part: 2,
      accuracy: 35,
    },
  ],
}

describe("TeacherAnalyticsPage (/teacher/analytics)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()

    vi.mocked(useClassesQuery).mockReturnValue({
      data: SAMPLE_CLASSES,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(useClassDetailQuery).mockReturnValue({
      data: SAMPLE_CLASS_DETAIL,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassDetailQuery>)

    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: SAMPLE_CLASS_ANALYTICS,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    vi.mocked(useExamsQuery).mockReturnValue({
      data: { items: [{ id: "exam-1", title: "Cambridge 19 Test 1" }] },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamsQuery>)

    vi.mocked(useExamAnalyticsQuery).mockReturnValue({
      data: SAMPLE_EXAM_ANALYTICS,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamAnalyticsQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("khi view='class', hiển thị WorkspaceHeader, AreaTrendChart KPI tabs, SkillBarsChart, link 'Báo cáo tuần' và needSupport", () => {
    render(<TeacherAnalyticsPage />)

    expect(screen.getByText("Phân tích kết quả")).toBeTruthy()
    expect(screen.getAllByText("Band tổng TB").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("Điểm trung bình thấp hơn mục tiêu lớp")).toBeTruthy()
    expect(screen.queryByText("Overall TB")).toBeNull()

    const overallTab = screen.getByRole("tab", { name: /Band tổng TB/i })
    expect(overallTab.getAttribute("aria-selected")).toBe("true")
    const readingTab = screen.getByRole("tab", { name: /Reading/i })
    fireEvent.click(readingTab)
    expect(readingTab.getAttribute("aria-selected")).toBe("true")

    const reportLink = screen.getByRole("link", { name: /Báo cáo tuần/i })
    expect(reportLink.getAttribute("href")).toBe("/teacher/classes/class-1/reports")

    const progressLinks = screen.getAllByRole("link", { name: "Xem tiến độ" })
    expect(
      progressLinks.some(
        (el) => el.getAttribute("href") === "/teacher/students/st-1/progress"
      )
    ).toBe(true)

    fireEvent.click(screen.getByRole("button", { name: "Xem nhanh" }))
    const sheet = screen.getByTestId("student-progress-sheet")
    expect(sheet.getAttribute("data-student-id")).toBe("st-1")
  })

  it("khi chuyển sang view='exam', hiển thị link 'Xem đề thi', phân bố band và Top 5 câu hỏi sai nhiều nhất", () => {
    queryStore.set("view", "exam")
    render(<TeacherAnalyticsPage />)

    const examLink = screen.getByRole("link", { name: /Xem đề thi/i })
    expect(examLink.getAttribute("href")).toBe("/teacher/exams/exam-1")

    expect(screen.getByText("Phân bố band điểm")).toBeTruthy()
    expect(screen.getByText("Top 5 câu hỏi sai nhiều nhất")).toBeTruthy()
    expect(screen.getByText("What is X?")).toBeTruthy()
  })

  it("hiển thị QueryError kèm nút Thử lại khi classesQuery lỗi thay vì empty state giả", () => {
    const refetchClasses = vi.fn()
    vi.mocked(useClassesQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Failed"),
      refetch: refetchClasses,
    } as unknown as ReturnType<typeof useClassesQuery>)
    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    render(<TeacherAnalyticsPage />)

    expect(screen.getByText("Không tải được dữ liệu")).toBeTruthy()
    expect(screen.queryByText("Chưa có dữ liệu thống kê")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetchClasses).toHaveBeenCalledTimes(1)
  })

  it("render AnalyticsFilterBar phẳng, 0 StatCard, delta pills, avatar chữ cái và không dùng font-mono ở view='class'", () => {
    const { container } = render(<TeacherAnalyticsPage />)

    const filterBar = container.querySelector('[data-slot="analytics-filter-bar"]')
    expect(filterBar).not.toBeNull()
    expect(filterBar?.className).not.toContain("bg-surface")
    expect(filterBar?.className).not.toContain("border-border")

    expect(container.querySelectorAll('[data-slot="stat-card"]').length).toBe(0)
    expect(container.querySelector('[data-slot="area-trend-chart"]')).not.toBeNull()

    // Delta pill so với mục tiêu lớp (6.5 vs 6.8 => -0.3) trong AreaTrendChart
    const chartWarningDeltas = container.querySelectorAll(
      '[data-slot="area-trend-chart"] [data-slot="badge"][data-variant="warning"]'
    )
    expect(chartWarningDeltas.length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText("-0.3").length).toBeGreaterThanOrEqual(3)

    // Initials avatar trong bảng xếp hạng
    expect(screen.getByText("NA")).toBeTruthy()
    expect(screen.getByText("TB")).toBeTruthy()

    // Mobile subline không bị truncate che mất mục tiêu
    const mobileSublines = Array.from(
      container.querySelectorAll('[data-slot="analytics-mobile-subline"]')
    )
    expect(mobileSublines).toHaveLength(2)
    expect(mobileSublines[0].className).not.toContain("truncate")
    expect(mobileSublines[0].className).toContain("flex-wrap")
    expect(mobileSublines[0].textContent).toContain("L 7.5 · R 7.5 · W 7.0")
    expect(mobileSublines[0].textContent).toContain("Mục tiêu 7.0")

    // Không dùng font-mono trong analytics class view
    expect(container.querySelectorAll(".font-mono").length).toBe(0)
  })

  it("ưu tiên chọn lớp có dữ liệu khi thiếu ?id= và giữ nguyên lớp rỗng khi được chọn thủ công kèm emptyAction", () => {
    const mixedClasses: ClassSummary[] = [
      {
        id: "class-empty",
        name: "IELTS Writing & Reading — K16",
        code: "K6WR8C",
        studentsCount: 0,
        assignmentsCount: 0,
      },
      ...SAMPLE_CLASSES,
    ]
    vi.mocked(useClassesQuery).mockReturnValue({
      data: mixedClasses,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassesQuery>)

    expect(pickDefaultClassId(mixedClasses)).toBe("class-1")

    const { unmount } = render(<TeacherAnalyticsPage />)
    expect(vi.mocked(useClassAnalyticsQuery)).toHaveBeenCalledWith("class-1", true)
    unmount()

    // Khi chọn thủ công lớp rỗng qua ?id=class-empty, không ghi đè và render empty state + emptyAction
    queryStore.set("id", "class-empty")
    vi.mocked(useClassDetailQuery).mockReturnValue({
      data: {
        id: "class-empty",
        name: "IELTS Writing & Reading — K16",
        code: "K6WR8C",
        studentsCount: 0,
        students: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassDetailQuery>)
    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: {
        classId: "class-empty",
        className: "IELTS Writing & Reading — K16",
        studentsCount: 0,
        average: { listening: null, reading: null, writing: null, overall: null },
        needSupport: [],
        students: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    const { container } = render(<TeacherAnalyticsPage />)
    expect(vi.mocked(useClassAnalyticsQuery)).toHaveBeenCalledWith("class-empty", true)
    expect(container.querySelector('[data-slot="area-trend-empty-ghost"]')).not.toBeNull()
    expect(screen.getByText("0.0")).toBeTruthy()
    expect(screen.getByText("9.0")).toBeTruthy()

    const assignLink = screen.getByRole("link", {
      name: /Giao đề thi cho lớp này/i,
    })
    expect(assignLink.getAttribute("href")).toBe("/teacher/assignments?action=assign")

    const overallTab = screen.getByRole("tab", { name: /Band tổng TB/i })
    expect(overallTab.getAttribute("aria-selected")).toBe("true")
    fireEvent.click(screen.getByRole("button", { name: "%" }))
    expect(screen.getByRole("button", { name: "%" }).getAttribute("aria-pressed")).toBe("true")
    expect(screen.getByRole("tab", { name: /Độ chính xác Practice/i })).toBeTruthy()
  })

  it("ẩn hoàn toàn khối Học sinh cần hỗ trợ khi needSupport rỗng", () => {
    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: {
        ...SAMPLE_CLASS_ANALYTICS,
        needSupport: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    const { container } = render(<TeacherAnalyticsPage />)
    expect(container.querySelector('[data-slot="analytics-need-support"]')).toBeNull()
    expect(screen.queryByText("Học sinh cần hỗ trợ")).toBeNull()
    expect(screen.queryByText("Điểm trung bình thấp hơn mục tiêu lớp")).toBeNull()
  })

  it("ưu tiên đề đã xuất bản có lượt làm ở view='exam', hiển thị '—' khi attemptCount=0 và không dùng font-mono ở thành phần M3", () => {
    const mixedExams = [
      {
        id: "exam-draft",
        title: "Đề nháp",
        status: "draft" as const,
        durationMinutes: 60,
        createdAt: "2026-11-27T00:00:00Z",
        attemptsCount: 0,
      },
      {
        id: "exam-no-attempts",
        title: "Đề chưa có lượt làm",
        status: "published" as const,
        durationMinutes: 60,
        createdAt: "2026-11-26T00:00:00Z",
        attemptsCount: 0,
      },
      {
        id: "exam-active",
        title: "Cambridge 19 Test 1",
        status: "published" as const,
        durationMinutes: 60,
        createdAt: "2026-11-25T00:00:00Z",
        attemptsCount: 12,
        hasAttempts: true,
      },
    ]
    expect(pickDefaultExamId(mixedExams)).toBe("exam-active")

    queryStore.set("view", "exam")
    vi.mocked(useExamsQuery).mockReturnValue({
      data: { items: mixedExams },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamsQuery>)

    const { container, rerender } = render(<TeacherAnalyticsPage />)
    expect(vi.mocked(useExamAnalyticsQuery)).toHaveBeenCalledWith("exam-active", true, undefined)
    expect(container.querySelectorAll('[data-slot="stat-card"]').length).toBe(0)

    // Không dùng font-mono trong analytics exam view (bao gồm cả BarChart)
    expect(container.querySelectorAll(".font-mono").length).toBe(0)

    // Khi attemptCount = 0 hoặc averageBand = 0 (đề raw) thì Band trung bình hiển thị "—" thay vì "0.0"
    vi.mocked(useExamAnalyticsQuery).mockReturnValue({
      data: {
        ...SAMPLE_EXAM_ANALYTICS,
        attemptCount: 3,
        averageBand: 0,
        hardestQuestions: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamAnalyticsQuery>)

    rerender(<TeacherAnalyticsPage />)
    expect(screen.queryByText("0.0")).toBeNull()
  })

  it("ưu tiên lớp K14 có nhiều bài tập/học sinh hơn K12, ưu tiên đề band hơn raw, và cắt Top 5 câu hỏi sai nhiều nhất", () => {
    expect(
      pickDefaultClassId([
        { id: "cls-k12", name: "IELTS Intensive K12", code: "24NZSE", studentsCount: 2, assignmentsCount: 1 },
        { id: "cls-k14", name: "IELTS Intensive 7.0 — K14", code: "K4M7NA", studentsCount: 6, assignmentsCount: 3 },
      ])
    ).toBe("cls-k14")

    expect(
      pickDefaultExamId([
        {
          id: "exam-raw",
          title: "Urban Microclimates",
          status: "published",
          scoringMode: "raw",
          durationMinutes: 20,
          createdAt: "2026-11-27T00:00:00Z",
          attemptsCount: 1,
          hasAttempts: true,
        },
        {
          id: "exam-band",
          title: "Cambridge IELTS 19",
          status: "published",
          scoringMode: "band",
          durationMinutes: 140,
          createdAt: "2026-11-26T00:00:00Z",
          attemptsCount: 8,
          hasAttempts: true,
        },
      ])
    ).toBe("exam-band")

    expect(
      pickDefaultExamId([
        {
          id: "exam-draft-with-attempts",
          title: "Đề nháp có bài nộp",
          status: "draft",
          scoringMode: "band",
          durationMinutes: 60,
          createdAt: "2026-11-27T00:00:00Z",
          attemptsCount: 15,
          hasAttempts: true,
        },
        {
          id: "exam-published-zero",
          title: "Đề xuất bản chưa có bài nộp",
          status: "published",
          scoringMode: "band",
          durationMinutes: 60,
          createdAt: "2026-11-26T00:00:00Z",
          attemptsCount: 0,
        },
      ])
    ).toBe("exam-published-zero")

    expect(
      pickDefaultExamId([
        {
          id: "exam-draft-only",
          title: "Đề nháp duy nhất",
          status: "draft",
          scoringMode: "band",
          durationMinutes: 60,
          createdAt: "2026-11-27T00:00:00Z",
          attemptsCount: 5,
          hasAttempts: true,
        },
      ])
    ).toBe("exam-draft-only")

    queryStore.set("view", "exam")
    vi.mocked(useExamAnalyticsQuery).mockReturnValue({
      data: {
        ...SAMPLE_EXAM_ANALYTICS,
        hardestQuestions: Array.from({ length: 8 }, (_, idx) => ({
          questionId: `q-${idx + 1}`,
          prompt: `Hard question ${idx + 1}`,
          skill: "reading" as const,
          part: 1,
          accuracy: 30 + idx * 5,
        })),
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamAnalyticsQuery>)

    render(<TeacherAnalyticsPage />)
    expect(screen.getByText("Hard question 1")).toBeTruthy()
    expect(screen.getByText("Hard question 5")).toBeTruthy()
    expect(screen.queryByText("Hard question 6")).toBeNull()
  })
})
