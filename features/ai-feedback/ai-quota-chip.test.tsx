import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FeatureQuotaUsage } from "@/lib/api/types/ai"
import { AiQuotaChip } from "./ai-quota-chip"

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <span role="tooltip">{children}</span>
  ),
}))

vi.mock("./use-ai-job", () => ({
  useMyAiQuotaQuery: () => ({ data: undefined, isLoading: false }),
}))

afterEach(() => {
  cleanup()
})

function makeUsage(overrides: Partial<FeatureQuotaUsage> = {}): FeatureQuotaUsage {
  return {
    tier: "FREE",
    daily: { used: 1, limit: 2 },
    monthly: { used: 4, limit: 20 },
    resetAt: "2026-12-06T17:00:00.000Z",
    ...overrides,
  }
}

describe("AiQuotaChip", () => {
  it("renders remaining daily quota with tabular-nums and categoryBlue badge", () => {
    render(<AiQuotaChip feature="writing_feedback" usage={makeUsage()} />)

    const badge = screen.getByText("Còn 1/2 lượt hôm nay")
    expect(badge).toBeTruthy()
    expect(badge.className).toContain("tabular-nums")
    expect(badge.getAttribute("data-variant")).toBe("categoryBlue")
  })

  it("renders exhausted state when remaining daily quota is 0", () => {
    render(
      <AiQuotaChip
        feature="writing_feedback"
        usage={makeUsage({ daily: { used: 2, limit: 2 } })}
      />
    )

    const badge = screen.getByText("Hết lượt hôm nay (0/2)")
    expect(badge).toBeTruthy()
    expect(badge.getAttribute("data-variant")).toBe("warning")
    expect(screen.getByRole("tooltip").textContent).toContain("00:00")
  })

  it("renders unlimited badge for STAFF tier", () => {
    render(
      <AiQuotaChip
        feature="writing_feedback"
        usage={makeUsage({
          tier: "STAFF",
          daily: { used: 0, limit: null },
          monthly: { used: 0, limit: null },
        })}
      />
    )

    expect(screen.getByText("Không giới hạn lượt AI")).toBeTruthy()
  })

  it("renders loading skeleton without layout shift", () => {
    const { container } = render(<AiQuotaChip feature="writing_feedback" isLoading />)
    expect(container.querySelector('[data-slot="skeleton"]')).toBeTruthy()
  })
})
