import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { PracticeCatalogHeader } from "./practice-catalog-toolbar"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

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

describe("PracticeCatalogHeader", () => {
  it("renders non-empty Vietnamese label when effectiveSortMode is 'curriculum' and triggers onSortModeChange", () => {
    const onSortModeChange = vi.fn()

    render(
      <PracticeCatalogHeader
        activeSkill="reading"
        subPart={0}
        displayCount={4}
        effectiveSortMode="curriculum"
        onSortModeChange={onSortModeChange}
      />
    )

    const combobox = screen.getByRole("combobox")
    expect(combobox.textContent?.trim()).toBe("Theo thứ tự bộ đề")

    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    const option = screen.getByRole("option", { name: "Alphabet (A → Z)" })
    fireEvent.click(option)

    expect(onSortModeChange).toHaveBeenCalledWith("title_asc")
  })
})
