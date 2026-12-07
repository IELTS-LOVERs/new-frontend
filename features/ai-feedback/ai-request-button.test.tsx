import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AiJob, FeatureQuotaUsage } from "@/lib/api/types/ai"
import { AiRequestButton } from "./ai-request-button"

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <span role="tooltip">{children}</span>
  ),
}))

afterEach(() => {
  cleanup()
})

function makeQuota(overrides: Partial<FeatureQuotaUsage> = {}): FeatureQuotaUsage {
  return {
    tier: "FREE",
    daily: { used: 1, limit: 2 },
    monthly: { used: 3, limit: 20 },
    resetAt: "2026-12-06T17:00:00.000Z",
    ...overrides,
  }
}

function makeJob(status: AiJob["status"], overrides: Partial<AiJob> = {}): AiJob {
  return {
    id: "job-1",
    type: "writing_feedback",
    status,
    progress: status === "succeeded" ? 100 : 30,
    attempts: 1,
    createdAt: "2026-12-06T10:00:00.000Z",
    updatedAt: "2026-12-06T10:00:05.000Z",
    ...overrides,
  }
}

describe("AiRequestButton", () => {
  it("renders idle state and triggers onRequest on click", () => {
    const onRequest = vi.fn()
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota()}
        onRequest={onRequest}
      />
    )

    const btn = screen.getByRole("button", { name: /Chấm bằng AI/i })
    expect((btn as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(btn)
    expect(onRequest).toHaveBeenCalledTimes(1)
  })

  it("renders disabled button with Vietnam 00:00 reset tooltip when quota is 0", () => {
    const onRequest = vi.fn()
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota({ daily: { used: 2, limit: 2 } })}
        onRequest={onRequest}
      />
    )

    const btn = screen.getByRole("button", { name: /Chấm bằng AI/i })
    expect((btn as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByRole("tooltip").textContent).toContain("00:00")
    fireEvent.click(btn)
    expect(onRequest).not.toHaveBeenCalled()
  })

  it("renders submitting state while request is in flight", () => {
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota()}
        isSubmitting
        onRequest={vi.fn()}
      />
    )

    const btn = screen.getByRole("button", { name: /Đang gửi yêu cầu/i })
    expect((btn as HTMLButtonElement).disabled).toBe(true)
    expect(btn.getAttribute("aria-busy")).toBe("true")
  })

  it("renders queued/running state with Spinner and expected Vietnamese duration copy", () => {
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota()}
        job={makeJob("running")}
        onRequest={vi.fn()}
      />
    )

    expect(screen.getByRole("status")).toBeTruthy()
    expect(screen.getByText(/AI đang chấm, thường mất 20–60 giây/i)).toBeTruthy()
  })

  it("renders succeeded state and invokes onScrollToResult", () => {
    const onScrollToResult = vi.fn()
    const job = makeJob("succeeded")
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota()}
        job={job}
        onRequest={vi.fn()}
        onScrollToResult={onScrollToResult}
      />
    )

    const viewBtn = screen.getByRole("button", { name: /Xem kết quả AI/i })
    fireEvent.click(viewBtn)
    expect(onScrollToResult).toHaveBeenCalledWith(job)
  })

  it("renders failed state with Alert, refunded quota note, and retry button", () => {
    const onRequest = vi.fn()
    render(
      <AiRequestButton
        feature="writing_feedback"
        quota={makeQuota()}
        job={makeJob("failed", {
          error: { code: "AI_PROVIDER_UNAVAILABLE", message: "Máy chủ AI đang bận." },
        })}
        onRequest={onRequest}
      />
    )

    const alert = screen.getByRole("alert")
    expect(alert.textContent).toContain("Máy chủ AI đang bận.")
    expect(alert.textContent).toContain("Lượt sử dụng đã được hoàn lại")

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(onRequest).toHaveBeenCalledTimes(1)
  })
})
