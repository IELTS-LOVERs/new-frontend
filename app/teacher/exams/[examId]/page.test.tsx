import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherExamDetailPage from "./page"
import type { TeacherExamDetail } from "@/lib/api/exams"

const mockUseTeacherExamDetailQuery = vi.fn()
const mockUseTeacherAssignmentsQuery = vi.fn()
const mockUseExamAnalyticsQuery = vi.fn()
const mockRefetch = vi.fn()
let mockTab = "overview"

vi.mock("next/navigation", () => ({
  useParams: () => ({ examId: "exam-1" }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: (_key: string, parser?: { defaultValue?: string }) => {
    const [val, setVal] = React.useState(mockTab || parser?.defaultValue || "overview")
    return [val, setVal]
  },
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { role: string } }) => unknown) =>
    selector({ user: { role: "teacher" } }),
}))

vi.mock("@/hooks/use-exams", () => ({
  useTeacherExamDetailQuery: (...args: unknown[]) =>
    mockUseTeacherExamDetailQuery(...args),
  useReopenExamMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useTeacherAssignmentsQuery: (...args: unknown[]) =>
    mockUseTeacherAssignmentsQuery(...args),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useExamAnalyticsQuery: (...args: unknown[]) => mockUseExamAnalyticsQuery(...args),
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog">AssignDialog</div> : null,
}))

vi.mock("@/components/shared/delete-exam-dialog", () => ({
  DeleteExamDialog: () => null,
}))

vi.mock("@/components/shared/edit-exam-button", () => ({
  EditExamButton: () => <button type="button">Chỉnh sửa</button>,
}))

vi.mock("@/components/shared/charts", () => ({
  BarChart: () => null,
  HBarChart: () => null,
  SkillBarsChart: () => null,
}))

vi.mock("@/features/exams/components/exam-curriculum-dialog", () => ({
  ExamCurriculumDialog: ({
    open,
    examTitle,
  }: {
    open: boolean
    examTitle?: string
  }) =>
    open ? <div role="dialog">CurriculumDialog:{examTitle}</div> : null,
}))

const TabsContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string
    onValueChange?: (v: string) => void
    children: React.ReactNode
  }) => (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div data-active-tab={value}>{children}</div>
    </TabsContext.Provider>
  ),
  TabsList: ({ children }: { children: React.ReactNode }) => (
    <div role="tablist">{children}</div>
  ),
  TabsTrigger: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return (
      <button
        type="button"
        role="tab"
        aria-selected={ctx.value === value}
        onClick={() => ctx.onValueChange?.(value)}
      >
        {children}
      </button>
    )
  },
  TabsContent: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return ctx.value === value ? <div>{children}</div> : null
  },
}))

function makeExamDetail(overrides: Partial<TeacherExamDetail> = {}): TeacherExamDetail {
  return {
    id: "exam-1",
    title: "Cambridge 18 Test 1",
    durationMinutes: 60,
    status: "published",
    kind: "mock",
    sections: [
      {
        id: "sec-1",
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "Sample passage",
        questionGroups: [],
      },
    ],
    ...overrides,
  }
}

