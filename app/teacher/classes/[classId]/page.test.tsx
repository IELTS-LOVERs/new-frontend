import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import ClassDetailPage from "./page"
import {
  buildClassCsvContent,
  buildClassInviteText,
  computeBandDistribution,
  computeTargetAchievement,
  escapeCsvCell,
  sortRosterByOverall,
} from "./class-detail-helpers"
import { useClassDetailQuery, useRemoveStudentMutation } from "@/hooks/use-classes"
import { useTeacherAssignmentsQuery } from "@/hooks/use-assignments"
import { useClassAnalyticsQuery } from "@/hooks/use-analytics"
import type { ClassAnalytics, ClassDetail, ClassRosterStudent } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

vi.mock("next/navigation", () => ({
  useParams: () => ({ classId: "class-1" }),
}))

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

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  useQueryState: (_key: string, parser?: { defaultValue?: string }) =>
    React.useState(parser?.defaultValue ?? "students"),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassDetailQuery: vi.fn(),
  useAddStudentMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRemoveStudentMutation: vi.fn(),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useTeacherAssignmentsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useClassAnalyticsQuery: vi.fn(),
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: () => <div data-testid="assign-dialog" />,
}))

vi.mock("@/features/analytics/components/student-progress-sheet", () => ({
  StudentProgressSheet: () => <div data-testid="student-progress-sheet" />,
}))

function readBlobAsText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ""))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

const SAMPLE_CLASS_DETAIL: ClassDetail = {
  id: "class-1",
  name: "IELTS Intensive 6.5",
  code: "ABC 123",
  description: "Lớp luyện thi",
  studentsCount: 4,
  students: [
    {
      id: "st-1",
      fullName: '=CMD("calc")',
      email: "cmd@example.com",
      targetBand: 6.5,
    },
    {
      id: "st-2",
      fullName: 'Nguyen "Minh" Anh',
      email: "anh@example.com",
      targetBand: 7.0,
    },
    {
      id: "st-3",
      fullName: "Tran Binh",
      email: "binh@example.com",
      targetBand: 7.0,
    },
    {
      id: "st-4",
      fullName: "Le Chua Thi",
      email: "chuathi@example.com",
      targetBand: 6.5,
    },
  ],
}

const SAMPLE_ANALYTICS: ClassAnalytics = {
  classId: "class-1",
  className: "IELTS Intensive 6.5",
  studentsCount: 4,
  average: {
    listening: 6.8,
    reading: 7.0,
    writing: 6.5,
    overall: 6.8,
  },
  needSupport: [],
  students: [
    {
      student: { id: "st-1", fullName: '=CMD("calc")', email: "cmd@example.com" },
      attempts: 2,
      listening: 6.0,
      reading: 6.5,
      writing: 6.0,
      overall: 6.2,
    },
    {
      student: { id: "st-2", fullName: 'Nguyen "Minh" Anh', email: "anh@example.com" },
      attempts: 3,
      listening: 7.5,
      reading: 7.5,
      writing: 6.5,
      overall: 7.2,
    },
    {
      student: { id: "st-3", fullName: "Tran Binh", email: "binh@example.com" },
      attempts: 1,
      listening: 7.5,
      reading: 8.0,
      writing: 7.0,
      overall: 7.5,
    },
    {
      student: { id: "st-4", fullName: "Le Chua Thi", email: "chuathi@example.com" },
      attempts: 0,
      listening: null,
      reading: null,
      writing: null,
      overall: null,
    },
  ],
}

