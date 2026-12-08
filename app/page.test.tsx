import * as React from "react"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import LandingPage from "./page"
import type { User } from "@/lib/api/types"

const mockReplace = vi.fn()
let mockAuthUser: User | null = null

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...props
  }: {
    href: string
    children: React.ReactNode
    prefetch?: boolean
    [key: string]: unknown
  }) => {
    void _prefetch
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  },
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: ({ href = "/" }: { href?: string }) => <a href={href}>IELTS LOVERs</a>,
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector?: (s: { user: User | null }) => unknown) => {
    const state = { user: mockAuthUser }
    return selector ? selector(state) : state
  },
}))

function makeUser(role: User["role"]): User {
  return {
    id: `u-${role}`,
    fullName: "Test User",
    email: `${role}@ieltslovers.local`,
    role,
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  mockAuthUser = null
  mockReplace.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("LandingPage", () => {
  it("resolves every in-page #anchor including #cach-hoc, #nen-tang, #lop-hoc, #top, and #main-content", () => {
    const { container } = render(<LandingPage />)

    expect(container.querySelector("main#main-content")).toBeTruthy()
    expect(document.getElementById("top")).toBeTruthy()
    expect(document.getElementById("cach-hoc")).toBeTruthy()
    expect(document.getElementById("nen-tang")).toBeTruthy()
    expect(document.getElementById("lop-hoc")).toBeTruthy()

    const anchorLinks = Array.from(container.querySelectorAll('a[href^="#"]'))
    expect(anchorLinks.length).toBeGreaterThanOrEqual(4)
    for (const link of anchorLinks) {
      const targetId = link.getAttribute("href")?.slice(1) ?? ""
      expect(document.getElementById(targetId)).toBeTruthy()
    }
  })

  it("maintains strict h1 -> h2 -> h3 heading hierarchy with zero h4-h6 elements", () => {
    const { container } = render(<LandingPage />)

    const headings = Array.from(container.querySelectorAll("h1, h2, h3, h4, h5, h6"))
    expect(headings.length).toBeGreaterThan(0)
    expect(container.querySelectorAll("h1").length).toBe(1)
    expect(container.querySelectorAll("h4, h5, h6").length).toBe(0)

    let prevLevel = 0
    for (const el of headings) {
      const level = Number(el.tagName.slice(1))
      if (prevLevel > 0) {
        expect(level - prevLevel).toBeLessThanOrEqual(1)
      }
      prevLevel = level
    }

    const platformSection = document.getElementById("nen-tang")
    expect(platformSection).toBeTruthy()
    const platformHeadings = Array.from(
      platformSection!.querySelectorAll("h1, h2, h3, h4, h5, h6")
    ).map((el) => el.tagName)
    expect(platformHeadings[0]).toBe("H2")
    expect(platformHeadings).toEqual(["H2", "H3"])
  })

  it("renders unauthenticated CTAs and workspace links without redirecting", () => {
    const { container } = render(<LandingPage />)

    expect(mockReplace).not.toHaveBeenCalled()
    expect(screen.getAllByRole("link", { name: "Đăng nhập" })[0]?.getAttribute("href")).toBe("/login")
    expect(container.querySelector('a[href="/student"]')).toBeTruthy()
    expect(container.querySelector('a[href="/teacher"]')).toBeTruthy()
  })

  it("redirects authenticated users by role using getDefaultDashboardForRole", () => {
    mockAuthUser = makeUser("student")
    const { rerender } = render(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/student")
    expect(screen.getByRole("link", { name: "Vào bảng điều khiển" }).getAttribute("href")).toBe("/student")

    mockAuthUser = makeUser("teacher")
    rerender(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/teacher")
    expect(screen.getByRole("link", { name: "Vào bảng điều khiển" }).getAttribute("href")).toBe("/teacher")

    mockAuthUser = makeUser("admin")
    rerender(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/admin")
    expect(screen.getByRole("link", { name: "Vào bảng điều khiển" }).getAttribute("href")).toBe("/admin")
  })

  it("supports interactive PlatformPreview Reading choices and live Writing word counter", () => {
    const { container } = render(<LandingPage />)

    // Reading mode default: click False / Not given and verify instant selection state
    const preview = within(screen.getByRole("region", { name: "Bản xem thử phòng thi" }))
    const readingBtn = preview.getByRole("button", { name: "Reading", pressed: true })
    const writingBtn = preview.getByRole("button", { name: "Writing", pressed: false })
    expect(readingBtn).toBeTruthy()
    expect(writingBtn).toBeTruthy()

    const falseRadio = preview.getByRole("radio", { name: "False" }) as HTMLInputElement
    fireEvent.click(falseRadio)
    expect(falseRadio.checked).toBe(true)

    const notGivenRadio = preview.getByRole("radio", { name: "Not given" }) as HTMLInputElement
    fireEvent.click(notGivenRadio)
    expect(notGivenRadio.checked).toBe(true)
    expect(falseRadio.checked).toBe(false)

    // Switch to Writing mode and type to verify live word counter
    fireEvent.click(writingBtn)
    expect(writingBtn.getAttribute("aria-pressed")).toBe("true")

    const textarea = preview.getByLabelText(/Bài viết của bạn/i) as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: "One two three four five six" } })
    expect(preview.getByText("6 từ")).toBeTruthy()

    // Verify no rounded-2xl/rounded-3xl bloat
    expect(container.innerHTML).not.toMatch(/rounded-2xl|rounded-3xl/)
  })
})
