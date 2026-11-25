import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { AuthGate } from "./auth-gate"
import { useAuthStore } from "@/stores/auth.store"
import type { User } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockRouter = { replace: mockReplace }
let mockPathname = "/teacher/analytics"

vi.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPathname,
}))

function makeToken(
  expOffsetSeconds = 3600,
  extraClaims: Record<string, unknown> = {}
): string {
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
      ...extraClaims,
    })
  )
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
  return `header.${payload}.signature`
}

function makeUser(role: User["role"]): User {
  return {
    id: `user-${role}`,
    email: `${role}@test.com`,
    fullName: `User ${role}`,
    role,
    status: "active",
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("AuthGate", () => {
  beforeEach(() => {
    mockReplace.mockReset()
    mockPathname = "/teacher/analytics"
    useAuthStore.getState().logout()
    sessionStorage.clear()
    vi.clearAllMocks()
    window.history.replaceState({}, "", "/teacher/analytics?tab=class&id=c1")
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("chuyển hướng admin sai role về /admin/users thay vì /teacher", async () => {
    const token = makeToken(3600, { role: "admin" })
    useAuthStore.getState().setAuth(makeUser("admin"), token)
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["teacher"]}>
        <div>Protected Teacher</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/admin/users")
    })
    expect(screen.queryByText("Protected Teacher")).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("bảo toàn window.location.search trong ?next= khi chưa đăng nhập", async () => {
    useAuthStore.getState().setHydrated(true)
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        return jsonResponse({ success: false, error: { code: "NO_REFRESH_TOKEN" } }, 401)
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["teacher"]}>
        <div>Protected Teacher</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent("/teacher/analytics?tab=class&id=c1")}`
      )
    })
  })

  it("cho phép truy cập khi refresh thành công và getMeApi khớp allowedRoles", async () => {
    const token = makeToken(3600, { role: "student" })
    useAuthStore.getState().setHydrated(true)
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        return jsonResponse({ success: true, data: { accessToken: token } })
      }
      if (url.endsWith("/api/users/me")) {
        return jsonResponse({ success: true, data: makeUser("student") })
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Student Area</div>
      </AuthGate>
    )

    expect(await screen.findByText("Student Area")).toBeTruthy()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("fresh tab chỉ gọi refresh và /api/users/me đúng 1 lần khi backend xoay vòng JWT", async () => {
    useAuthStore.getState().logout()
    useAuthStore.getState().setHydrated(false)
    mockPathname = "/student/dashboard"
    window.history.replaceState({}, "", "/student/dashboard")

    let refreshCalls = 0
    let meCalls = 0
    const issuedTokens: string[] = []
    const meHeaders: string[] = []

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        const rotatingToken = makeToken(3600, {
          jti: `rot-${refreshCalls}`,
          role: "student",
        })
        issuedTokens.push(rotatingToken)
        return jsonResponse({ success: true, data: { accessToken: rotatingToken } })
      }
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        const headers = init?.headers as Record<string, string> | undefined
        if (headers?.Authorization) {
          meHeaders.push(headers.Authorization)
        }
        await new Promise((resolve) => setTimeout(resolve, 15))
        return jsonResponse({
          success: true,
          data: {
            id: "u1",
            email: "u1@test.com",
            fullName: "Student One",
            role: "student",
            status: "active",
          },
        })
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    const { rerender } = render(
      <AuthGate allowedRoles={["student"]}>
        <div>Fresh Tab Student Ready</div>
      </AuthGate>
    )

    expect(await screen.findByText("Fresh Tab Student Ready")).toBeTruthy()
    expect(refreshCalls).toBe(1)
    expect(meCalls).toBe(1)
    expect(meHeaders).toEqual([`Bearer ${issuedTokens[0]}`])
    expect(useAuthStore.getState().accessToken).toBe(issuedTokens[0])
    expect(useAuthStore.getState().user?.id).toBe("u1")
    expect(mockReplace).not.toHaveBeenCalled()

    // Inline array literal mới trên lần re-render không được kích hoạt lại bootstrap/refresh
    rerender(
      <AuthGate allowedRoles={["student"]}>
        <div>Fresh Tab Student Ready</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(screen.getByText("Fresh Tab Student Ready")).toBeTruthy()
    })
    expect(refreshCalls).toBe(1)
    expect(meCalls).toBe(1)
  })

  it("bỏ qua refresh và gọi thẳng /api/users/me khi accessToken hợp lệ đã có trong store nhưng user === null", async () => {
    const validToken = makeToken(3600, { jti: "store-valid", role: "student" })
    useAuthStore.getState().setAccessToken(validToken)
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    let refreshCalls = 0
    let meCalls = 0

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: true, data: { accessToken: validToken } })
      }
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return jsonResponse({ success: true, data: makeUser("student") })
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Store Token Ready</div>
      </AuthGate>
    )

    expect(await screen.findByText("Store Token Ready")).toBeTruthy()
    expect(refreshCalls).toBe(0)
    expect(meCalls).toBe(1)
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("bỏ qua refresh và gọi thẳng /api/users/me khi accessToken hợp lệ có trong sessionStorage nhưng user === null", async () => {
    const validToken = makeToken(3600, { jti: "storage-valid", role: "student" })
    sessionStorage.setItem("ielts_access_token", validToken)
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: false,
    })
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    let refreshCalls = 0
    let meCalls = 0
    const meHeaders: string[] = []

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: true, data: { accessToken: validToken } })
      }
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        const headers = init?.headers as Record<string, string> | undefined
        if (headers?.Authorization) {
          meHeaders.push(headers.Authorization)
        }
        return jsonResponse({ success: true, data: makeUser("student") })
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>SessionStorage Token Ready</div>
      </AuthGate>
    )

    expect(await screen.findByText("SessionStorage Token Ready")).toBeTruthy()
    expect(refreshCalls).toBe(0)
    expect(meCalls).toBe(1)
    expect(meHeaders).toEqual([`Bearer ${validToken}`])
  })

  it("chỉ gửi 1 refresh dưới React.StrictMode khi mở tab mới", async () => {
    useAuthStore.getState().logout()
    useAuthStore.getState().setHydrated(false)
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    let refreshCalls = 0
    let meCalls = 0

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return jsonResponse({
          success: true,
          data: {
            accessToken: makeToken(3600, { jti: `strict-${refreshCalls}`, role: "student" }),
          },
        })
      }
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        return jsonResponse({ success: true, data: makeUser("student") })
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <React.StrictMode>
        <AuthGate allowedRoles={["student"]}>
          <div>StrictMode Ready</div>
        </AuthGate>
      </React.StrictMode>
    )

    expect(await screen.findByText("StrictMode Ready")).toBeTruthy()
    expect(refreshCalls).toBe(1)
    expect(meCalls).toBe(1)
  })
})
