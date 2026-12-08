import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PaymentOrder } from "@/lib/api/types/billing"
import { VietQrCheckoutDialog } from "./vietqr-checkout-dialog"

const getOrderByCodeApiMock = vi.fn()
const cancelOrderApiMock = vi.fn()
const getMeApiMock = vi.fn()
const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()

vi.mock("@/lib/api/billing", () => ({
  getOrderByCodeApi: (...args: unknown[]) => getOrderByCodeApiMock(...args),
  cancelOrderApi: (...args: unknown[]) => cancelOrderApiMock(...args),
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

function makeOrder(overrides: Partial<PaymentOrder> = {}): PaymentOrder {
  return {
    orderCode: "ILAB12CD34",
    itemType: "plan",
    itemId: "PRO_3M",
    planCode: "PRO_3M",
    amountVnd: 499000,
    status: "pending",
    qrImageUrl:
      "https://vietqr.app/img?acc=0123456789&bank=MB&amount=499000&des=ILAB12CD34&template=compact",
    bankInfo: {
      bankCode: "MB",
      accountNumber: "0123456789",
      accountName: "NGUYEN VAN A",
      transferContent: "ILAB12CD34",
    },
    expiresAt: new Date(Date.now() + 14 * 60 * 1000).toISOString(),
    ...overrides,
  }
}

function renderWithQuery(ui: React.ReactElement, qc?: QueryClient) {
  const client =
    qc ??
    new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
  return {
    client,
    ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>),
  }
}

describe("VietQrCheckoutDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMeApiMock.mockResolvedValue({
      id: "u1",
      email: "stu@ielts.local",
      fullName: "Hoc Vien",
      role: "student",
      status: "active",
      accountTier: "premium",
    })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    })
  })

  it("renders VietQR image, bank details, VND amount, transferContent, and copies fields on click", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    })

    const pendingOrder = makeOrder()
    getOrderByCodeApiMock.mockResolvedValue(pendingOrder)

    renderWithQuery(
      <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={pendingOrder} />
    )

    const qrImg = screen.getByRole("img", { name: /Mã QR thanh toán/i })
    expect(qrImg).toHaveAttribute("src", pendingOrder.qrImageUrl)
    expect(screen.getByText("MB")).toBeInTheDocument()
    expect(screen.getByText("0123456789")).toBeInTheDocument()
    expect(screen.getByText("NGUYEN VAN A")).toBeInTheDocument()
    expect(screen.getByText(/499\.000/)).toBeInTheDocument()
    expect(screen.getByText("ILAB12CD34")).toBeInTheDocument()

    const copyContentBtn = screen.getByRole("button", {
      name: /Sao chép nội dung chuyển khoản/i,
    })
    fireEvent.click(copyContentBtn)

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith("ILAB12CD34")
    })
  })

  it("transitions to paid confirmation, invalidates auth/billing queries, and fires onPaid", async () => {
    const pendingOrder = makeOrder()
    const paidOrder = makeOrder({
      status: "paid",
      paidSource: "webhook",
      paidAt: new Date().toISOString(),
    })
    getOrderByCodeApiMock.mockResolvedValue(paidOrder)

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")
    const onPaid = vi.fn()

    renderWithQuery(
      <VietQrCheckoutDialog
        open
        onOpenChange={vi.fn()}
        order={pendingOrder}
        onPaid={onPaid}
      />,
      qc
    )

    expect(await screen.findByText(/Thanh toán thành công/i)).toBeInTheDocument()
    expect(onPaid).toHaveBeenCalledWith(expect.objectContaining({ status: "paid" }))
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["auth", "me"] })
    )
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["billing", "subscription", "me"] })
    )
  })

  it("shows clear Vietnamese warning when order status becomes amount_mismatch", async () => {
    const pendingOrder = makeOrder()
    const mismatchOrder = makeOrder({ status: "amount_mismatch" })
    getOrderByCodeApiMock.mockResolvedValue(mismatchOrder)

    renderWithQuery(
      <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={pendingOrder} />
    )

    expect(
      await screen.findByText(/Số tiền chuyển khoản chưa khớp/i)
    ).toBeInTheDocument()
    expect(screen.getAllByText(/ILAB12CD34/).length).toBeGreaterThanOrEqual(1)
  })

  it("shows expired notice and allows creating a new order when status is expired", async () => {
    const expiredOrder = makeOrder({
      status: "expired",
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    })
    getOrderByCodeApiMock.mockResolvedValue(expiredOrder)
    const onCreateNewOrder = vi.fn()

    renderWithQuery(
      <VietQrCheckoutDialog
        open
        onOpenChange={vi.fn()}
        order={expiredOrder}
        onCreateNewOrder={onCreateNewOrder}
      />
    )

    expect(
      await screen.findByText(/Đơn thanh toán đã hết hạn/i)
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Tạo đơn mới/i }))
    expect(onCreateNewOrder).toHaveBeenCalled()
  })

  it("polls every 3s while pending, pauses when document is hidden, and stops on paid/expired", async () => {
    vi.useFakeTimers()
    const pendingOrder = makeOrder()
    const paidOrder = makeOrder({
      status: "paid",
      paidSource: "webhook",
      paidAt: new Date().toISOString(),
    })

    let visibility: DocumentVisibilityState = "visible"
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibility,
    })

    getOrderByCodeApiMock.mockResolvedValue(pendingOrder)

    renderWithQuery(
      <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={pendingOrder} />
    )

    // Initial mount fetch
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50)
    })
    expect(getOrderByCodeApiMock).toHaveBeenCalledTimes(1)

    // Advance 3s while visible -> triggers poll
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(getOrderByCodeApiMock).toHaveBeenCalledTimes(2)

    // Hide tab -> polling pauses
    visibility = "hidden"
    await act(async () => {
      window.dispatchEvent(new Event("visibilitychange"))
      await vi.advanceTimersByTimeAsync(6000)
    })
    expect(getOrderByCodeApiMock).toHaveBeenCalledTimes(2)

    // Restore visible and transition order to paid -> resumes via visibility/focus & stops subsequent polling
    visibility = "visible"
    getOrderByCodeApiMock.mockResolvedValue(paidOrder)
    await act(async () => {
      window.dispatchEvent(new Event("visibilitychange"))
      window.dispatchEvent(new Event("focus"))
      await vi.advanceTimersByTimeAsync(3000)
    })
    const countAtPaid = getOrderByCodeApiMock.mock.calls.length
    expect(countAtPaid).toBeGreaterThanOrEqual(3)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000)
    })
    expect(getOrderByCodeApiMock).toHaveBeenCalledTimes(countAtPaid)
  })

  it("stops polling when order status is expired", async () => {
    vi.useFakeTimers()
    const expiredOrder = makeOrder({
      status: "expired",
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    })
    getOrderByCodeApiMock.mockResolvedValue(expiredOrder)

    renderWithQuery(
      <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={expiredOrder} />
    )

    await act(async () => {
      await Promise.resolve()
    })
    const initialCalls = getOrderByCodeApiMock.mock.calls.length

    await act(async () => {
      vi.advanceTimersByTime(9000)
      await Promise.resolve()
    })
    expect(getOrderByCodeApiMock).toHaveBeenCalledTimes(initialCalls)
  })

  it("cancels pending order, invalidates order queries, notifies callbacks and closes dialog", async () => {
    const pendingOrder = makeOrder()
    const cancelledOrder = makeOrder({ status: "cancelled" })
    getOrderByCodeApiMock.mockResolvedValue(pendingOrder)
    cancelOrderApiMock.mockResolvedValue(cancelledOrder)

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")
    const onOpenChange = vi.fn()
    const onOrderUpdated = vi.fn()

    renderWithQuery(
      <VietQrCheckoutDialog
        open
        onOpenChange={onOpenChange}
        order={pendingOrder}
        onOrderUpdated={onOrderUpdated}
      />,
      qc
    )

    fireEvent.click(screen.getByRole("button", { name: /Hủy đơn hàng/i }))

    await waitFor(() => {
      expect(cancelOrderApiMock).toHaveBeenCalledWith("ILAB12CD34")
    })
    expect(onOrderUpdated).toHaveBeenCalledWith(cancelledOrder)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(toastSuccessMock).toHaveBeenCalledWith("Đã hủy đơn thanh toán.")
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["billing", "orders", "me"] })
    )
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["billing", "admin", "orders"] })
    )
  })

  it("invalidates attempt grading and courses queries on paid for grading pack and course orders", async () => {
    const gradingOrder = makeOrder({
      orderCode: "ILGRD01",
      itemType: "plan",
      itemId: "GRADING_1",
      planCode: "GRADING_1",
      targetAttemptId: "att-99",
    })
    const paidGrading = { ...gradingOrder, status: "paid" as const }
    getOrderByCodeApiMock.mockResolvedValue(paidGrading)

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")

    const { rerender } = renderWithQuery(
      <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={gradingOrder} />,
      qc
    )

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ["attempts", "result", "att-99"] })
      )
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ["billing", "gradingRequests", "att-99"] })
      )
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ["ai", "quota", "me"] })
      )
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ["billing", "orders", "me"] })
      )
    })

    const courseOrder = makeOrder({
      orderCode: "ILCRS01",
      itemType: "course",
      itemId: "course-1",
      planCode: null,
      targetAttemptId: null,
    })
    getOrderByCodeApiMock.mockResolvedValue({ ...courseOrder, status: "paid" })

    rerender(
      <QueryClientProvider client={qc}>
        <VietQrCheckoutDialog open onOpenChange={vi.fn()} order={courseOrder} />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ["courses"] })
      )
    })
  })
})
