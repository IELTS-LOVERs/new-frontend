import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StudentCompactProgress } from "./student-compact-progress"
import StudentDashboardPage from "../page"
import type { StudentDashboardStats, StudentProgressAnalytics } from "@/lib/api/types"

const mockUseStudentDashboardQuery = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()
const mockUseStudentProgressQuery = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseMyWarningsQuery = vi.fn()
const mockGetCurrentPlacementApi = vi.fn()
const mockGetCurrentStudyPlanApi = vi.fn()
const mockGetVocabularyStatsApi = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useStudentDashboardQuery: (...args: unknown[]) => mockUseStudentDashboardQuery(...args),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useStudentProgressQuery: (...args: unknown[]) => mockUseStudentProgressQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
}))

vi.mock("@/hooks/use-students", () => ({
  useMyWarningsQuery: (...args: unknown[]) => mockUseMyWarningsQuery(...args),
  useAcknowledgeWarningMutation: () => ({ isPending: false, mutate: vi.fn() }),
}))

vi.mock("@/lib/api/placement", () => ({
  getCurrentPlacementApi: () => mockGetCurrentPlacementApi(),
}))

vi.mock("@/lib/api/study-plans", () => ({
  getCurrentStudyPlanApi: () => mockGetCurrentStudyPlanApi(),
}))

vi.mock("@/lib/api/vocabulary", () => ({
  getVocabularyStatsApi: () => mockGetVocabularyStatsApi(),
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (
    selector: (s: {
      user: { id: string; fullName: string; role: string; targetBand: number; examDate?: string }
    }) => unknown
  ) =>
    selector({
      user: {
        id: "stu-1",
        fullName: "Minh Anh",
        role: "student",
        targetBand: 7.0,
        examDate: "2027-01-15T00:00:00.000Z",
      },
    }),
}))

vi.mock("@/components/shared/start-exam-dialog", () => ({
  StartExamDialog: () => null,
}))

vi.mock("@/features/analytics/components/progress-trend-chart-card", () => ({
  countMockAttempts: (analytics: StudentProgressAnalytics) =>
    analytics.rollingMockBand?.mockAttemptsCount ?? 0,
  StudentProgressTrend: () => <div data-testid="student-progress-trend" />,
}))

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

const baseProgress: StudentProgressAnalytics = {
  studentId: "stu-1",
  student: { id: "stu-1", fullName: "Minh Anh", email: "minhanh@test.com" },
  targetBand: 7.0,
  deltaFromTarget: -0.5,
  latest: { listening: 7.0, reading: 7.5, writing: 6.0, overall: 6.5 },
  rollingMockBand: {
    listening: 7.0,
    reading: 7.5,
    writing: 6.0,
    speaking: 6.5,
    overall: 6.5,
    mockAttemptsCount: 2,
  },
  points: [],
}

const baseDashboard: StudentDashboardStats = {
  assignedCount: 1,
  inProgressCount: 0,
  submittedCount: 2,
  averageBand: 6.5,
  examDate: "2027-01-15T00:00:00.000Z",
  daysToExam: 39,
  upcomingAssignments: [],
  recentAttempts: [],
}

beforeEach(() => {
  mockUseStudentDashboardQuery.mockReset()
  mockUseMyAttemptsQuery.mockReset()
  mockUseStudentProgressQuery.mockReset()
  mockUseClassesQuery.mockReset()
  mockUseMyWarningsQuery.mockReset()
  mockGetCurrentPlacementApi.mockReset()
  mockGetCurrentStudyPlanApi.mockReset()
  mockGetVocabularyStatsApi.mockReset()

  mockUseMyAttemptsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    isSuccess: true,
    data: { items: [] },
    refetch: vi.fn(),
  })
  mockUseMyWarningsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: [],
    refetch: vi.fn(),
  })
  mockUseClassesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    isSuccess: true,
    data: [],
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("StudentCompactProgress (4 Skills)", () => {
  it("renders all 4 skills including rollingMockBand.speaking", () => {
    render(
      <StudentCompactProgress
        progress={baseProgress}
        dashboard={baseDashboard}
        targetBand={7.0}
        isLoading={false}
        isError={false}
        error={null}
        onRetry={vi.fn()}
      />
    )

    const strip = screen.getByTestId("four-skill-progress-strip")
    expect(strip.textContent).toContain("Listening")
    expect(strip.textContent).toContain("Reading")
    expect(strip.textContent).toContain("Writing")
    expect(strip.textContent).toContain("Speaking")
    expect(strip.textContent).toContain("7.0")
    expect(strip.textContent).toContain("7.5")
    expect(strip.textContent).toContain("6.0")
    expect(strip.textContent).toContain("6.5")
  })

  it("shows Speaking practice progress fallback when rollingMockBand.speaking is null", () => {
    const noSpeakingMock: StudentProgressAnalytics = {
      ...baseProgress,
      rollingMockBand: {
        listening: 7.0,
        reading: 7.5,
        writing: 6.0,
        speaking: null,
        overall: 6.5,
        mockAttemptsCount: 1,
      },
      points: [
        {
          attemptId: "att-s1",
          examId: "ex-s1",
          examTitle: "Speaking Part 2",
          submittedAt: "2026-12-01T00:00:00.000Z",
          examKind: "practice",
          skills: ["speaking"],
        },
      ],
    }

    render(
      <StudentCompactProgress
        progress={noSpeakingMock}
        dashboard={baseDashboard}
        targetBand={7.0}
        isLoading={false}
        isError={false}
        error={null}
        onRetry={vi.fn()}
      />
    )

    const strip = screen.getByTestId("four-skill-progress-strip")
    expect(strip.textContent).toContain("Speaking")
    expect(strip.textContent).toContain("Đã luyện Speaking")
  })
})