describe("class-detail-helpers", () => {
  it("escapeCsvCell thoát dấu ngoặc kép và vô hiệu hóa formula injection", () => {
    expect(escapeCsvCell('A "B" C')).toBe('"A ""B"" C"')
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()")
    expect(escapeCsvCell("+SUM(A1)")).toBe("'+SUM(A1)")
    expect(escapeCsvCell("-1+1")).toBe("'-1+1")
    expect(escapeCsvCell("@evil")).toBe("'@evil")
    expect(escapeCsvCell("\tcmd")).toBe("'\tcmd")
    expect(escapeCsvCell("\rcmd")).toBe('"\'\rcmd"')
    expect(escapeCsvCell(6.5)).toBe("6.5")
    expect(escapeCsvCell(null)).toBe("")
  })

  it("buildClassCsvContent thêm BOM \\uFEFF, thoát quotes và formula prefix", () => {
    const roster: ClassRosterStudent[] = [
      {
        id: "1",
        fullName: '=HYPERLINK("http://evil")',
        email: "user@example.com",
        targetBand: 6.5,
        attemptsCount: 2,
        listening: 6.5,
        reading: 7.0,
        writing: 6.0,
        overall: 6.5,
      },
      {
        id: "2",
        fullName: 'Pham "Hoang" Nam',
        email: "+admin@example.com",
        targetBand: null,
        attemptsCount: 0,
        listening: null,
        reading: null,
        writing: null,
        overall: null,
      },
    ]

    const csv = buildClassCsvContent(roster)
    expect(csv.startsWith("\uFEFF")).toBe(true)
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`)
    expect(csv).toContain(`"Pham ""Hoang"" Nam"`)
    expect(csv).toContain("'+admin@example.com")
  })

  it("buildClassInviteText dùng origin truyền vào và encode mã lớp", () => {
    const text = buildClassInviteText("IELTS 7.0", "AB+C 12", "https://staging.example.com/")
    expect(text).toContain("https://staging.example.com/register?code=AB%2BC%2012")
    expect(text).not.toContain("ieltslovers.app")
  })

  it("computeBandDistribution bỏ qua overall === null và dùng khoảng nửa mở liên tục", () => {
    const roster: ClassRosterStudent[] = [
      { id: "1", fullName: "A", email: "a@x.com", attemptsCount: 1, overall: 4.5 },
      { id: "2", fullName: "B", email: "b@x.com", attemptsCount: 1, overall: 6.2 },
      { id: "3", fullName: "C", email: "c@x.com", attemptsCount: 1, overall: 7.2 },
      { id: "4", fullName: "D", email: "d@x.com", attemptsCount: 1, overall: 7.5 },
      { id: "5", fullName: "E", email: "e@x.com", attemptsCount: 0, overall: null },
    ]
    const dist = computeBandDistribution(roster)
    expect(dist.map((d) => ({ label: d.label, value: d.value }))).toEqual([
      { label: "< 5.0", value: 1 },
      { label: "5.0–6.4", value: 1 },
      { label: "6.5–7.4", value: 1 },
      { label: "7.5+", value: 1 },
    ])
  })

  it("computeTargetAchievement bỏ qua overall === null và sortRosterByOverall xếp null xuống cuối", () => {
    const roster: ClassRosterStudent[] = [
      { id: "1", fullName: "Untested", email: "u@x.com", targetBand: 6.5, attemptsCount: 0, overall: null },
      { id: "2", fullName: "Zero", email: "z@x.com", targetBand: 6.5, attemptsCount: 1, overall: 0 },
      { id: "3", fullName: "Hit", email: "h@x.com", targetBand: 7.0, attemptsCount: 1, overall: 7.2 },
    ]
    expect(computeTargetAchievement(roster)).toEqual({ achieved: 1, below: 1, total: 2 })
    expect(sortRosterByOverall(roster).map((s) => s.id)).toEqual(["3", "2", "1"])
  })
})

describe("ClassDetailPage (/teacher/classes/[classId])", () => {
  let writeTextMock: ReturnType<typeof vi.fn>
  let createObjectUrlMock: ReturnType<typeof vi.fn>
  let revokeObjectUrlMock: ReturnType<typeof vi.fn>
  let capturedBlobs: Blob[]

  beforeEach(() => {
    vi.clearAllMocks()
    capturedBlobs = []

    vi.mocked(useClassDetailQuery).mockReturnValue({
      data: SAMPLE_CLASS_DETAIL,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassDetailQuery>)

    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: SAMPLE_ANALYTICS,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    vi.mocked(useTeacherAssignmentsQuery).mockReturnValue({
      data: { items: [] },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useTeacherAssignmentsQuery>)

    vi.mocked(useRemoveStudentMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useRemoveStudentMutation>)

    writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    })

    createObjectUrlMock = vi.fn((blob: Blob) => {
      capturedBlobs.push(blob)
      return "blob:mock-url"
    })
    revokeObjectUrlMock = vi.fn()
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: createObjectUrlMock,
      revokeObjectURL: revokeObjectUrlMock,
    })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("hiển thị điểm của học sinh từ ClassAnalytics.students[] trong bảng học sinh", () => {
    render(<ClassDetailPage />)

    expect(screen.getByText("6.2")).toBeTruthy()
    expect(screen.getByText("7.2")).toBeTruthy()
    expect(screen.getByText("8.0")).toBeTruthy()
  })

  it("sao chép link mời dùng window.location.origin và không hardcode ieltslovers.app", () => {
    render(<ClassDetailPage />)

    fireEvent.click(screen.getByRole("button", { name: /Sao chép lời mời/i }))

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    const copiedText = String(writeTextMock.mock.calls[0]?.[0] ?? "")
    expect(copiedText).toContain(`${window.location.origin}/register?code=ABC%20123`)
    expect(copiedText).not.toContain("ieltslovers.app")
  })

  it("xuất CSV đúng RFC 4180, thoát formula injection và có điểm từ analytics", async () => {
    render(<ClassDetailPage />)

    fireEvent.click(screen.getByRole("button", { name: /Xuất bảng điểm CSV/i }))

    expect(createObjectUrlMock).toHaveBeenCalledTimes(1)
    expect(revokeObjectUrlMock).toHaveBeenCalledWith("blob:mock-url")
    expect(capturedBlobs).toHaveLength(1)

    const csvText = await readBlobAsText(capturedBlobs[0])
    expect(csvText).toContain(`"'=CMD(""calc"")"`)
    expect(csvText).toContain(`"Nguyen ""Minh"" Anh"`)
    expect(csvText).toContain("6.2")
    expect(csvText).toContain("7.2")
  })

  it("hiển thị biểu đồ phân bố và đạt mục tiêu loại bỏ học sinh chưa có điểm Overall", () => {
    render(<ClassDetailPage />)

    const analyticsTab = screen.getByRole("tab", { name: /Thống kê lớp/i })
    fireEvent.mouseDown(analyticsTab)
    fireEvent.click(analyticsTab)

    // 3 học sinh có điểm (6.2, 7.2, 7.5); 1 học sinh overall === null bị loại khỏi mẫu
    // Đạt target: st-2 (7.2 >= 7.0) và st-3 (7.5 >= 7.0) -> 2/3
    expect(screen.getByText("2/3")).toBeTruthy()
    expect(screen.getByText("5.0–6.4")).toBeTruthy()
    expect(screen.getByText("6.5–7.4")).toBeTruthy()
    expect(screen.getByText("7.5+")).toBeTruthy()
    expect(screen.getByText("0 HS")).toBeTruthy()
    expect(screen.getAllByText("1 HS")).toHaveLength(3)
  })

  it("hiển thị nút 'Báo cáo tuần' trỏ tới /teacher/classes/class-1/reports", () => {
    render(<ClassDetailPage />)

    const reportLink = screen.getByRole("link", { name: /Báo cáo tuần/i })
    expect(reportLink.getAttribute("href")).toBe("/teacher/classes/class-1/reports")
  })

  it("chế độ grader: tắt useTeacherAssignmentsQuery, ẩn nút ghi/báo cáo tuần/tab tracking & assignments và hiển thị an toàn khi thiếu PII", () => {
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

    render(<ClassDetailPage />)

    expect(useTeacherAssignmentsQuery).toHaveBeenCalledWith({ classId: "class-1" }, false)
    expect(screen.queryByRole("link", { name: /Báo cáo tuần/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Thêm học sinh/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Giao bài cho lớp/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Cài đặt lớp/i })).toBeNull()
    expect(screen.queryByRole("tab", { name: /Bài tập/i })).toBeNull()
    expect(screen.queryByRole("tab", { name: /Bảng điểm/i })).toBeNull()
    expect(screen.getByRole("tab", { name: /Học sinh/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Thống kê lớp/i })).toBeTruthy()
  })
})
