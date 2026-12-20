import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { BillingPlan, PaymentOrder, TeacherGradingRequest } from "@/lib/api/types/billing"
import { useAuthStore } from "@/stores/auth.store"
import { BookTeacherGradingButton } from "./book-teacher-grading-button"

const listMyGradingRequestsApiMock = vi.fn()
const createGradingRequestApiMock = vi.fn()
const cancelGradingRequestApiMock = vi.fn()
const listBillingPlansApiMock = vi.fn()
const createPaymentOrderApiMock = vi.fn()
const getOrderByCodeApiMock = vi.fn()
const getMeApiMock = vi.fn()
const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()

vi.mock("@/lib/api/billing", () => ({
  listMyGradingRequestsApi: (...args: unknown[]) =>
    listMyGradingRequestsApiMock(...args),
  createGradingRequestApi: (...args: unknown[]) =>
    createGradingRequestApiMock(...args),
  cancelGradingRequestApi: (...args: unknown[]) =>
    cancelGradingRequestApiMock(...args),
  listBillingPlansApi: (...args: unknown[]) => listBillingPlansApiMock(...args),
  createPaymentOrderApi: (...args: unknown[]) => createPaymentOrderApiMock(...args),
  getOrderByCodeApi: (...args: unknown[]) => getOrderByCodeApiMock(...args),
  cancelOrderApi: vi.fn(),
}))