describe("StudentDashboardPage homepage widgets & header", () => {
  it("always renders 'Vào Kho Tự luyện' even when examDate is set and hides PlacementBanner when invitation is null", async () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: baseDashboard,
      refetch: vi.fn(),
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: baseProgress,
      refetch: vi.fn(),
    })
    mockGetCurrentPlacementApi.mockResolvedValue({
      invitation: null,
      intakeDefaults: {
        fullName: "Minh Anh",
        classLevelLabel: null,
        phone: null,
        parentPhone: null,
        targetBand: 7.0,
        examDate: null,
      },
      latestResult: null,
    })
    mockGetCurrentStudyPlanApi.mockResolvedValue({
      plan: null,
      currentWeekIndex: null,
      isExpiredCycle: false,
      progress: [],
    })
    mockGetVocabularyStatsApi.mockResolvedValue({
      total: 12,
      dueToday: 4,
      mastered: 3,
    })

    render(<StudentDashboardPage />, { wrapper: createWrapper() })

    const practiceLink = screen.getByRole("link", { name: /Vào Kho Tự luyện/i })
    expect(practiceLink.getAttribute("href")).toBe("/student/practice")
    expect(screen.getByText(/39 ngày/i)).toBeTruthy()

    // Placement banner must NOT appear when invitation is null
    const reviewLink = await screen.findByRole("link", { name: /Ôn tập ngay/i })
    expect(reviewLink.getAttribute("href")).toBe("/student/vocabulary/review")
    expect(screen.queryByTestId("placement-banner-card")).toBeNull()
    expect(screen.getByRole("link", { name: /Lập kế hoạch học/i }).getAttribute("href")).toBe(
      "/student/plan"
    )
  })

  it("renders PlacementBannerCard when invitation is active", async () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: baseDashboard,
      refetch: vi.fn(),
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: baseProgress,
      refetch: vi.fn(),
    })
    mockGetCurrentPlacementApi.mockResolvedValue({
      invitation: {
        id: "inv-1",
        status: "assigned",
        attemptId: null,
        intakeCompletedAt: null,
        showScoreAfterSubmit: true,
        exam: {
          id: "ex-place-1",
          title: "Placement Test Đầu Vào A1",
          durationMinutes: 60,
          skills: ["listening", "reading", "writing"],
        },
      },
      intakeDefaults: {
        fullName: "Minh Anh",
        classLevelLabel: null,
        phone: null,
        parentPhone: null,
        targetBand: 7.0,
        examDate: null,
      },
      latestResult: null,
    })
    mockGetCurrentStudyPlanApi.mockResolvedValue({
      plan: null,
      currentWeekIndex: null,
      isExpiredCycle: false,
      progress: [],
    })
    mockGetVocabularyStatsApi.mockResolvedValue({ total: 0, dueToday: 0, mastered: 0 })

    render(<StudentDashboardPage />, { wrapper: createWrapper() })

    const banner = await screen.findByTestId("placement-banner-card")
    expect(banner.textContent).toContain("Placement Test Đầu Vào A1")
    expect(screen.getByRole("link", { name: /Làm bài kiểm tra đầu vào/i }).getAttribute("href")).toBe(
      "/student/placement"
    )
  })
})
