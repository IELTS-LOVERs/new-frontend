import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type {
  BillingPlan,
  PaymentOrder,
  SubscriptionSummary,
} from "@/lib/api/types/billing"
import { useAuthStore } from "@/stores/auth.store"
import StudentUpgradePage from "./page"

const listBillingPlansApiMock = vi.fn()
const getMySubscriptionApiMock = vi.fn()
const listMyOrdersApiMock = vi.fn()
const createPaymentOrderApiMock = vi.fn()
const getOrderByCodeApiMock = vi.fn()
const getMeApiMock = vi.fn()

vi.mock("@/lib/feature-flags", () => ({
  ENABLE_PREMIUM_TIERS: true,
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@/lib/api/billing", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/billing")>()
  return {
    ...actual,
    listBillingPlansApi: (...args: unknown[]) => listBillingPlansApiMock(...args),
    getMySubscriptionApi: (...args: unknown[]) => getMySubscriptionApiMock(...args),
    listMyOrdersApi: (...args: unknown[]) => listMyOrdersApiMock(...args),
    createPaymentOrderApi: (...args: unknown[]) => createPaymentOrderApiMock(...args),
    getOrderByCodeApi: (...args: unknown[]) => getOrderByCodeApiMock(...args),
  }
})

vi.mock("@/lib/api/auth", () => ({
  getMeApi: (...args: unknown[]) => getMeApiMock(...args),
}))

const PLANS: BillingPlan[] = [
  {
    code: "PRO_1M",
    name: "PRO 1 tháng",
    type: "subscription",
    durationDays: 30,
    priceVnd: 199000,
    originalPriceVnd: 299000,
    features: ["Mở toàn bộ quy trình học 4–5 bước"],
    isActive: true,
    sortOrder: 1,
  },
  {
    code: "PRO_3M",
    name: "PRO 3 tháng",
    type: "subscription",
    durationDays: 90,
    priceVnd: 499000,
    originalPriceVnd: 897000,
    badge: "Phổ biến",
    features: ["Toàn bộ quyền lợi PRO trong 90 ngày"],
    isActive: true,
    sortOrder: 2,
  },
  {
    code: "GRADING_1",
    name: "1 lượt Giáo viên chấm chi tiết",
    type: "grading_pack",
    gradingCredits: 1,
    priceVnd: 79000,
    features: ["1 lượt gửi bài Writing hoặc Speaking"],
    isActive: true,
    sortOrder: 5,
  },
]

