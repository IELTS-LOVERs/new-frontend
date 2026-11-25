import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AreaChart, BarChart } from "./charts"

afterEach(() => {
  cleanup()
})

describe("charts", () => {
  it("generates unique SVG gradient IDs across multiple AreaChart instances", () => {
    const { container } = render(
      <div>
        <AreaChart data={[{ label: "01/11", value: 6.0 }, { label: "02/11", value: 6.5 }]} />
        <AreaChart data={[{ label: "03/11", value: 7.0 }, { label: "04/11", value: 7.5 }]} />
      </div>
    )

    const gradients = Array.from(container.querySelectorAll("linearGradient"))
    const polygons = Array.from(container.querySelectorAll("polygon"))

    expect(gradients).toHaveLength(2)
    expect(polygons).toHaveLength(2)

    const id1 = gradients[0].getAttribute("id")
    const id2 = gradients[1].getAttribute("id")

    expect(id1).toBeTruthy()
    expect(id2).toBeTruthy()
    expect(id1).not.toBe(id2)
    expect(polygons[0].getAttribute("fill")).toBe(`url(#${id1})`)
    expect(polygons[1].getAttribute("fill")).toBe(`url(#${id2})`)
  })

  it("renders null safely when AreaChart data is empty", () => {
    const { container } = render(<AreaChart data={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it("renders 0% height for zero-value bars and positive clamped height for non-zero bars in BarChart", () => {
    const { container } = render(
      <BarChart
        data={[
          { label: "Empty", value: 0 },
          { label: "Tiny", value: 0.1 },
          { label: "Full", value: 10 },
        ]}
        max={10}
        formatter={(v) => String(v)}
      />
    )

    expect(screen.getByText("Empty")).toBeTruthy()
    expect(screen.getByText("Tiny")).toBeTruthy()
    expect(screen.getByText("Full")).toBeTruthy()

    const bars = Array.from(container.querySelectorAll<HTMLDivElement>("div.rounded-t-md"))
    expect(bars).toHaveLength(3)
    expect(bars[0].style.height).toBe("0%")
    expect(bars[1].style.height).toBe("2%")
    expect(bars[2].style.height).toBe("100%")
  })
})
