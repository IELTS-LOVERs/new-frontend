import * as React from "react"
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import DesignSystemPage from "./page"

vi.mock("next/script", () => ({
  default: () => null,
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority,
  }: {
    src: string
    alt: string
    priority?: boolean
  }) => <span role="img" aria-label={alt} data-src={src} data-priority={String(Boolean(priority))} />,
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({
    setTheme: vi.fn(),
    resolvedTheme: "light",
  }),
}))

beforeAll(() => {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ""
    readonly thresholds = []
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }
  globalThis.IntersectionObserver = MockIntersectionObserver
})

afterEach(() => {
  cleanup()
})

describe("DesignSystemPage", () => {
  it("maintains strict h1 -> h2 -> h3 heading hierarchy without skipping levels", () => {
    const { container } = render(<DesignSystemPage />)

    const headings = Array.from(container.querySelectorAll("h1, h2, h3, h4, h5, h6"))
    expect(headings.length).toBeGreaterThan(0)
    expect(container.querySelectorAll("h1")).toHaveLength(1)
    expect(container.querySelectorAll("h4, h5, h6")).toHaveLength(0)

    const levels = headings.map((el) => Number(el.tagName.slice(1)))
    expect(levels[0]).toBe(1)

    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1)
    }

    const heroPreview = container.querySelector('[data-ui="hero-exam-preview"]')
    expect(heroPreview).toBeTruthy()
    expect(heroPreview?.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(0)

    expect(
      container.querySelector("h1")?.textContent
    ).toMatch(/Hệ thống Giao diện Luyện thi IELTS/)
    expect(container.querySelector('[data-slot="area-trend-chart"]')).toBeTruthy()
    expect(container.querySelector('[data-slot="skill-bars-chart"]')).toBeTruthy()
    expect(container.innerHTML).not.toMatch(/rounded-2xl|rounded-3xl/)
  })
})
