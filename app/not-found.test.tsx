import * as React from "react"
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import NotFoundPage from "./not-found"
import { useAuthStore } from "@/stores/auth.store"
import type { User } from "@/lib/api/types"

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

function makeUser(role: User["role"]): User {
  return {
    id: `u-${role}`,
    fullName: "Người dùng",
    email: `${role}@ieltslovers.local`,
    role,
    status: "active",
    accountTier: "free",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

beforeEach(() => {
  useAuthStore.getState().logout()
})

afterEach(() => {
  cleanup()
})

describe("NotFoundPage", () => {
  it("renders Vietnamese 404 copy and guest CTAs when logged out", () => {
    render(<NotFoundPage />)

    expect(screen.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeTruthy()
    expect(screen.getByText("Mã lỗi 404")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Về trang chủ" }).getAttribute("href")).toBe("/")
    expect(screen.getByRole("link", { name: "Đăng nhập" }).getAttribute("href")).toBe("/login")
  })

  it("points primary CTA to role-appropriate dashboard when authenticated", () => {
    act(() => {
      useAuthStore.getState().setAuth(makeUser("student"), "tok-s")
    })
    const { rerender } = render(<NotFoundPage />)
    expect(screen.getByRole("link", { name: "Về bảng điều khiển" }).getAttribute("href")).toBe(
      "/student"
    )

    act(() => {
      useAuthStore.getState().setAuth(makeUser("teacher"), "tok-t")
    })
    rerender(<NotFoundPage />)
    expect(screen.getByRole("link", { name: "Về bảng điều khiển" }).getAttribute("href")).toBe(
      "/teacher"
    )

    act(() => {
      useAuthStore.getState().setAuth(makeUser("admin"), "tok-a")
    })
    rerender(<NotFoundPage />)
    expect(screen.getByRole("link", { name: "Về bảng điều khiển" }).getAttribute("href")).toBe(
      "/admin"
    )
  })
})
