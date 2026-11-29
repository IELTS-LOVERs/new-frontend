import * as React from "react"
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import AdminMonitoringPage from "./page"

const mockUseAntiCheatTriageQuery = vi.fn()
const mockUseAttemptEventsQuery = vi.fn()
const mockRevokeMutate = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockSetQueryState = vi.fn()

let mockQueryStateDefaults: Record<string, string | number> = {}

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  useQueryState: (
    key: string,
    parser: { defaultValue: string | number }
  ) => {
    const initial =
      key in mockQueryStateDefaults ? mockQueryStateDefaults[key] : parser.defaultValue
    const [val, setVal] = React.useState(initial)
    return [
      val,
      (next: string | number | null) => {
        mockSetQueryState(key, next)
        setVal(next === null ? parser.defaultValue : next)
      },
    ]
  },
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string
    onValueChange?: (val: string) => void
    children: React.ReactNode
  }) => (
    <div data-value={value} data-testid="mock-select">
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ onValueChange?: (v: string) => void }>, {
              onValueChange,
            })
          : child
      )}
    </div>
  ),
  SelectTrigger: ({
    children,
    ...props
  }: React.ComponentProps<"div"> & { size?: string; onValueChange?: (v: string) => void }) => {
    const { onValueChange: _unused, ...rest } = props
    void _unused
    return <div {...rest}>{children}</div>
  },
  SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
  SelectContent: ({
    children,
    onValueChange,
  }: {
    children: React.ReactNode
    onValueChange?: (v: string) => void
  }) => (
    <div>
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ onValueChange?: (v: string) => void }>, {
              onValueChange,
            })
          : child
      )}
    </div>
  ),
  SelectGroup: ({
    children,
    onValueChange,
  }: {
    children: React.ReactNode
    onValueChange?: (v: string) => void
  }) => (
    <div>
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ onValueChange?: (v: string) => void }>, {
              onValueChange,
            })
          : child
      )}
    </div>
  ),
  SelectItem: ({
    value,
    children,
    onValueChange,
  }: {
    value: string
    children: React.ReactNode
    onValueChange?: (v: string) => void
  }) => (
    <button type="button" onClick={() => onValueChange?.(value)}>
      {children}
    </button>
  ),
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  SheetContent: ({
    children,
    side: _side,
    ...props
  }: React.ComponentProps<"div"> & { side?: string }) => {
    void _side
    return <div {...props}>{children}</div>
  },
  SheetHeader: ({ children, ...props }: React.ComponentProps<"div">) => (
    <div {...props}>{children}</div>
  ),
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  SheetFooter: ({ children, ...props }: React.ComponentProps<"div">) => (
    <div {...props}>{children}</div>
  ),
}))

vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="alertdialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogCancel: ({
    children,
    onClick,
    disabled,
  }: React.ComponentProps<"button">) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  AlertDialogAction: ({
    children,
    onClick,
    disabled,
    ...props
  }: React.ComponentProps<"button"> & { variant?: string }) => (
    <button type="button" disabled={disabled} onClick={onClick} {...props}>
      {children}
    </button>
  ),
}))

const mockTriageMutate = vi.fn()
const mockWarningMutate = vi.fn()
vi.mock("@/hooks/use-admin", () => ({
  useAntiCheatTriageQuery: (...args: unknown[]) => mockUseAntiCheatTriageQuery(...args),
  useRevokeUserSessionsMutation: () => ({ isPending: false, mutate: mockRevokeMutate }),
  useTriageAttemptMutation: () => ({ isPending: false, mutate: mockTriageMutate }),
  useIssueStudentWarningMutation: () => ({ isPending: false, mutate: mockWarningMutate }),
  useAttemptEventsQuery: (...args: unknown[]) => mockUseAttemptEventsQuery(...args),
}))

const mockRefetch = vi.fn()
const example = {
  attemptId: "att-1", studentId: "student-1", studentName: "Lan Anh", studentEmail: "lan@example.test",
  examTitle: "Đề đọc tháng 11", examKind: "mock", attemptStatus: "submitted", assignmentId: "as-1",
  skills: ["reading"], riskScore: 74, riskTier: "high", riskReasons: ["Dán nội dung (2 lần)"],
  totalEvents: 2, eventsByType: { PASTE: 1, TAB_SWITCH: 1 }, clusterCount: 1,
  submittedAt: "2026-11-28T08:05:00Z", durationSeconds: 128, expectedDurationSeconds: 600,
  overallBand: 7.5, studentBaselineBand: 5.5, antiCheatReview: { status: "pending" },
}

