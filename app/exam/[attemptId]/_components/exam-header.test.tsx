import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { ExamHeader, type ExamHeaderProps } from "./exam-header"
import type { CandidateSection } from "@/lib/api/types"

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: () => <div data-testid="brand-logo" />,
}))

const sampleSections: CandidateSection[] = [
  { id: "", skill: "reading", part: 1, title: "Reading 1", questionGroups: [] },
  { id: "", skill: "reading", part: 1, title: "Reading 2", questionGroups: [] },
]

function renderHeader(overrides: Partial<ExamHeaderProps> = {}) {
  const props: ExamHeaderProps = {
    title: "IELTS Mock Test",
    sections: sampleSections,
    activeSectionIndex: 0,
    onSelectSection: vi.fn(),
    saveStatus: "saved",
    secondsLeft: 900,
    theme: "white",
    onSelectTheme: vi.fn(),
    fontScale: 1,
    onDecreaseFont: vi.fn(),
    onResetFont: vi.fn(),
    onIncreaseFont: vi.fn(),
    onOpenDisplaySettings: vi.fn(),
    onOpenSubmit: vi.fn(),
    ...overrides,
  }
  return { ...render(<ExamHeader {...props} />), props }
}

describe("ExamHeader", () => {
  afterEach(() => {
    cleanup()
  })

  it("hiển thị đúng trạng thái autosave và ngưỡng màu đồng hồ", () => {
    const { rerender } = render(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="saving"
        secondsLeft={60}
        theme="white"
        onSelectTheme={vi.fn()}
        fontScale={1}
        onDecreaseFont={vi.fn()}
        onResetFont={vi.fn()}
        onIncreaseFont={vi.fn()}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Đang lưu...")).toBeTruthy()
    const timerAt60 = screen.getByText("01:00")
    expect(timerAt60.className).toContain("font-bold")
    expect(timerAt60.className).toContain("text-destructive")
    expect(timerAt60.className).not.toContain("animate-pulse")

    rerender(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="saved"
        secondsLeft={300}
        theme="white"
        onSelectTheme={vi.fn()}
        fontScale={1}
        onDecreaseFont={vi.fn()}
        onResetFont={vi.fn()}
        onIncreaseFont={vi.fn()}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Đã lưu")).toBeTruthy()
    expect(screen.getByText("05:00").className).toContain("text-destructive")

    rerender(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="offline"
        secondsLeft={600}
        theme="white"
        onSelectTheme={vi.fn()}
        fontScale={1}
        onDecreaseFont={vi.fn()}
        onResetFont={vi.fn()}
        onIncreaseFont={vi.fn()}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Chưa đồng bộ")).toBeTruthy()
    expect(screen.getByText("10:00").className).toContain("text-[var(--warning)]")

    rerender(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="error"
        secondsLeft={1200}
        theme="white"
        onSelectTheme={vi.fn()}
        fontScale={1}
        onDecreaseFont={vi.fn()}
        onResetFont={vi.fn()}
        onIncreaseFont={vi.fn()}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Lỗi lưu")).toBeTruthy()
  })

  it("khóa nút giảm/tăng cỡ chữ tại ngưỡng 0.85 và 1.4 và gọi callback theme/submit", () => {
    const onDecreaseFont = vi.fn()
    const onIncreaseFont = vi.fn()
    const onSelectTheme = vi.fn()
    const onOpenSubmit = vi.fn()

    const { rerender } = render(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="idle"
        secondsLeft={900}
        theme="white"
        onSelectTheme={onSelectTheme}
        fontScale={0.85}
        onDecreaseFont={onDecreaseFont}
        onResetFont={vi.fn()}
        onIncreaseFont={onIncreaseFont}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={onOpenSubmit}
      />
    )

    expect(
      (screen.getByRole("button", { name: "Giảm cỡ chữ" }) as HTMLButtonElement)
        .disabled
    ).toBe(true)
    expect(
      (screen.getByRole("button", { name: "Tăng cỡ chữ" }) as HTMLButtonElement)
        .disabled
    ).toBe(false)

    rerender(
      <ExamHeader
        title="Mock"
        sections={sampleSections}
        activeSectionIndex={0}
        onSelectSection={vi.fn()}
        saveStatus="idle"
        secondsLeft={900}
        theme="cream"
        onSelectTheme={onSelectTheme}
        fontScale={1.4}
        onDecreaseFont={onDecreaseFont}
        onResetFont={vi.fn()}
        onIncreaseFont={onIncreaseFont}
        onOpenDisplaySettings={vi.fn()}
        onOpenSubmit={onOpenSubmit}
      />
    )

    expect(
      (screen.getByRole("button", { name: "Tăng cỡ chữ" }) as HTMLButtonElement)
        .disabled
    ).toBe(true)

    fireEvent.click(screen.getByRole("button", { name: "Trắng" }))
    expect(onSelectTheme).toHaveBeenCalledWith("white")

    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
    expect(onOpenSubmit).toHaveBeenCalledTimes(1)
  })

  it("render các tab section trùng skill+part với id rỗng không cảnh báo duplicate React key", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { props } = renderHeader()

    const dupKeys = errorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(dupKeys).toHaveLength(0)

    const tabs = screen.getAllByRole("button", { name: "reading" })
    expect(tabs).toHaveLength(2)
    fireEvent.click(tabs[1])
    expect(props.onSelectSection).toHaveBeenCalledWith(1)

    errorSpy.mockRestore()
  })
})
