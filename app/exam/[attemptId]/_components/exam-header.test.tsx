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
    proseSize: "m",
    onSelectProseSize: vi.fn(),
    onOpenSubmit: vi.fn(),
    ...overrides,
  }
  return { ...render(<ExamHeader {...props} />), props }
}

describe("ExamHeader", () => {
  afterEach(() => {
    cleanup()
  })

  it("hiển thị đúng trạng thái autosave và ngưỡng màu đồng hồ tabular-nums", () => {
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
        proseSize="m"
        onSelectProseSize={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Đang lưu...")).toBeTruthy()
    const timerAt60 = screen.getByText("01:00")
    expect(timerAt60.className).toContain("font-bold")
    expect(timerAt60.className).toContain("text-destructive")
    expect(timerAt60.className).toContain("tabular-nums")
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
        proseSize="m"
        onSelectProseSize={vi.fn()}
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
        proseSize="m"
        onSelectProseSize={vi.fn()}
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
        proseSize="m"
        onSelectProseSize={vi.fn()}
        onOpenSubmit={vi.fn()}
      />
    )
    expect(screen.getByText("Lỗi lưu")).toBeTruthy()
  })

  it("mở Popover 'Aa Hiển thị' với ToggleGroup nền đọc (Trắng/Giấy dịu mắt/Tối) và nút thu phóng (-/100%/+), nút Ghi chú và Nộp bài", () => {
    const onSelectTheme = vi.fn()
    const onZoomIn = vi.fn()
    const onZoomOut = vi.fn()
    const onResetZoom = vi.fn()
    const onOpenNotes = vi.fn()
    const onOpenSubmit = vi.fn()

    renderHeader({
      theme: "cream",
      zoomPercent: 100,
      showNotesButton: true,
      notesCount: 3,
      onSelectTheme,
      onZoomIn,
      onZoomOut,
      onResetZoom,
      onOpenNotes,
      onOpenSubmit,
    })

    const notesBtn = screen.getByRole("button", { name: "Ghi chú (3)" })
    fireEvent.click(notesBtn)
    expect(onOpenNotes).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Hiển thị bài thi" }))

    fireEvent.click(screen.getByRole("radio", { name: "Tối" }))
    expect(onSelectTheme).toHaveBeenCalledWith("dark")

    fireEvent.click(screen.getByRole("button", { name: "Phóng to" }))
    expect(onZoomIn).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Thu nhỏ" }))
    expect(onZoomOut).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Đặt lại 100%" }))
    expect(onResetZoom).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
    expect(onOpenSubmit).toHaveBeenCalledTimes(1)
  })

  it("render các tab section bằng SKILL_LABEL với id rỗng không cảnh báo duplicate React key", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { props } = renderHeader()

    const dupKeys = errorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(dupKeys).toHaveLength(0)

    const tabs = screen.getAllByRole("button", { name: "Reading · Bài đọc 1" })
    expect(tabs).toHaveLength(2)
    fireEvent.click(tabs[1])
    expect(props.onSelectSection).toHaveBeenCalledWith(1)

    errorSpy.mockRestore()
  })
})