vi.mock("@/lib/api/auth", () => ({
  getMeApi: (...args: unknown[]) => getMeApiMock(...args),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const GRADING_PLANS: BillingPlan[] = [
  {
    code: "GRADING_1",
    name: "1 lượt Giáo viên chấm chi tiết",
    type: "grading_pack",
    gradingCredits: 1,
    priceVnd: 79000,
    features: ["1 lượt chấm"],
    isActive: true,
    sortOrder: 5,
  },
  {
    code: "GRADING_5",
    name: "Combo 5 lượt Giáo viên chấm",
    type: "grading_pack",
    gradingCredits: 5,
    priceVnd: 349000,
    features: ["5 lượt chấm"],
    isActive: true,
    sortOrder: 6,
  },
]

function setStudentAuth(gradingCredits: number) {
  useAuthStore.getState().setAuth(
    {
      id: "stu-1",
      email: "student@ielts.local",
      fullName: "Nguyen Van Hoc",
      role: "student",
      status: "active",
      accountTier: "free",
      gradingCredits,
    },
    "token-123"
  )
}

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe("BookTeacherGradingButton", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().logout()
    listMyGradingRequestsApiMock.mockResolvedValue([])
    listBillingPlansApiMock.mockResolvedValue(GRADING_PLANS)
    getMeApiMock.mockResolvedValue({
      id: "stu-1",
      email: "student@ielts.local",
      fullName: "Nguyen Van Hoc",
      role: "student",
      status: "active",
      accountTier: "free",
      gradingCredits: 0,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("hides button when hasHumanReview=true, isScoreHidden=true, or user is not student", () => {
    setStudentAuth(2)
    const { container, rerender } = renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="writing"
        hasHumanReview={true}
        isScoreHidden={false}
      />
    )
    expect(container.innerHTML).toBe("")

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <BookTeacherGradingButton
          attemptId="att-1"
          skill="writing"
          hasHumanReview={false}
          isScoreHidden={true}
        />
      </QueryClientProvider>
    )
    expect(container.innerHTML).toBe("")

    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: "t-1",
          email: "teacher@ielts.local",
          fullName: "Teacher",
          role: "teacher",
          status: "active",
        },
        "token-t"
      )
    })
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <BookTeacherGradingButton
          attemptId="att-1"
          skill="writing"
          hasHumanReview={false}
          isScoreHidden={false}
        />
      </QueryClientProvider>
    )
    expect(container.innerHTML).toBe("")
  })

  it("deducts 1 credit via confirmation dialog when gradingCredits >= 1", async () => {
    setStudentAuth(2)
    const createdReq: TeacherGradingRequest = {
      _id: "gr-1",
      studentId: "stu-1",
      attemptId: "att-1",
      skill: "writing",
      status: "queued",
      creditsUsed: 1,
      createdAt: new Date().toISOString(),
    }
    createGradingRequestApiMock.mockResolvedValue(createdReq)

    renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="writing"
        hasHumanReview={false}
        isScoreHidden={false}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Gửi giáo viên chấm/i }))
    expect(
      await screen.findByText(/Sử dụng 1 lượt chấm/i)
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Xác nhận gửi chấm/i }))

    await waitFor(() => {
      expect(createGradingRequestApiMock).toHaveBeenCalledWith({
        attemptId: "att-1",
        skill: "writing",
      })
    })
  })

  it("opens grading pack checkout with targetAttemptId when gradingCredits < 1", async () => {
    setStudentAuth(0)
    const order: PaymentOrder = {
      orderCode: "ILGRADING1",
      itemType: "plan",
      itemId: "GRADING_1",
      planCode: "GRADING_1",
      targetAttemptId: "att-1",
      amountVnd: 79000,
      status: "pending",
      qrImageUrl: "https://vietqr.app/img?acc=1&bank=MB&amount=79000&des=ILGRADING1",
      bankInfo: {
        bankCode: "MB",
        accountNumber: "1",
        accountName: "A",
        transferContent: "ILGRADING1",
      },
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    }
    createPaymentOrderApiMock.mockResolvedValue(order)
    getOrderByCodeApiMock.mockResolvedValue(order)

    renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="speaking"
        hasHumanReview={false}
        isScoreHidden={false}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Gửi giáo viên chấm/i }))

    expect(
      await screen.findByText(/1 lượt Giáo viên chấm chi tiết/i)
    ).toBeInTheDocument()

    const buyButtons = screen.getAllByRole("button", { name: /Chọn gói này/i })
    fireEvent.click(buyButtons[0])

    await waitFor(() => {
      expect(createPaymentOrderApiMock).toHaveBeenCalledWith({
        itemType: "plan",
        itemId: "GRADING_1",
        targetAttemptId: "att-1",
        targetSkill: "speaking",
      })
    })

    expect(
      await screen.findByRole("img", { name: /Mã QR thanh toán/i })
    ).toBeInTheDocument()
  })

  it("shows active queued status badge and allows cancelling request", async () => {
    setStudentAuth(1)
    listMyGradingRequestsApiMock.mockResolvedValue([
      {
        _id: "gr-queued-1",
        studentId: "stu-1",
        attemptId: "att-1",
        skill: "writing",
        status: "queued",
        creditsUsed: 1,
        createdAt: new Date().toISOString(),
      },
    ])
    cancelGradingRequestApiMock.mockResolvedValue({
      _id: "gr-queued-1",
      status: "cancelled",
    })

    renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="writing"
        hasHumanReview={false}
        isScoreHidden={false}
      />
    )

    expect(await screen.findByText(/Đã gửi giáo viên chấm/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Hủy yêu cầu/i }))

    expect(
      await screen.findByText(/Hoàn lại 1 lượt chấm/i)
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận hủy/i }))

    await waitFor(() => {
      expect(cancelGradingRequestApiMock).toHaveBeenCalledWith("gr-queued-1")
    })
  })

  it("shows QueryError with retry button when loading grading plans fails", async () => {
    setStudentAuth(0)
    listBillingPlansApiMock.mockRejectedValueOnce(new Error("Network failure"))

    renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="writing"
        hasHumanReview={false}
        isScoreHidden={false}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Gửi giáo viên chấm/i }))

    expect(
      await screen.findByText(/Không tải được dữ liệu/i)
    ).toBeInTheDocument()
    const retryBtn = screen.getByRole("button", { name: /Thử lại/i })
    expect(retryBtn).toBeInTheDocument()

    listBillingPlansApiMock.mockResolvedValueOnce(GRADING_PLANS)
    fireEvent.click(retryBtn)

    expect(
      await screen.findByText(/1 lượt Giáo viên chấm chi tiết/i)
    ).toBeInTheDocument()
  })

  it("shows empty state when no grading_pack plans are available", async () => {
    setStudentAuth(0)
    listBillingPlansApiMock.mockResolvedValueOnce([
      {
        code: "PRO_1M",
        name: "PRO 1 tháng",
        type: "subscription",
        durationDays: 30,
        priceVnd: 199000,
        features: ["Mở toàn bộ"],
        isActive: true,
        sortOrder: 1,
      },
    ])

    renderWithQuery(
      <BookTeacherGradingButton
        attemptId="att-1"
        skill="speaking"
        hasHumanReview={false}
        isScoreHidden={false}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Gửi giáo viên chấm/i }))

    expect(
      await screen.findByText(/Chưa có gói lượt chấm khả dụng/i)
    ).toBeInTheDocument()
  })
})
