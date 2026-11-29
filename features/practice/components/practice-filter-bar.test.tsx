import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { PracticeFilterBar } from "./practice-filter-bar"

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})

afterEach(() => {
  cleanup()
})

const baseProps = {
  activeSkill: "reading" as const,
  speakingTabActive: false,
  onSelectSkill: vi.fn(),
  onSelectSpeaking: vi.fn(),
  subPart: 0,
  onSelectSubPart: vi.fn(),
  questionType: "",
  questionTypeOptions: [
    { value: "true_false_not_given" as const, label: "True / False / Not Given" },
  ],
  onSelectQuestionType: vi.fn(),
  collectionName: "",
  collectionOptions: [{ value: "Cambridge 18", label: "Cambridge 18" }],
  onSelectCollectionName: vi.fn(),
  statusFilter: "all" as const,
  onSelectStatusFilter: vi.fn(),
  searchInput: "",
  onSearchInputChange: vi.fn(),
  onSearchSubmit: vi.fn(),
  onClearSearch: vi.fn(),
  sortMode: "curriculum" as const,
  effectiveSortMode: "curriculum" as const,
  onSortModeChange: vi.fn(),
  displayCount: 4,
  activeFilterCount: 0,
  onResetFilters: vi.fn(),
  onOpenHistory: vi.fn(),
}

describe("PracticeFilterBar", () => {
  it("renders skill segmented tabs, sort dropdown, and history drawer trigger", () => {
    const onSortModeChange = vi.fn()
    const onOpenHistory = vi.fn()

    render(
      <PracticeFilterBar
        {...baseProps}
        onSortModeChange={onSortModeChange}
        onOpenHistory={onOpenHistory}
      />
    )

    expect(screen.getByRole("radio", { name: "Reading" })).toBeTruthy()
    expect(screen.getByRole("radio", { name: "Listening" })).toBeTruthy()
    expect(screen.getByRole("radio", { name: "Writing" })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Lịch sử luyện tập" }))
    expect(onOpenHistory).toHaveBeenCalledTimes(1)

    const comboboxes = screen.getAllByRole("combobox")
    const sortCombobox = comboboxes[comboboxes.length - 1]
    expect(sortCombobox.textContent?.trim()).toBe("Theo thứ tự bộ đề")

    fireEvent.keyDown(sortCombobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "Theo tên (A → Z)" }))
    expect(onSortModeChange).toHaveBeenCalledWith("title_asc")
  })
})
