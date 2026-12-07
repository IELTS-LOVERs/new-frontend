import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { AiHealth, AiSettings, AiUsageReport } from "@/lib/api/types/ai"

const mockGetAdminAiSettingsApi = vi.fn()
const mockUpdateAdminAiSettingsApi = vi.fn()
const mockGetAdminAiUsageApi = vi.fn()
const mockGetAdminAiHealthApi = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

vi.mock("@/lib/api/ai", () => ({
  getAdminAiSettingsApi: (...args: unknown[]) => mockGetAdminAiSettingsApi(...args),
  updateAdminAiSettingsApi: (...args: unknown[]) => mockUpdateAdminAiSettingsApi(...args),
  getAdminAiUsageApi: (...args: unknown[]) => mockGetAdminAiUsageApi(...args),
  getAdminAiHealthApi: (...args: unknown[]) => mockGetAdminAiHealthApi(...args),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

import AdminAiPage from "./page"

function makeSettings(): AiSettings {
  return {
    _id: "global",
    models: {
      text: "deepseek/deepseek-chat",
      vision: "google/gemini-3.5-flash",
      audio: "google/gemini-3.5-flash-lite",
      audioFallback: "google/gemini-2.5-flash-lite",
      stt: "google/gemini-3.5-flash-lite",
      sttFallback: "google/gemini-2.5-flash-lite",
    },
    quotas: {
      FREE: {
        writing_feedback: { daily: 2, monthly: 20 },
        speaking_feedback: { daily: 2, monthly: 20 },
        dictionary_ai: { daily: 0, monthly: 0 },
        exam_import: { daily: 0, monthly: 0 },
      },
      PRO: {
        writing_feedback: { daily: 10, monthly: 150 },
        speaking_feedback: { daily: 10, monthly: 150 },
        dictionary_ai: { daily: 100, monthly: 1500 },
        exam_import: { daily: 0, monthly: 0 },
      },
      staff: { unlimited: true },
    },
    guidelines: {
      writing_feedback: {
        text: "Ưu tiên chấm rõ lỗi ngữ pháp học thuật.",
        version: 2,
        updatedAt: "2026-12-06T08:00:00.000Z",
      },
      speaking_feedback: {
        text: "Nhấn mạnh phát âm âm cuối.",
        version: 1,
        updatedAt: "2026-12-05T08:00:00.000Z",
      },
    },
    featureToggles: {
      writing_feedback: true,
      speaking_feedback: true,
      dictionary_ai: true,
      exam_import: true,
    },
    freeTierPolicy: {
      writingAccess: "limited_free",
      speakingAccess: "limited_free",
    },
    monthlyBudgetUsd: 50,
    updatedAt: "2026-12-06T08:00:00.000Z",
  }
}

function makeHealth(overrides: Partial<AiHealth> = {}): AiHealth {
  return {
    configured: true,
    enabled: true,
    lastOkAt: "2026-12-06T09:00:00.000Z",
    lastErrorAt: null,
    worker: { enabled: true, queued: 1, running: 2 },
    ...overrides,
  }
}

function makeUsage(overrides: Partial<AiUsageReport> = {}): AiUsageReport {
  return {
    rows: [
      {
        key: "2026-12-06",
        requests: 40,
        inputTokens: 12000,
        outputTokens: 6000,
        costUsd: 1.25,
        errorCount: 2,
      },
    ],
    totalCostUsd: 1.25,
    ...overrides,
  }
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  }
  vi.clearAllMocks()
  mockGetAdminAiSettingsApi.mockResolvedValue(makeSettings())
  mockGetAdminAiHealthApi.mockResolvedValue(makeHealth())
  mockGetAdminAiUsageApi.mockResolvedValue(makeUsage())
  mockUpdateAdminAiSettingsApi.mockImplementation(async (payload) => ({
    ...makeSettings(),
    ...payload,
  }))
})

afterEach(() => {
  cleanup()
})

describe("AdminAiPage", () => {
  it("renders all 3 tabs and health status banner", async () => {
    renderWithQuery(<AdminAiPage />)

    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Cấu hình & Hạn mức" })).toBeTruthy()
    })
    expect(screen.getByRole("tab", { name: "Tiêu chí chấm riêng" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Chi phí & Sử dụng" })).toBeTruthy()
    expect(screen.getByText(/Đã cấu hình API Key/i)).toBeTruthy()
    expect(screen.getByText(/1 đang chờ · 2 đang chạy/i)).toBeTruthy()
  })

  it("shows disabled/unconfigured partial warning banner when AI is disabled or missing key", async () => {
    mockGetAdminAiHealthApi.mockResolvedValue(
      makeHealth({ configured: false, enabled: false })
    )

    renderWithQuery(<AdminAiPage />)

    await waitFor(() => {
      expect(screen.getByText(/Tính năng AI đang tạm tắt/i)).toBeTruthy()
    })
    expect(screen.getByText(/OPENROUTER_API_KEY/i)).toBeTruthy()
  })

  it("saves updated quota & budget with exact PUT /api/admin/ai/settings payload", async () => {
    renderWithQuery(<AdminAiPage />)

    const writingFreeDailyInput = await screen.findByLabelText(
      "Hạn mức ngày Gói Cơ bản - Chấm Writing AI"
    )
    fireEvent.change(writingFreeDailyInput, { target: { value: "5" } })

    const saveBtn = screen.getByRole("button", { name: /Lưu thay đổi/i })
    fireEvent.click(saveBtn)

    await waitFor(() => {
      expect(mockUpdateAdminAiSettingsApi).toHaveBeenCalledTimes(1)
    })

    const sentPayload = mockUpdateAdminAiSettingsApi.mock.calls[0][0]
    expect(sentPayload.quotas.FREE.writing_feedback).toEqual({ daily: 5, monthly: 20 })
    expect(sentPayload.freeTierPolicy).toEqual({
      writingAccess: "limited_free",
      speakingAccess: "limited_free",
    })
    expect(sentPayload.monthlyBudgetUsd).toBe(50)
    expect(mockToastSuccess).toHaveBeenCalled()
  })

  it("switches to Tiêu chí chấm riêng tab, shows version warning, and saves guidelines", async () => {
    renderWithQuery(<AdminAiPage />)

    const guidelinesTab = await screen.findByRole("tab", { name: "Tiêu chí chấm riêng" })
    fireEvent.mouseDown(guidelinesTab)
    fireEvent.click(guidelinesTab)

    await waitFor(() => {
      expect(screen.getByText(/Thay đổi chỉ áp dụng cho lượt chấm mới/i)).toBeTruthy()
    })
    expect(screen.getByText("Phiên bản 2")).toBeTruthy()

    const writingTextarea = screen.getByLabelText("Tiêu chí chấm Writing riêng")
    fireEvent.change(writingTextarea, {
      target: { value: "Tiêu chí mới của Thầy Hùng" },
    })

    fireEvent.click(screen.getByRole("button", { name: /Lưu tiêu chí/i }))

    await waitFor(() => {
      expect(mockUpdateAdminAiSettingsApi).toHaveBeenCalledWith({
        guidelines: {
          writing_feedback: { text: "Tiêu chí mới của Thầy Hùng" },
          speaking_feedback: { text: "Nhấn mạnh phát âm âm cuối." },
        },
      })
    })
  })

  it("switches to Chi phí & Sử dụng tab and renders metrics, chart, table, and empty state", async () => {
    renderWithQuery(<AdminAiPage />)

    const usageTab = await screen.findByRole("tab", { name: "Chi phí & Sử dụng" })
    fireEvent.mouseDown(usageTab)
    fireEvent.click(usageTab)

    await waitFor(() => {
      expect(screen.getByText("Tổng yêu cầu")).toBeTruthy()
    })
    expect(screen.getByText("Tổng chi phí")).toBeTruthy()
    expect(screen.getByText("Tỷ lệ lỗi")).toBeTruthy()
    expect(screen.getAllByText("2026-12-06").length).toBeGreaterThan(0)

    cleanup()
    mockGetAdminAiUsageApi.mockResolvedValueOnce(makeUsage({ rows: [], totalCostUsd: 0 }))
    renderWithQuery(<AdminAiPage />)
    const usageTab2 = await screen.findByRole("tab", { name: "Chi phí & Sử dụng" })
    fireEvent.mouseDown(usageTab2)
    fireEvent.click(usageTab2)

    await waitFor(() => {
      expect(screen.getByText("Chưa có dữ liệu sử dụng AI")).toBeTruthy()
    })
  })

  it("renders loading skeleton and error retry state cleanly", async () => {
    mockGetAdminAiSettingsApi.mockReturnValueOnce(new Promise(() => {}))
    const { container } = renderWithQuery(<AdminAiPage />)
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()

    cleanup()
    mockGetAdminAiSettingsApi.mockRejectedValueOnce(new Error("Lỗi tải cấu hình"))
    renderWithQuery(<AdminAiPage />)
    await waitFor(() => {
      expect(screen.getByText("Không tải được dữ liệu")).toBeTruthy()
    })
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(mockGetAdminAiSettingsApi).toHaveBeenCalledTimes(3)
  })
})
