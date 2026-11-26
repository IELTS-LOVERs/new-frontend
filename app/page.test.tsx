import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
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
  it("resolves every in-page #anchor including #students, #features, #teachers, and #main-content", () => {
    const { container } = render(<LandingPage />)

    expect(container.querySelector("main#main-content")).toBeTruthy()
    expect(document.getElementById("features")).toBeTruthy()
    expect(document.getElementById("students")).toBeTruthy()
    expect(document.getElementById("teachers")).toBeTruthy()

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

    const studentsSection = document.getElementById("students")
    expect(studentsSection).toBeTruthy()
    const studentHeadings = Array.from(
      studentsSection!.querySelectorAll("h1, h2, h3, h4, h5, h6")
    ).map((el) => el.tagName)
    expect(studentHeadings[0]).toBe("H2")
    expect(studentHeadings).toEqual(["H2", "H3", "H3", "H3"])
  })

  it("renders unauthenticated CTAs and student feature routes without redirecting", () => {
    const { container } = render(<LandingPage />)

    expect(mockReplace).not.toHaveBeenCalled()
    expect(screen.getAllByRole("link", { name: "Đăng nhập" })[0]?.getAttribute("href")).toBe("/login")
    expect(container.querySelector('a[href="/student/practice"]')).toBeTruthy()
    expect(container.querySelector('a[href="/student/exams"]')).toBeTruthy()
    expect(container.querySelector('a[href="/student/progress"]')).toBeTruthy()
  })

  it("redirects authenticated users by role using getDefaultDashboardForRole", () => {
    mockAuthUser = makeUser("student")
    const { rerender } = render(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/student")
    expect(screen.getByRole("link", { name: /Vào bảng điều khiển \(Học sinh\)/ }).getAttribute("href")).toBe("/student")

    mockAuthUser = makeUser("teacher")
    rerender(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/teacher")
    expect(screen.getByRole("link", { name: /Vào bảng điều khiển \(Giáo viên\)/ }).getAttribute("href")).toBe("/teacher")

    mockAuthUser = makeUser("admin")
    rerender(<LandingPage />)
    expect(mockReplace).toHaveBeenCalledWith("/admin")
    expect(screen.getByRole("link", { name: /Vào bảng điều khiển \(Quản trị viên\)/ }).getAttribute("href")).toBe("/admin")
  })
})
