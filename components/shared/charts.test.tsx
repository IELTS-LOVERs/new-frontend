import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AreaChart,
  AreaTrendChart,
  BarChart,
  HBarChart,
  LineChart,
  RadialProgressChart,
  SkillBarsChart,
} from "./charts"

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
    expect(container.querySelectorAll(".font-mono")).toHaveLength(0)
  })

  it("clamps BarChart bar height percentage at <= 100% when max < value", () => {
    const { container } = render(
      <BarChart
        data={[
          { label: "Over", value: 15 },
          { label: "Negative", value: -2 },
        ]}
        max={5}
        formatter={(v) => String(v)}
      />
    )

    const bars = Array.from(container.querySelectorAll<HTMLDivElement>("div.rounded-t-md"))
    expect(bars).toHaveLength(2)
    expect(bars[0].style.height).toBe("100%")
    expect(bars[1].style.height).toBe("0%")
  })

  it("renders Vietnamese target label in LineChart and current/target in RadialProgressChart", () => {
    render(
      <div>
        <LineChart
          labels={["T1", "T2"]}
          series={[{ name: "Reading", colorVar: "var(--chart-1)", points: [6.0, 6.5] }]}
          target={7.0}
        />
        <RadialProgressChart current={6.5} target={7.0} />
      </div>
    )

    expect(screen.getByText("Mục tiêu 7.0")).toBeTruthy()
    expect(screen.getByText("Hiện tại 6.5 / Mục tiêu 7.0")).toBeTruthy()
    expect(screen.getByText("93%")).toBeTruthy()
  })

  it("renders HBarChart using flex-col gap layout", () => {
    const { container } = render(
      <HBarChart data={[{ label: "Task 1", value: 60 }]} />
    )
    const root = container.firstElementChild
    expect(root?.className).toContain("flex-col")
    expect(root?.className).toContain("gap-2.5")
    expect(root?.className).not.toContain("space-y-")
  })
})

