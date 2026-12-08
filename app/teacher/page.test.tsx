import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import TeacherDashboardPage from "./page"
import { useTeacherDashboardQuery } from "@/hooks/use-dashboard"
import type { TeacherDashboardStats } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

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

vi.mock("@/hooks/use-dashboard", () => ({
  useTeacherDashboardQuery: vi.fn(),
}))

vi.mock("@/components/shared/student-warnings-dialog", () => ({
  StudentWarningsDialog: ({
    student,
  }: {
    student: { id: string; fullName: string } | null
  }) =>
    student ? (
      <div data-testid="student-warnings-dialog">{student.fullName}</div>
    ) : null,
}))

function makeCockpitPayload(
  overrides: Partial<TeacherDashboardStats> = {}
): TeacherDashboardStats {
  const upcomingDeadline = new Date(Date.now() + 2 * 86_400_000).toISOString()
  return {
    totalClasses: 1,
    totalStudents: 15,
    pendingGradingCount: 2,
    averageScore: 6.5,
    suspiciousAttemptsCount: 1,
    classSummaries: [
      {
        classId: "cls-1",
        name: "IELTS 6.5",
        code: "CLS65",
        targetBand: 7.0,
        studentsCount: 15,
        nextSessionAt: null,
        rollingClassBand: 6.5,
        activeCompletionRatePct: 80,
        atRiskCount: 1,
      },
    ],
    assignmentTriage: [
      {
        assignmentId: "asg-1",
        examId: "exam-1",
        examTitle: "Đề kiểm tra tuần 4",
        examKind: "mock",
        classId: "cls-1",
        className: "IELTS 6.5",
        deadline: upcomingDeadline,
        totalStudents: 15,
        submittedOnTimeCount: 10,
        submittedLateCount: 1,
        inProgressCount: 2,
        notStartedCount: 1,
        expiredNotSubmittedCount: 1,
        pendingWritingCount: 2,
      },
    ],
    writingSlaSummary: {
      under24h: 0,
      between24And48h: 1,
      over48h: 1,
      urgentItems: [
        {
          attemptId: "att-1",
          studentName: "Nguyễn An",
          classId: "cls-1",
          className: "IELTS 6.5",
          examTitle: "Cambridge 19 Test 1",
          submittedAt: "2026-11-26T10:00:00Z",
          waitingHours: 49,
          slaTier: "overdue_48h",
          wordCount: 320,
          hasSuspiciousActivity: false,
        },
        {
          attemptId: "att-pending-extra",
          studentName: "Phạm Hoa",
          classId: "cls-1",
          className: "IELTS 6.5",
          examTitle: "IELTS Mock 03",
          submittedAt: "2026-11-25T10:00:00Z",
          waitingHours: 30,
          slaTier: "warning_24h",
          wordCount: 280,
          hasSuspiciousActivity: false,
        },
      ],
    },
    atRiskStudents: [
      {
        studentId: "st-risk",
        fullName: "Lê Minh",
        classId: "cls-1",
        className: "IELTS 6.5",
        rollingBand: 5.5,
        targetBand: 7.0,
        daysSinceLastAttempt: 8,
        onTimeCompletionRate30d: 50,
        signals: [
          {
            code: "INACTIVE_7D",
            severity: "warning",
            label: "Nghỉ 8 ngày",
          },
        ],
      },
    ],
    topMissedQuestions: [
      {
        assignmentId: "asg-1",
        assignmentTitle: "Đề kiểm tra tuần 4",
        className: "IELTS 6.5",
        questionId: "q-14",
        questionNumber: 14,
        groupType: "true_false_not_given",
        skill: "reading",
        wrongRatePct: 68,
        totalSubmitted: 11,
      },
    ],
    recentSubmissions: [
      {
        attemptId: "att-1",
        studentId: "st-1",
        studentName: "Nguyễn An",
        examTitle: "Cambridge 19 Test 1",
        submittedAt: "2026-11-26T10:00:00Z",
        overallBand: null,
        suspicious: false,
        scoringMode: "band",
      },
      {
        attemptId: "att-2",
        studentId: "st-2",
        studentName: "Trần Bình",
        examTitle: "Cambridge 19 Test 2",
        submittedAt: "2026-11-26T09:00:00Z",
        overallBand: 7.0,
        suspicious: false,
        scoringMode: "band",
      },
      {
        attemptId: "att-susp",
        studentId: "st-3",
        studentName: "Hoàng Nam",
        examTitle: "IELTS Mock 04",
        submittedAt: "2026-11-24T10:00:00Z",
        overallBand: 6.5,
        suspicious: true,
        scoringMode: "band",
      },
    ],
    ...overrides,
  }
}

