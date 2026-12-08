import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type {
  AdminBillingSummary,
  BillingPlan,
  PaymentOrder,
} from "@/lib/api/types/billing"
import { useAuthStore } from "@/stores/auth.store"
import AdminBillingPage from "./page"

const getAdminBillingSummaryApiMock = vi.fn()
const listAdminBillingPlansApiMock = vi.fn()
const listAdminOrdersApiMock = vi.fn()
const confirmAdminOrderApiMock = vi.fn()
const updateAdminBillingPlanApiMock = vi.fn()
const createAdminBillingPlanApiMock = vi.fn()
const grantProToUserOrClassApiMock = vi.fn()
const getUsersApiMock = vi.fn()
const getClassesApiMock = vi.fn()
const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()

vi.mock("@/lib/api/billing", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/billing")>()
  return {
    ...actual,
    getAdminBillingSummaryApi: (...args: unknown[]) =>
      getAdminBillingSummaryApiMock(...args),
    listAdminBillingPlansApi: (...args: unknown[]) =>
      listAdminBillingPlansApiMock(...args),
    listAdminOrdersApi: (...args: unknown[]) => listAdminOrdersApiMock(...args),
    confirmAdminOrderApi: (...args: unknown[]) => confirmAdminOrderApiMock(...args),
    updateAdminBillingPlanApi: (...args: unknown[]) =>
      updateAdminBillingPlanApiMock(...args),
    createAdminBillingPlanApi: (...args: unknown[]) =>
      createAdminBillingPlanApiMock(...args),
    grantProToUserOrClassApi: (...args: unknown[]) =>
      grantProToUserOrClassApiMock(...args),
  }
})

vi.mock("@/lib/api/users", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/users")>()
  return {
    ...actual,
    getUsersApi: (...args: unknown[]) => getUsersApiMock(...args),
  }
})

vi.mock("@/lib/api/classes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/classes")>()
  return {
    ...actual,
    getClassesApi: (...args: unknown[]) => getClassesApiMock(...args),
  }
})

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const SUMMARY: AdminBillingSummary = {
  totalRevenueVnd: 5490000,
  monthRevenueVnd: 1990000,
  paidOrdersCount: 12,
  pendingOrdersCount: 2,
  amountMismatchCount: 1,
  activeProUsersCount: 18,
}

const ADMIN_PLANS: BillingPlan[] = [
  {
    _id: "plan-1",
    code: "PRO_1M",
    name: "PRO 1 tháng",
    type: "subscription",
    durationDays: 30,
    priceVnd: 199000,
    originalPriceVnd: 299000,
    features: ["Full PRO"],
    isActive: true,
    sortOrder: 1,
  },
]

const ADMIN_ORDERS: PaymentOrder[] = [
  {
    _id: "ord-1",
    orderCode: "IL99887766",
    userId: { _id: "stu-1", fullName: "Tran Van A", email: "a@ielts.local" },
    itemType: "plan",
    itemId: "PRO_1M",
    planCode: "PRO_1M",
    amountVnd: 199000,
    status: "amount_mismatch",
    qrImageUrl: "https://vietqr.app/img?acc=1",
    bankInfo: {
      bankCode: "MB",
      accountNumber: "1",
      accountName: "A",
      transferContent: "IL99887766",
    },
    expiresAt: new Date(Date.now() + 600_000).toISOString(),
    createdAt: "2026-12-08T09:00:00.000Z",
  },
]

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe("AdminBillingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: "adm-1",
          email: "admin@ielts.local",
          fullName: "Admin",
          role: "admin",
          status: "active",
        },
        "token-adm"
      )
    })
    getAdminBillingSummaryApiMock.mockResolvedValue(SUMMARY)
    listAdminBillingPlansApiMock.mockResolvedValue(ADMIN_PLANS)
    listAdminOrdersApiMock.mockResolvedValue({
      items: ADMIN_ORDERS,
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
    getUsersApiMock.mockResolvedValue({
      items: [
        {
          id: "stu-1",
          fullName: "Tran Van A",
          email: "a@ielts.local",
          role: "student",
          status: "active",
        },
      ],
    })
    getClassesApiMock.mockResolvedValue([
      { id: "cls-1", name: "IELTS 6.5 K12", code: "K12", studentsCount: 15 },
    ])
  })

  afterEach(() => {
    cleanup()
  })

  it("renders summary KPI cards and orders table, and confirms amount_mismatch order manually", async () => {
    confirmAdminOrderApiMock.mockResolvedValue({
      ...ADMIN_ORDERS[0],
      status: "paid",
      paidSource: "admin",
    })

    renderWithQuery(<AdminBillingPage />)

    expect(await screen.findByText(/5\.490\.000/)).toBeInTheDocument()
    expect(screen.getByText("IL99887766")).toBeInTheDocument()
    expect(screen.getByText("Lệch số tiền")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Xác nhận thủ công/i }))
    expect(
      await screen.findByText(/Xác nhận thanh toán thủ công/i)
    ).toBeInTheDocument()

    const noteInput = screen.getByLabelText(/Ghi chú đối soát/i)
    fireEvent.change(noteInput, { target: { value: "Đã nhận đủ tiền mặt" } })
    fireEvent.click(screen.getByRole("button", { name: /^Xác nhận đã thu tiền$/i }))

    await waitFor(() => {
      expect(confirmAdminOrderApiMock).toHaveBeenCalledWith(
        "IL99887766",
        "Đã nhận đủ tiền mặt"
      )
    })
  })

  it("switches to Gói dịch vụ tab and toggles plan active status", async () => {
    updateAdminBillingPlanApiMock.mockResolvedValue({
      ...ADMIN_PLANS[0],
      isActive: false,
    })

    renderWithQuery(<AdminBillingPage />)

    const plansTab = await screen.findByRole("tab", { name: /Gói dịch vụ/i })
    fireEvent.mouseDown(plansTab)
    fireEvent.click(plansTab)

    expect(await screen.findByText("PRO 1 tháng")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Tạm ngưng bán/i }))

    await waitFor(() => {
      expect(updateAdminBillingPlanApiMock).toHaveBeenCalledWith("plan-1", {
        isActive: false,
      })
    })
  })

  it("opens Cấp PRO / Dùng thử dialog and submits bulk class grant", async () => {
    grantProToUserOrClassApiMock.mockResolvedValue({
      grantedCount: 15,
      userIds: [],
      mode: "trial",
    })

    renderWithQuery(<AdminBillingPage />)

    fireEvent.click(
      await screen.findByRole("button", { name: /Cấp PRO \/ Dùng thử/i })
    )
    expect(
      await screen.findByText(/Cấp gói PRO hoặc Dùng thử/i)
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Theo lớp học/i }))
    expect((await screen.findAllByText(/IELTS 6\.5 K12/)).length).toBeGreaterThanOrEqual(1)
    fireEvent.click(screen.getByRole("button", { name: /^Xác nhận cấp gói$/i }))

    await waitFor(() => {
      expect(grantProToUserOrClassApiMock).toHaveBeenCalledWith(
        "bulk",
        expect.objectContaining({
          mode: "trial",
          classId: "cls-1",
        })
      )
    })
  })
})
