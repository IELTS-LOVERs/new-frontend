import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PracticeCatalogGrid } from "./practice-catalog-grid"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

afterEach(() => {
  cleanup()
})

const baseProps = {
  activeSkill: "reading" as const,
  isLoading: false,
  catalogError: null,
  displayItems: [],
  bookSections: null,
  sortedDisplayItems: [],
  isPremiumUser: false,
  onSelectSkill: vi.fn(),
  onResetFilters: vi.fn(),
  onRequestUpgrade: vi.fn(),
}

describe("PracticeCatalogGrid", () => {
  it("renders 'Thử lại' button in error state and invokes onRetry when clicked", () => {
    const onRetry = vi.fn()

    render(
      <PracticeCatalogGrid
        {...baseProps}
        catalogError="Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại."
        onRetry={onRetry}
      />
    )

    expect(screen.getByText("Không tải được danh mục luyện tập")).toBeTruthy()
    expect(
      screen.getByText(
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại."
      )
    ).toBeTruthy()

    const retryBtn = screen.getByRole("button", { name: "Thử lại" })
    fireEvent.click(retryBtn)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("omits 'Thử lại' button when onRetry is not provided", () => {
    render(
      <PracticeCatalogGrid
        {...baseProps}
        catalogError="Không tải được danh mục luyện tập."
      />
    )

    expect(screen.queryByRole("button", { name: "Thử lại" })).toBeNull()
  })

  it("uses Skeleton placeholders when loading", () => {
    const { container } = render(<PracticeCatalogGrid {...baseProps} isLoading />)
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
  })

  it("renders Writing PracticeCards (with banner support) and triggers onStartPractice", () => {
    const onStartPractice = vi.fn()
    const writingItem = {
      examId: "w-1",
      title: "Line Graph: Renewable Energy",
      bannerUrl: "https://cdn.example.com/writing-banner.jpg",
      durationMinutes: 20,
      questionCount: 1,
      kind: "practice" as const,
      skills: ["writing" as const],
      sections: [{ skill: "writing" as const, part: 1 }],
      questionTypes: ["writing_task_1", "dynamic"],
      curriculum: { collectionName: "Cambridge 19" },
      progress: { status: "not_started" as const },
    }

    const { container } = render(
      <PracticeCatalogGrid
        {...baseProps}
        activeSkill="writing"
        displayItems={[writingItem]}
        sortedDisplayItems={[writingItem]}
        onStartPractice={onStartPractice}
      />
    )

    expect(
      container.querySelector('[data-slot="practice-card"]')
    ).toBeTruthy()
    expect(screen.getByAltText("Line Graph: Renewable Energy")).toBeTruthy()
    expect(screen.getByText("Line Graph: Renewable Energy")).toBeTruthy()
    expect(screen.getByText("Cambridge 19")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Luyện ngay" }))
    expect(onStartPractice).toHaveBeenCalledWith(writingItem)
  })
})