describe("TeacherExamDetailPage (/teacher/exams/[examId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTab = "overview"
    mockRefetch.mockResolvedValue({})
    mockUseTeacherAssignmentsQuery.mockReturnValue({
      isLoading: false,
      data: { items: [] },
    })
    mockUseExamAnalyticsQuery.mockReturnValue({
      isLoading: false,
      data: { attemptCount: 0 },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("khi exam.kind === 'practice': breadcrumb trỏ /teacher/materials/exams?tab=practice, ẩn tab Đợt giao + Giao bài, tắt query assignments và mở lộ trình", () => {
    mockTab = "assignments"
    mockUseTeacherExamDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeExamDetail({
        title: "Cam 18 Reading Passage 1",
        kind: "practice",
        curriculum: { collectionName: "Cam 18", testNumber: 1, part: 1 },
      }),
      refetch: mockRefetch,
    })

    render(<TeacherExamDetailPage />)

    // Breadcrumb trỏ về Bài luyện tập (/teacher/materials/exams?tab=practice)
    expect(screen.getByRole("link", { name: "Tổng quan" }).getAttribute("href")).toBe(
      "/teacher"
    )
    expect(screen.getByRole("link", { name: "Bài luyện tập" }).getAttribute("href")).toBe(
      "/teacher/materials/exams?tab=practice"
    )
    expect(screen.queryByRole("link", { name: "Đề thi" })).toBeNull()

    // Không fetch assignments và ẩn tab assignments / nút Giao bài
    expect(mockUseTeacherAssignmentsQuery).toHaveBeenCalledWith(
      { examId: "exam-1", limit: 100 },
      false
    )
    expect(screen.queryByRole("tab", { name: /Đợt giao/ })).toBeNull()
    expect(screen.queryByRole("button", { name: /Giao bài/i })).toBeNull()

    // Clamp ?tab=assignments về overview
    expect(screen.getByText("Reading Passage 1")).toBeTruthy()
    expect(screen.getByText("Luyện tập")).toBeTruthy()
    expect(screen.getByText(/Bộ đề: Cam 18/)).toBeTruthy()

    // Hành động cho bài luyện tập
    expect(
      screen.getByRole("link", { name: /Xếp vào Bộ đề/i }).getAttribute("href")
    ).toBe("/teacher/materials/exams?tab=collections")
    fireEvent.click(screen.getByRole("button", { name: /Chỉnh sửa lộ trình/i }))
    expect(screen.getByRole("dialog").textContent).toContain("Cam 18 Reading Passage 1")
  })

  it("khi exam.kind === 'mock' và published: breadcrumb trỏ /teacher/materials/exams?tab=mock và hiển thị Đợt giao + Giao bài", () => {
    mockUseTeacherExamDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeExamDetail({ kind: "mock", status: "published" }),
      refetch: mockRefetch,
    })

    render(<TeacherExamDetailPage />)

    expect(screen.getByRole("link", { name: "Đề thi" }).getAttribute("href")).toBe(
      "/teacher/materials/exams?tab=mock"
    )
    expect(mockUseTeacherAssignmentsQuery).toHaveBeenCalledWith(
      { examId: "exam-1", limit: 100 },
      true
    )
    expect(screen.getByRole("tab", { name: /Đợt giao/ })).toBeTruthy()
    expect(screen.getByRole("button", { name: /Giao bài/i })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Chỉnh sửa lộ trình/i })).toBeNull()
  })

  it("khi exam.kind === 'mock', purpose === 'placement' và published: ẩn nút Giao bài", () => {
    mockUseTeacherExamDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeExamDetail({
        kind: "mock",
        purpose: "placement",
        status: "published",
      }),
      refetch: mockRefetch,
    })

    render(<TeacherExamDetailPage />)

    expect(screen.queryByRole("button", { name: /Giao bài/i })).toBeNull()
  })

  it("tab Thống kê hiển thị nhãn tiếng Việt thuần túy và bảng câu khó nhất", () => {
    mockTab = "analytics"
    mockUseTeacherExamDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeExamDetail({ kind: "mock", status: "published" }),
      refetch: mockRefetch,
    })
    mockUseExamAnalyticsQuery.mockReturnValue({
      isLoading: false,
      data: {
        attemptCount: 12,
        averageBand: 6.5,
        bandDistribution: [{ band: 6.5, count: 5 }],
        sectionAccuracy: [{ skill: "reading", part: 1, label: "Passage 1", accuracy: 78 }],
        hardestQuestions: [
          {
            questionId: "q-10",
            prompt: "Sample hard question",
            skill: "reading",
            part: 1,
            accuracy: 35,
            acceptedAnswer: "FALSE",
          },
        ],
      },
    })

    render(<TeacherExamDetailPage />)

    expect(screen.getByText("Tổng lượt nộp")).toBeTruthy()
    expect(screen.getByText("Điểm trung bình tổng")).toBeTruthy()
    expect(screen.getByText("Tỷ lệ đúng cao nhất")).toBeTruthy()
    expect(screen.getByText("Phần khó nhất")).toBeTruthy()
    expect(screen.queryByText(/Accuracy/i)).toBeNull()
    expect(screen.getByText("65%")).toBeTruthy()
    expect(screen.getByText("FALSE")).toBeTruthy()
  })
})