describe("TeacherDashboardPage (/teacher)", () => {
  beforeEach(() => {
    vi.clearAllMocks()

    useAuthStore.setState({
      user: {
        id: "teacher-1",
        email: "full@example.com",
        fullName: "Cô Hoa",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "full" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })

    vi.mocked(useTeacherDashboardQuery).mockReturnValue({
      data: makeCockpitPayload(),
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTeacherDashboardQuery>)
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
  })

  it("hiển thị WorkspaceHeader, tiến độ bài giao 5 trạng thái, hàng đợi SLA Writing, cảnh báo XAI và câu hỏi sai nhiều", () => {
    render(<TeacherDashboardPage />)

    expect(screen.getByText("Tổng quan giảng dạy")).toBeTruthy()
    expect(screen.getByText("Việc cần xử lý trước buổi học")).toBeTruthy()
    expect(
      screen.getByRole("link", { name: /Tạo đề thi mới/i }).getAttribute("href")
    ).toBe("/teacher/exams/new")

    // Tiến độ bài giao 5 trạng thái
    expect(screen.getByText("11/15")).toBeTruthy()
    expect(
      screen.getByText("Đúng hạn 10 · Nộp muộn 1 · Đang làm 2 · Chưa mở 1 · Quá hạn 1")
    ).toBeTruthy()

    // Hàng đợi chấm Writing theo SLA
    expect(screen.getByText("49 giờ")).toBeTruthy()
    const gradeLinks = screen.getAllByRole("link", { name: /Chấm ngay/i })
    expect(gradeLinks.some((el) => el.getAttribute("href") === "/teacher/grading/att-1")).toBe(
      true
    )

    // Học viên cần chú ý với XAI signal & nút Nhắc nhở / Tiến độ
    expect(screen.getByText("Lê Minh")).toBeTruthy()
    expect(screen.getByText("Nghỉ 8 ngày")).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Tiến độ" }).getAttribute("href")
    ).toBe("/teacher/students/st-risk/progress")
    fireEvent.click(screen.getByRole("button", { name: "Nhắc nhở" }))
    expect(screen.getByTestId("student-warnings-dialog").textContent).toBe("Lê Minh")

    // Câu hỏi sai nhiều & sức khỏe lớp học
    expect(screen.getByText("Câu 14 · Reading")).toBeTruthy()
    expect(screen.getByText("68% sai")).toBeTruthy()
    const classLink = screen
      .getAllByRole("link")
      .find((el) => el.getAttribute("href") === "/teacher/analytics?view=class&id=cls-1")
    expect(classLink).toBeTruthy()

    const viewLinks = screen.getAllByRole("link", { name: "Xem bài" })
    expect(viewLinks.some((el) => el.getAttribute("href") === "/teacher/submissions/att-2")).toBe(
      true
    )
  })

  it("hiển thị QueryError kèm nút Thử lại khi dashboardQuery lỗi", () => {
    const refetch = vi.fn()
    vi.mocked(useTeacherDashboardQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network error"),
      refetch,
    } as unknown as ReturnType<typeof useTeacherDashboardQuery>)

    render(<TeacherDashboardPage />)

    expect(screen.getByText("Không tải được dữ liệu tổng quan.")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("render Unified 4-col Metric Strip thay cho 4 StatCard với font-sans tabular-nums (0 font-mono)", () => {
    const { container } = render(<TeacherDashboardPage />)

    const strip = container.querySelector('[data-slot="teacher-metric-strip"]') as HTMLElement
    expect(strip).not.toBeNull()
    expect(container.querySelectorAll('[data-slot="stat-card"]').length).toBe(0)

    expect(within(strip).getByText("Bài giao sắp hạn hoặc vừa đóng")).toBeTruthy()
    expect(within(strip).getByText("Writing chờ chấm")).toBeTruthy()
    expect(within(strip).getByText("Học viên có nguy cơ")).toBeTruthy()
    expect(within(strip).getByText("Phiên cần rà soát")).toBeTruthy()
    expect(within(strip).getByText("1 bài >48 giờ · 1 bài 24–48 giờ")).toBeTruthy()

    const statValues = container.querySelectorAll('[data-slot="stat-value"]')
    expect(statValues.length).toBe(4)
    statValues.forEach((el) => {
      expect(el.className).toContain("font-sans")
      expect(el.className).toContain("tabular-nums")
      expect(el.className).not.toContain("font-mono")
    })
  })

  it("hiển thị empty states sạch sẽ khi chưa có lớp, bài giao, hàng đợi hay cảnh báo", () => {
    vi.mocked(useTeacherDashboardQuery).mockReturnValue({
      data: makeCockpitPayload({
        pendingGradingCount: 0,
        suspiciousAttemptsCount: 0,
        classSummaries: [],
        assignmentTriage: [],
        writingSlaSummary: { under24h: 0, between24And48h: 0, over48h: 0, urgentItems: [] },
        atRiskStudents: [],
        topMissedQuestions: [],
        recentSubmissions: [],
      }),
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTeacherDashboardQuery>)

    render(<TeacherDashboardPage />)

    expect(screen.getByText("Chưa có bài giao gần hạn.")).toBeTruthy()
    expect(screen.getByText("Không có bài Writing trong hàng đợi.")).toBeTruthy()
    expect(screen.getByText("Chưa có tín hiệu cần can thiệp.")).toBeTruthy()
    expect(screen.getByText("Chưa có thống kê câu hỏi.")).toBeTruthy()
    const createClassLink = screen.getByRole("link", { name: "Tạo lớp đầu tiên" })
    expect(createClassLink.getAttribute("href")).toBe("/teacher/classes?action=create")
  })

  it("lọc bảng bài nộp gần đây theo tab (gộp dedupe pendingItems ngoài top 5) và dùng font-sans tabular-nums", () => {
    const { container } = render(<TeacherDashboardPage />)

    // Avatar chữ cái & nút Chấm ngay
    expect(screen.getByText("NA")).toBeTruthy()
    expect(screen.getByText("TB")).toBeTruthy()
    const tableEl = container.querySelector('[data-slot="table"]') as HTMLElement
    const gradeNowLink = within(tableEl).getByRole("link", { name: /Chấm ngay/i })
    expect(gradeNowLink.getAttribute("href")).toBe("/teacher/grading/att-1")

    // Không dùng font-mono trong bảng bài nộp gần đây và TabsList override h-auto trên mobile
    expect(tableEl.querySelectorAll(".font-mono").length).toBe(0)
    const tabListEl = container.querySelector('[data-slot="tabs-list"]')
    expect(tabListEl?.className).toContain("group-data-horizontal/tabs:h-auto")

    // Chuyển tab "Chờ chấm Writing" -> hiện Nguyễn An + Phạm Hoa (ngoài recentSubmissions), ẩn Trần Bình
    const pendingTab = screen.getByRole("tab", { name: /Chờ chấm Writing/i })
    fireEvent.mouseDown(pendingTab, { button: 0 })
    fireEvent.click(pendingTab)
    expect(within(tableEl).getByText("Nguyễn An")).toBeTruthy()
    expect(within(tableEl).getByText("Phạm Hoa")).toBeTruthy()
    expect(within(tableEl).queryByText("Trần Bình")).toBeNull()

    // Chuyển tab "Cần kiểm tra" -> hiện Hoàng Nam (suspicious: true)
    const suspiciousTab = screen.getByRole("tab", { name: /Cần kiểm tra/i })
    fireEvent.mouseDown(suspiciousTab, { button: 0 })
    fireEvent.click(suspiciousTab)
    expect(within(tableEl).getByText("Hoàng Nam")).toBeTruthy()
    expect(within(tableEl).queryByText("Trần Bình")).toBeNull()
  })

  it("D6: gates useTeacherDashboardQuery (enabled=false) and shows link to /teacher/submissions when grader", () => {
    useAuthStore.setState({
      user: {
        id: "grader-1",
        email: "grader@example.com",
        fullName: "Trợ giảng An",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "grader" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })

    render(<TeacherDashboardPage />)

    expect(useTeacherDashboardQuery).toHaveBeenCalledWith(false, undefined)
    const link = screen.getByRole("link", { name: /Bài nộp & Chấm điểm/i })
    expect(link.getAttribute("href")).toBe("/teacher/submissions")
  })

  it("calls useTeacherDashboardQuery with enabled=true for full teacher", () => {
    render(<TeacherDashboardPage />)

    expect(useTeacherDashboardQuery).toHaveBeenCalledWith(true, undefined)
  })
})
