import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InlineLookupProvider } from "@/features/dictionary/components/inline-lookup-provider"
import { HighlightTooltip } from "./highlight-tooltip"

vi.mock("@/features/dictionary/components/dictionary-popup", () => ({
  DictionaryPopup: ({ open, text }: { open: boolean; text: string }) =>
    open ? <div data-testid="mock-dict-popup">{text}</div> : null,
}))

const sampleTooltip = {
  targetId: "passage",
  start: 0,
  end: 10,
  text: "ubiquitous",
  rect: { left: 100, top: 100, right: 180, bottom: 120, width: 80, height: 20 },
}

describe("HighlightTooltip inline dictionary button", () => {
  afterEach(() => {
    cleanup()
  })

  it("hides 'Tra nghĩa' outside InlineLookupProvider or when enabled=false (mock exam)", () => {
    const { rerender } = render(
      <HighlightTooltip
        tooltip={sampleTooltip}
        onAddNote={vi.fn()}
        onHighlight={vi.fn()}
      />
    )
    expect(screen.queryByRole("button", { name: /Tra nghĩa/i })).toBeNull()

    rerender(
      <InlineLookupProvider enabled={false}>
        <HighlightTooltip
          tooltip={sampleTooltip}
          onAddNote={vi.fn()}
          onHighlight={vi.fn()}
        />
      </InlineLookupProvider>
    )
    expect(screen.queryByRole("button", { name: /Tra nghĩa/i })).toBeNull()
  })

  it("renders 'Tra nghĩa' when InlineLookupProvider enabled=true and opens lookup for tooltip text", () => {
    const dismiss = vi.fn()
    render(
      <InlineLookupProvider enabled={true}>
        <HighlightTooltip
          onDismissTooltip={dismiss}
          tooltip={sampleTooltip}
          onAddNote={vi.fn()}
          onHighlight={vi.fn()}
        />
      </InlineLookupProvider>
    )

    const lookupBtn = screen.getByRole("button", { name: /Tra nghĩa/i })
    expect(lookupBtn).toBeInTheDocument()
    fireEvent.click(lookupBtn)
    expect(dismiss).toHaveBeenCalledOnce()

    expect(screen.getByTestId("mock-dict-popup")).toHaveTextContent("ubiquitous")
  })
})