const FREE_SUMMARY: SubscriptionSummary = {
  hasProAccess: false,
  accountTier: "free",
  proExpiresAt: null,
  proTrialEndsAt: null,
  gradingCredits: 1,
  activeSubscription: null,
}

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe("StudentUpgradePage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    act(() => {
      useAuthStore.getState().setAuth(
        {
          id: "stu-1",
          email: "student@ielts.local",
          fullName: "Nguyen Minh",
          role: "student",
          status: "active",
          accountTier: "free",
          gradingCredits: 1,
        },
        "token-stu"
      )
    })
    listBillingPlansApiMock.mockResolvedValue(PLANS)
    getMySubscriptionApiMock.mockResolvedValue(FREE_SUMMARY)
    listMyOrdersApiMock.mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
    })
    getMeApiMock.mockResolvedValue({
      id: "stu-1",
      email: "student@ielts.local",
      fullName: "Nguyen Minh",
      role: "student",
      status: "active",
      accountTier: "free",
      gradingCredits: 1,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("renders FREE vs PRO comparison, subscription plans, grading packs, and current credits summary", async () => {
    renderWithQuery(<StudentUpgradePage />)

    expect(await screen.findByText("PRO 1 tháng")).toBeInTheDocument()
    expect(screen.getByText("PRO 3 tháng")).toBeInTheDocument()
    expect(screen.getByText("1 lượt Giáo viên chấm chi tiết")).toBeInTheDocument()
    expect(screen.getByText("So sánh quyền lợi FREE & PRO")).toBeInTheDocument()
    expect(screen.getByText("1 lượt")).toBeInTheDocument()
  })

  it("creates payment order and opens VietQR checkout dialog when selecting a plan", async () => {
    const createdOrder: PaymentOrder = {
      orderCode: "ILPRO3M01",
      itemType: "plan",
      itemId: "PRO_3M",
      planCode: "PRO_3M",
      amountVnd: 499000,
      status: "pending",
      qrImageUrl:
        "https://vietqr.app/img?acc=012345&bank=MB&amount=499000&des=ILPRO3M01",
      bankInfo: {
        bankCode: "MB",
        accountNumber: "012345",
        accountName: "IELTS LOVERS",
        transferContent: "ILPRO3M01",
      },
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    }
    createPaymentOrderApiMock.mockResolvedValue(createdOrder)
    getOrderByCodeApiMock.mockResolvedValue(createdOrder)

    renderWithQuery(<StudentUpgradePage />)

    await screen.findByText("PRO 3 tháng")
    const buyButtons = screen.getAllByRole("button", { name: /Thanh toán VietQR/i })
    fireEvent.click(buyButtons[1])

    await waitFor(() => {
      expect(createPaymentOrderApiMock).toHaveBeenCalledWith({
        itemType: "plan",
        itemId: "PRO_3M",
      })
    })

    expect(
      await screen.findByRole("img", { name: /Mã QR thanh toán/i })
    ).toBeInTheDocument()
    expect(screen.getByText("ILPRO3M01")).toBeInTheDocument()
  })

  it("shows QueryError retry when loading plans fails", async () => {
    listBillingPlansApiMock.mockRejectedValue(new Error("Network error"))

    renderWithQuery(<StudentUpgradePage />)

    expect(await screen.findByText("Không tải được dữ liệu")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeInTheDocument()
  })

  it("resolves matching plan from plansQuery.data when creating a new order from an expired order in MyOrdersSection", async () => {
    const expiredOrder: PaymentOrder = {
      orderCode: "ILOLD001",
      itemType: "plan",
      itemId: "PRO_3M",
      planCode: "PRO_3M",
      amountVnd: 499000,
      status: "expired",
      qrImageUrl: "https://vietqr.app/img?des=ILOLD001",
      bankInfo: {
        bankCode: "MB",
        accountNumber: "012345",
        accountName: "IELTS LOVERS",
        transferContent: "ILOLD001",
      },
      expiresAt: new Date(Date.now() - 120_000).toISOString(),
      createdAt: new Date(Date.now() - 1_200_000).toISOString(),
    }
    const freshOrder: PaymentOrder = {
      ...expiredOrder,
      orderCode: "ILNEW002",
      status: "pending",
      bankInfo: { ...expiredOrder.bankInfo, transferContent: "ILNEW002" },
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    }
    listMyOrdersApiMock.mockResolvedValue({
      items: [expiredOrder],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    getOrderByCodeApiMock.mockResolvedValue(expiredOrder)
    createPaymentOrderApiMock.mockResolvedValue(freshOrder)

    renderWithQuery(<StudentUpgradePage />)

    await screen.findByText("ILOLD001")
    fireEvent.click(screen.getByRole("button", { name: /Chi tiết/i }))

    const createNewBtn = await screen.findByRole("button", { name: /Tạo đơn mới/i })
    fireEvent.click(createNewBtn)

    await waitFor(() => {
      expect(createPaymentOrderApiMock).toHaveBeenCalledWith({
        itemType: "plan",
        itemId: "PRO_3M",
      })
    })
  })

  it("omits Tạo đơn mới button for expired order when planCode cannot be resolved", async () => {
    const orphanExpiredOrder: PaymentOrder = {
      orderCode: "ILCOURSE01",
      itemType: "course",
      itemId: "course-99",
      planCode: null,
      amountVnd: 990000,
      status: "expired",
      qrImageUrl: "https://vietqr.app/img?des=ILCOURSE01",
      bankInfo: {
        bankCode: "MB",
        accountNumber: "012345",
        accountName: "IELTS LOVERS",
        transferContent: "ILCOURSE01",
      },
      expiresAt: new Date(Date.now() - 120_000).toISOString(),
      createdAt: new Date(Date.now() - 1_200_000).toISOString(),
    }
    listMyOrdersApiMock.mockResolvedValue({
      items: [orphanExpiredOrder],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    getOrderByCodeApiMock.mockResolvedValue(orphanExpiredOrder)

    renderWithQuery(<StudentUpgradePage />)

    await screen.findByText("ILCOURSE01")
    fireEvent.click(screen.getByRole("button", { name: /Chi tiết/i }))

    expect(
      await screen.findByText(/Đơn thanh toán đã hết hạn/i)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Tạo đơn mới/i })
    ).not.toBeInTheDocument()
  })
})
