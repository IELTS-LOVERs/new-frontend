import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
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

  it("supports interactive Split-Pane Exam Simulator Reading choices and live Writing word counter", () => {
    const { container } = render(<LandingPage />)

    // Reading mode default: click FALSE and verify instant selection state
    const readingTab = screen.getByRole("tab", { name: "Reading" })
    const writingTab = screen.getByRole("tab", { name: "Writing" })
    expect(readingTab.getAttribute("aria-selected")).toBe("true")
    expect(writingTab.getAttribute("aria-selected")).toBe("false")

    const falseRadio = screen.getByRole("radio", { name: "FALSE" })
    fireEvent.click(falseRadio)
    expect(falseRadio.getAttribute("aria-checked")).toBe("true")
    expect(screen.getByText("Đã chọn: FALSE")).toBeTruthy()

    const notGivenRadio = screen.getByRole("radio", { name: "NOT GIVEN" })
    fireEvent.click(notGivenRadio)
    expect(notGivenRadio.getAttribute("aria-checked")).toBe("true")
    expect(screen.getByText("Đã chọn: NOT GIVEN")).toBeTruthy()

    // Switch through palette questions 4 and 5: never render inverted range, map to distinct questions
    expect(screen.getByText("Câu 1 / 5 · True / False / Not Given")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Câu 4" }))
    expect(screen.getByText("Câu 4 / 5 · True / False / Not Given")).toBeTruthy()
    expect(screen.queryByText(/Câu hỏi [45]–3/)).toBeNull()
    expect(screen.getByText(/4\. Underwater hydrophone arrays/)).toBeTruthy()
    expect(screen.getByText("Chưa chọn")).toBeTruthy()

    fireEvent.click(screen.getByRole("radio", { name: "TRUE" }))
    expect(screen.getByText("Đã chọn: TRUE")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Câu 5" }))
    expect(screen.getByText("Câu 5 / 5 · True / False / Not Given")).toBeTruthy()
    expect(screen.queryByText(/Câu hỏi [45]–3/)).toBeNull()
    expect(screen.getByText(/5\. Marine biologists agree/)).toBeTruthy()

    // Switch to Writing tab and type to verify live tabular-nums word counter
    fireEvent.click(writingTab)
    expect(writingTab.getAttribute("aria-selected")).toBe("true")

    const textarea = screen.getByLabelText(/Bài viết của bạn/i) as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: "One two three four five six" } })
    expect(screen.getByTestId("landing-word-count").textContent).toBe("6 / 250 từ")

    // Verify no rounded-2xl/rounded-3xl bloat and no "Band TB" abbreviation
    expect(container.innerHTML).not.toMatch(/rounded-2xl|rounded-3xl/)
    expect(container.textContent).not.toContain("Band TB")
    expect(container.textContent).toContain("Band trung bình: 6.4")
  })
})