describe("AreaTrendChart", () => {
  const sampleSeries = [
    {
      id: "overall",
      label: "Tổng quan",
      kpiValue: "6.5",
      delta: "+0.5",
      deltaTone: "positive" as const,
      colorVar: "var(--chart-overall)",
      points: [5.5, 6.0, 6.0, 6.5],
    },
    {
      id: "reading",
      label: "Reading",
      kpiValue: "7.0",
      delta: "+1.0",
      deltaTone: "positive" as const,
      colorVar: "var(--chart-reading)",
      points: [6.0, 6.5, 6.5, 7.0],
    },
  ]

  it("switches series on KPI tab click and emits smooth monotone cubic Bezier SVG path", () => {
    const onActiveSeriesChange = vi.fn()
    const { container } = render(
      <AreaTrendChart
        series={sampleSeries}
        labels={["01/11", "08/11", "15/11", "22/11"]}
        targetValue={7.5}
        onActiveSeriesChange={onActiveSeriesChange}
      />
    )

    const overallTab = screen.getByRole("tab", { name: /Tổng quan/ })
    const readingTab = screen.getByRole("tab", { name: /Reading/ })

    expect(overallTab.getAttribute("aria-selected")).toBe("true")
    expect(readingTab.getAttribute("aria-selected")).toBe("false")
    expect(screen.getByText("Mục tiêu 7.5")).toBeTruthy()
    const targetBadge = container.querySelector('[data-slot="area-trend-target-badge"]')
    expect(targetBadge).not.toBeNull()
    expect(targetBadge?.querySelector("rect")).not.toBeNull()

    const pathBefore = container.querySelector('[data-slot="area-trend-path"]')?.getAttribute("d") ?? ""
    expect(pathBefore).toContain("C ")

    const stops = container.querySelectorAll("linearGradient stop")
    expect(stops).toHaveLength(2)
    expect(stops[0].getAttribute("stop-opacity")).toBe("0.16")
    expect(stops[1].getAttribute("stop-opacity")).toBe("0")

    expect(container.querySelector('[data-slot="area-trend-terminal-dot"]')).not.toBeNull()
    const statValues = container.querySelectorAll('[data-slot="stat-value"]')
    expect(statValues.length).toBeGreaterThan(0)
    expect(statValues[0].className).toContain("font-sans")
    expect(statValues[0].className).toContain("text-[28px]")
    expect(statValues[0].className).toContain("tabular-nums")
    expect(statValues[0].className).not.toContain("font-mono")

    fireEvent.click(readingTab)
    expect(onActiveSeriesChange).toHaveBeenCalledWith("reading")
    expect(readingTab.getAttribute("aria-selected")).toBe("true")
    const pathAfter = container.querySelector('[data-slot="area-trend-path"]')?.getAttribute("d") ?? ""
    expect(pathAfter).not.toBe(pathBefore)
  })

  it("supports keyboard crosshair navigation and tooltip display", () => {
    const { container } = render(
      <AreaTrendChart
        series={sampleSeries}
        labels={["T1", "T2", "T3", "T4"]}
      />
    )

    const canvas = screen.getByRole("img", { name: /Biểu đồ xu hướng Tổng quan/ })
    expect(container.querySelector('[data-slot="area-trend-tooltip"]')).toBeNull()

    fireEvent.keyDown(canvas, { key: "ArrowRight" })
    expect(container.querySelector('[data-slot="area-trend-crosshair"]')).not.toBeNull()
    const tooltip = container.querySelector('[data-slot="area-trend-tooltip"]')
    expect(tooltip?.textContent).toContain("T1")
    expect(tooltip?.textContent).toContain("5.5")

    fireEvent.keyDown(canvas, { key: "ArrowRight" })
    expect(tooltip?.textContent).toContain("T2")
    expect(tooltip?.textContent).toContain("6.0")

    fireEvent.keyDown(canvas, { key: "Escape" })
    expect(container.querySelector('[data-slot="area-trend-tooltip"]')).toBeNull()
  })

  it("thins X-axis ticks to <= maxXTicks while preserving first and last labels", () => {
    const labels = Array.from({ length: 15 }, (_, i) => `D${i + 1}`)
    const points = Array.from({ length: 15 }, (_, i) => 5.0 + (i % 4) * 0.5)

    const { container } = render(
      <AreaTrendChart
        series={[
          {
            id: "listening",
            label: "Listening",
            kpiValue: "6.5",
            colorVar: "var(--chart-listening)",
            points,
          },
        ]}
        labels={labels}
        maxXTicks={5}
      />
    )

    const ticks = Array.from(container.querySelectorAll('[data-slot="area-trend-xtick"]'))
    expect(ticks.length).toBeLessThanOrEqual(5)
    expect(ticks[0].textContent).toBe("D1")
    expect(ticks[ticks.length - 1].textContent).toBe("D15")
  })

  it("renders optional unit switcher buttons", () => {
    const onUnitChange = vi.fn()
    render(
      <AreaTrendChart
        series={sampleSeries}
        labels={["T1", "T2", "T3", "T4"]}
        unitOptions={[
          { id: "band", label: "Band" },
          { id: "percent", label: "% đúng" },
        ]}
        activeUnitId="band"
        onUnitChange={onUnitChange}
      />
    )

    const percentBtn = screen.getByRole("button", { name: "% đúng" })
    fireEvent.click(percentBtn)
    expect(onUnitChange).toHaveBeenCalledWith("percent")
  })

  it("renders terminal dot for single-point series without multi-point stroke path", () => {
    const { container } = render(
      <AreaTrendChart
        series={[
          {
            id: "overall",
            label: "Tổng quan",
            kpiValue: "6.5",
            colorVar: "var(--primary)",
            points: [6.5],
          },
        ]}
        labels={["01/11"]}
      />
    )

    expect(container.querySelector('[data-slot="area-trend-terminal-dot"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="area-trend-path"]')).toBeNull()
  })

  it("renders aesthetic zero-data ghost grid with emptyAction while keeping tablist interactive", () => {
    const { container } = render(
      <AreaTrendChart
        series={[
          { id: "overall", label: "Band tổng TB", kpiValue: "—", colorVar: "var(--primary)", points: [] },
          { id: "listening", label: "Listening", kpiValue: "—", colorVar: "var(--chart-1)", points: [] },
        ]}
        labels={[]}
        emptyMessage="Chưa có điểm bài thi của học sinh trong lớp."
        emptyAction={<button type="button">Giao đề thi cho lớp này →</button>}
      />
    )

    const ghost = container.querySelector('[data-slot="area-trend-empty-ghost"]')
    expect(ghost).not.toBeNull()
    expect(ghost?.textContent).toContain("4.0")
    expect(ghost?.textContent).toContain("9.0")
    expect(ghost?.textContent).toContain("Mục tiêu 7.0")

    // Empty target badge renders after ghost paths in SVG DOM order with surface backdrop pill
    const children = Array.from(ghost?.children ?? [])
    const lastPathIdx = children.reduce((acc, el, i) => (el.tagName.toLowerCase() === "path" ? i : acc), -1)
    const targetBadge = ghost?.querySelector('[data-slot="area-trend-empty-target-badge"]')
    expect(targetBadge).not.toBeNull()
    expect(targetBadge?.querySelector("rect")?.getAttribute("fill")).toBe("var(--bg-surface)")
    const targetIdx = children.indexOf(targetBadge as Element)
    expect(lastPathIdx).toBeGreaterThan(-1)
    expect(targetIdx).toBeGreaterThan(lastPathIdx)

    expect(screen.getByText("Chưa có điểm bài thi của học sinh trong lớp.")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Giao đề thi cho lớp này →" })).toBeTruthy()
    expect(screen.queryByRole("img")).toBeNull()

    const tablist = screen.getByRole("tablist", { name: "Chọn chỉ số biểu đồ" })
    expect(tablist).toBeTruthy()
    const listeningTab = screen.getByRole("tab", { name: /Listening/ })
    fireEvent.click(listeningTab)
    expect(listeningTab.getAttribute("aria-selected")).toBe("true")
  })

  it("renders shadcn Badge delta pills and font-sans tooltip values", () => {
    const { container } = render(
      <AreaTrendChart
        series={[
          {
            id: "overall",
            label: "Band tổng TB",
            kpiValue: "6.5",
            delta: "+0.5",
            deltaTone: "positive",
            colorVar: "var(--primary)",
            points: [6.0, 6.5],
          },
          {
            id: "writing",
            label: "Writing",
            kpiValue: "5.5",
            delta: "-1.0",
            deltaTone: "negative",
            colorVar: "var(--chart-writing)",
            points: [5.5, 5.5],
          },
        ]}
        labels={["T1", "T2"]}
      />
    )

    const successBadge = container.querySelector('[data-slot="badge"][data-variant="success"]')
    const warningBadge = container.querySelector('[data-slot="badge"][data-variant="warning"]')
    expect(successBadge?.textContent).toBe("+0.5")
    expect(warningBadge?.textContent).toBe("-1.0")

    const canvas = screen.getByRole("img", { name: /Biểu đồ xu hướng Band tổng TB/ })
    fireEvent.keyDown(canvas, { key: "ArrowRight" })
    const tooltip = container.querySelector('[data-slot="area-trend-tooltip"]')
    expect(tooltip?.textContent).toContain("6.0")
    expect(tooltip?.querySelector(".font-mono")).toBeNull()
  })

  it("renders zero-data empty state when points exceed labels and all in-bounds points are null", () => {
    const { container } = render(
      <AreaTrendChart
        series={[
          {
            id: "overall",
            label: "Band tổng TB",
            kpiValue: "—",
            colorVar: "var(--primary)",
            points: [null, null, 7.0],
          },
        ]}
        labels={["T1", "T2"]}
      />
    )

    expect(container.querySelector('[data-slot="area-trend-empty"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="area-trend-empty-ghost"]')).not.toBeNull()
    expect(screen.queryByRole("img")).toBeNull()
  })

  it("formats default targetLabel with percent unit in both populated and empty modes", () => {
    const { rerender, container } = render(
      <AreaTrendChart
        series={[
          {
            id: "accuracy",
            label: "Tỉ lệ đúng",
            kpiValue: "82%",
            colorVar: "var(--primary)",
            unit: "percent",
            points: [76, 82],
          },
        ]}
        labels={["T1", "T2"]}
        min={40}
        max={100}
        targetValue={85}
      />
    )

    expect(screen.getByText("Mục tiêu 85%")).toBeTruthy()
    expect(screen.queryByText("Mục tiêu 85.0")).toBeNull()

    rerender(
      <AreaTrendChart
        series={[
          {
            id: "accuracy",
            label: "Tỉ lệ đúng",
            kpiValue: "—",
            colorVar: "var(--primary)",
            unit: "percent",
            points: [null, null],
          },
        ]}
        labels={["T1", "T2"]}
        min={40}
        max={100}
        targetValue={85}
      />
    )

    const ghost = container.querySelector('[data-slot="area-trend-empty-ghost"]')
    expect(ghost).not.toBeNull()
    expect(ghost?.textContent).toContain("Mục tiêu 85%")
    expect(ghost?.textContent).not.toContain("Mục tiêu 85.0")
  })

  it("respects targetValue below 4 in zero-data mode when min allows it", () => {
    const { container } = render(
      <AreaTrendChart
        series={[
          {
            id: "overall",
            label: "Band tổng TB",
            kpiValue: "—",
            colorVar: "var(--primary)",
            points: [],
          },
        ]}
        labels={[]}
        min={3}
        max={9}
        targetValue={3.5}
      />
    )

    const ghost = container.querySelector('[data-slot="area-trend-empty-ghost"]')
    expect(ghost).not.toBeNull()
    expect(ghost?.textContent).toContain("3.0")
    expect(ghost?.textContent).toContain("Mục tiêu 3.5")
    expect(ghost?.textContent).not.toContain("Mục tiêu 7.0")
  })
})

describe("SkillBarsChart", () => {
  it("renders 4 skill bars, target tick line, font-sans tabular values, and deltas", () => {
    const { container } = render(
      <SkillBarsChart
        targetBand={7.0}
        items={[
          { id: "listening", label: "Listening", value: 7.5, colorVar: "var(--chart-listening)" },
          { id: "reading", label: "Reading", value: 7.0, colorVar: "var(--chart-reading)" },
          { id: "writing", label: "Writing", value: 6.0, colorVar: "var(--chart-writing)" },
          { id: "speaking", label: "Speaking", value: null, colorVar: "var(--chart-speaking)" },
        ]}
      />
    )

    expect(screen.getByText("Mục tiêu 7.0")).toBeTruthy()
    expect(screen.getByText("Listening")).toBeTruthy()
    const val75 = screen.getByText("7.5")
    const deltaPlus = screen.getByText("+0.5")
    expect(val75.className).toContain("font-sans")
    expect(val75.className).toContain("tabular-nums")
    expect(val75.className).not.toContain("font-mono")
    expect(deltaPlus.className).toContain("font-sans")
    expect(deltaPlus.className).toContain("tabular-nums")
    expect(deltaPlus.className).not.toContain("font-mono")
    expect(screen.getByText("-1.0")).toBeTruthy()
    expect(screen.getByText("—")).toBeTruthy()

    const targets = container.querySelectorAll('[data-slot="skill-bar-target"]')
    expect(targets).toHaveLength(4)
  })

  it("renders percentage mode cleanly when max=100 and showTargetDelta=false", () => {
    render(
      <SkillBarsChart
        max={100}
        showTargetDelta={false}
        formatter={(v) => (v === null ? "—" : `${Math.round(v)}%`)}
        items={[
          { id: "listening", label: "Listening", value: 78, colorVar: "var(--chart-listening)" },
        ]}
      />
    )

    const pct = screen.getByText("78%")
    expect(pct.className).toContain("font-sans")
    expect(pct.className).toContain("tabular-nums")
    expect(pct.className).not.toContain("font-mono")
  })
})