beforeEach(() => {
  vi.clearAllMocks()
  mockQueryStateDefaults = {}
  mockUseAntiCheatTriageQuery.mockReturnValue({
    refetch: mockRefetch,
    data: { items: [example], meta: { page: 1, totalPages: 3, total: 42, summaryCounts: { high: 21, medium: 21, low: 4, resolved: 8 } } },
  })
  mockUseAttemptEventsQuery.mockReturnValue({
    data: { events: [
      { id: "event-2", type: "PASTE", timestamp: "2026-11-28T08:00:04Z" },
      { id: "event-1", type: "TAB_SWITCH", timestamp: "2026-11-28T08:00:00Z" },
      { id: "event-3", type: "INTERRUPTION", timestamp: "2026-11-28T08:01:00Z" },
    ] },
  })
})

afterEach(cleanup)

describe("AdminMonitoringPage", () => {
  it("uses the actionable lane and sends pagination, risk, event and review filters to the server", () => {
    render(<AdminMonitoringPage />)
    expect(mockUseAntiCheatTriageQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, limit: 20, riskTier: "actionable", reviewStatus: "pending" }))
    expect(screen.getByText("Cao · 74/100")).toBeTruthy()
    expect(screen.getByText(/42 phiên · Trang 1\/3/)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }))
    expect(mockUseAntiCheatTriageQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Làn rà soát" })).getByRole("button", {
        name: /^Nhiễu thấp/,
      })
    )
    expect(mockUseAntiCheatTriageQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, riskTier: "low" }))
    fireEvent.click(screen.getByRole("button", { name: "Chuyển tab" }))
    expect(mockUseAntiCheatTriageQuery).toHaveBeenLastCalledWith(expect.objectContaining({ eventType: "TAB_SWITCH" }))
    fireEvent.click(screen.getByRole("button", { name: /^Đã xử lý/ }))
    expect(mockUseAntiCheatTriageQuery).toHaveBeenLastCalledWith(expect.objectContaining({ riskTier: "all", reviewStatus: "resolved" }))
  })

  it("groups the timeline and persists the review note with an explicit decision", () => {
    render(<AdminMonitoringPage />)
    fireEvent.click(screen.getByRole("button", { name: "Xem nhật ký phiên thi Lan Anh" }))
    const sheet = screen.getByTestId("monitoring-event-sheet")
    expect(within(sheet).getByText(/2 sự kiện trong 5 giây/)).toBeTruthy()
    expect(within(sheet).getByText(/0 điểm rủi ro/)).toBeTruthy()
    expect(within(sheet).getByText("Số lần ghi nhận theo sự kiện")).toBeTruthy()
    fireEvent.change(within(sheet).getByLabelText("Ghi chú rà soát"), { target: { value: "Đã xác minh nhật ký." } })
    fireEvent.click(within(sheet).getByRole("button", { name: "Nhiễu hợp lệ" }))
    expect(mockTriageMutate).toHaveBeenCalledWith({ attemptId: "att-1", status: "dismissed_false_positive", note: "Đã xác minh nhật ký." }, expect.any(Object))
    act(() => mockTriageMutate.mock.calls[0][1].onSuccess({ antiCheatReview: { status: "dismissed_false_positive" } }))
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã lưu kết luận: Nhiễu hợp lệ")
    expect(within(sheet).queryByRole("link")).toBeNull()
  })

  it("warns using the actual student and assignment, and revokes a live session by its student ID", () => {
    mockUseAntiCheatTriageQuery.mockReturnValue({ data: { items: [{ ...example, attemptStatus: "in_progress", submittedAt: null }] } })
    render(<AdminMonitoringPage />)
    fireEvent.click(screen.getByRole("button", { name: "Xem nhật ký phiên thi Lan Anh" }))
    const sheet = screen.getByTestId("monitoring-event-sheet")
    fireEvent.click(within(sheet).getByRole("button", { name: "Gửi cảnh báo" }))
    expect(mockWarningMutate).toHaveBeenCalledWith({
      studentId: "student-1", payload: { reason: expect.stringContaining("Dán nội dung"), assignmentId: "as-1" },
    }, expect.any(Object))
    fireEvent.click(within(sheet).getByRole("button", { name: "Thu hồi phiên" }))
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Xác nhận thu hồi phiên" }))
    expect(mockRevokeMutate).toHaveBeenCalledWith("student-1", expect.any(Object))
  })

  it("retries when the triage request fails", () => {
    mockUseAntiCheatTriageQuery.mockReturnValue({ isError: true, error: new ApiError(500, "SERVER_ERROR", "Không tải được hàng đợi"), refetch: mockRefetch })
    render(<AdminMonitoringPage />)
    expect(screen.getByText("Không tải được hàng đợi")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(mockRefetch).toHaveBeenCalledOnce()
  })
})

