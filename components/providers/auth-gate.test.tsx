import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import { AuthGate } from "./auth-gate"
import { useAuthStore } from "@/stores/auth.store"
import * as authSession from "@/lib/auth-session"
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
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("chuyển hướng admin sai role về /admin thay vì /teacher", async () => {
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
      expect(mockReplace).toHaveBeenCalledWith("/admin")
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

  it("chỉ gọi refresh đúng 1 lần khi SESSION_REPLACED với stale ielts_user và token hết hạn", async () => {
    const expiredToken = makeToken(-60, { role: "student" })
    sessionStorage.setItem("ielts_user", JSON.stringify(makeUser("student")))
    sessionStorage.setItem("ielts_access_token", expiredToken)
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: false,
    })
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    const forceLogoutSpy = vi
      .spyOn(authSession, "forceLogout")
      .mockImplementation(() => {
        useAuthStore.getState().logout()
      })

    let refreshCalls = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: false, error: { code: "SESSION_REPLACED" } }, 401)
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Protected Student</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(forceLogoutSpy).toHaveBeenCalledTimes(1)
    })
    expect(forceLogoutSpy).toHaveBeenCalledWith("session_replaced")
    // Cho phép mọi microtask/re-render lắng xuống rồi xác nhận không gọi refresh lần 2
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(refreshCalls).toBe(1)
    expect(screen.queryByText("Protected Student")).toBeNull()
  })

  it("chỉ gọi refresh đúng 1 lần khi NO_REFRESH_TOKEN với stale ielts_user và token hết hạn", async () => {
    const expiredToken = makeToken(-60, { role: "student" })
    sessionStorage.setItem("ielts_user", JSON.stringify(makeUser("student")))
    sessionStorage.setItem("ielts_access_token", expiredToken)
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: false,
    })
    mockPathname = "/student/classes"
    window.history.replaceState({}, "", "/student/classes")

    let refreshCalls = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: false, error: { code: "NO_REFRESH_TOKEN" } }, 401)
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Protected Student</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledTimes(1)
    })
    expect(mockReplace).toHaveBeenCalledWith(
      `/login?next=${encodeURIComponent("/student/classes")}`
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(refreshCalls).toBe(1)
  })

  it("chỉ gọi refresh đúng 1 lần khi getMeApi trả 401 và refresh thất bại với stale ielts_user", async () => {
    const validExpToken = makeToken(3600, { role: "student" })
    sessionStorage.setItem("ielts_user", JSON.stringify(makeUser("student")))
    sessionStorage.setItem("ielts_access_token", validExpToken)
    // isAuthenticated=false khiến AuthGate gọi getMeApi để xác thực lại user
    useAuthStore.setState({
      user: makeUser("student"),
      accessToken: validExpToken,
      isAuthenticated: false,
      isHydrated: true,
    })
    mockPathname = "/student/exams"
    window.history.replaceState({}, "", "/student/exams")

    vi.spyOn(authSession, "forceLogout").mockImplementation(() => {
      useAuthStore.getState().logout()
    })

    let refreshCalls = 0
    let meCalls = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        return jsonResponse({ success: false, error: { code: "TOKEN_EXPIRED" } }, 401)
      }
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: false, error: { code: "NO_REFRESH_TOKEN" } }, 401)
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Protected Student</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledTimes(1)
    })
    expect(mockReplace).toHaveBeenCalledWith(
      `/login?next=${encodeURIComponent("/student/exams")}`
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(meCalls).toBe(1)
    expect(refreshCalls).toBe(1)
  })

  it("StrictMode với user === null và accessToken hợp lệ chỉ gọi /api/users/me và /api/auth/refresh 1 lần khi 401 NO_REFRESH_TOKEN", async () => {
    const validExpToken = makeToken(3600, { jti: "strict-null-user-401", role: "student" })
    useAuthStore.setState({
      user: null,
      accessToken: validExpToken,
      isAuthenticated: false,
      isHydrated: true,
    })
    mockPathname = "/student/exams"
    window.history.replaceState({}, "", "/student/exams")

    vi.spyOn(authSession, "forceLogout").mockImplementation(() => {
      useAuthStore.getState().logout()
    })

    let meCalls = 0
    let refreshCalls = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return jsonResponse({ success: false, error: { code: "TOKEN_EXPIRED" } }, 401)
      }
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1
        return jsonResponse({ success: false, error: { code: "NO_REFRESH_TOKEN" } }, 401)
      }
      return jsonResponse({ success: false }, 404)
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <React.StrictMode>
        <AuthGate allowedRoles={["student"]}>
          <div>Protected Student</div>
        </AuthGate>
      </React.StrictMode>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledTimes(1)
    })
    expect(mockReplace).toHaveBeenCalledWith(
      `/login?next=${encodeURIComponent("/student/exams")}`
    )
    await new Promise((resolve) => setTimeout(resolve, 25))
    expect(meCalls).toBe(1)
    expect(refreshCalls).toBe(1)
  })

  it("StrictMode với user === null và accessToken hợp lệ chỉ gọi /api/users/me 1 lần và setAuth thành công", async () => {
    const validToken = makeToken(3600, { jti: "strict-null-user-ok", role: "student" })
    useAuthStore.setState({
      user: null,
      accessToken: validToken,
      isAuthenticated: false,
      isHydrated: true,
    })
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    let meCalls = 0
    let refreshCalls = 0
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
      <React.StrictMode>
        <AuthGate allowedRoles={["student"]}>
          <div>StrictMode Null User Ready</div>
        </AuthGate>
      </React.StrictMode>
    )

    expect(await screen.findByText("StrictMode Null User Ready")).toBeTruthy()
    expect(meCalls).toBe(1)
    expect(refreshCalls).toBe(0)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(useAuthStore.getState().user?.id).toBe("user-student")
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("không xóa phiên mới khi getMeApi cũ đang chờ bị reject sau setAuth(userB, tokenB)", async () => {
    const tokenA = makeToken(3600, { jti: "token-A", role: "student" })
    const tokenB = makeToken(3600, { jti: "token-B", role: "student" })
    const userB: User = {
      id: "user-B",
      email: "userb@test.com",
      fullName: "User B",
      role: "student",
      status: "active",
    }

    useAuthStore.setState({
      user: null,
      accessToken: tokenA,
      isAuthenticated: false,
      isHydrated: true,
    })
    mockPathname = "/student"
    window.history.replaceState({}, "", "/student")

    let rejectMe!: (reason?: unknown) => void
    let meCalls = 0
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.endsWith("/api/users/me")) {
        meCalls += 1
        return new Promise<Response>((_resolve, reject) => {
          rejectMe = reject
        })
      }
      return Promise.resolve(jsonResponse({ success: false }, 404))
    })
    vi.stubGlobal("fetch", fetchMock)

    render(
      <AuthGate allowedRoles={["student"]}>
        <div>Active Session Content</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(meCalls).toBe(1)
    })

    // Phiên mới đăng nhập thành công trước khi request /users/me cũ kịp thất bại
    await act(async () => {
      useAuthStore.getState().setAuth(userB, tokenB)
    })
    expect(await screen.findByText("Active Session Content")).toBeTruthy()

    // Request /users/me cũ bị reject sau khi userB đã đăng nhập
    await act(async () => {
      rejectMe(new Error("Stale request failed"))
      await new Promise((resolve) => setTimeout(resolve, 25))
    })

    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(useAuthStore.getState().user?.id).toBe("user-B")
    expect(useAuthStore.getState().accessToken).toBe(tokenB)
    expect(screen.getByText("Active Session Content")).toBeTruthy()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("không render children trước khi accessToken được hydrate từ sessionStorage vào store", async () => {
    const validToken = makeToken(3600, { jti: "hydrate-first", role: "student" })
    const student = makeUser("student")
    sessionStorage.setItem("ielts_access_token", validToken)
    sessionStorage.setItem("ielts_user", JSON.stringify(student))
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: false,
    })

    const observedTokensOnMount: Array<string | null> = []
    function ChildProbe() {
      React.useEffect(() => {
        observedTokensOnMount.push(useAuthStore.getState().accessToken)
      }, [])
      return <div>Hydrated Child</div>
    }

    render(
      <AuthGate allowedRoles={["student"]}>
        <ChildProbe />
      </AuthGate>
    )

    expect(await screen.findByText("Hydrated Child")).toBeTruthy()
    expect(observedTokensOnMount).toEqual([validToken])
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("chuyển hướng tức thì giáo viên chế độ grader khỏi các route cấm về /teacher/submissions trước khi render children", async () => {
    const tokenWithFullClaim = makeToken(3600, { role: "teacher", tm: "full" })
    const graderUser: User = {
      ...makeUser("teacher"),
      teacherProfile: {
        mode: "grader",
        assignedClassIds: ["c1"],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      },
    }
    useAuthStore.getState().setAuth(graderUser, tokenWithFullClaim)

    for (const forbiddenPath of [
      "/teacher",
      "/teacher/materials/exams",
      "/teacher/exams/ex-1",
      "/teacher/questions",
      "/teacher/collections/col-1",
      "/teacher/media",
      "/teacher/practices",
      "/teacher/analytics",
      "/teacher/courses/c-1/preview",
      "/teacher/classes/c1/reports",
    ]) {
      mockReplace.mockReset()
      mockPathname = forbiddenPath
      window.history.replaceState({}, "", forbiddenPath)

      const { unmount } = render(
        <AuthGate allowedRoles={["teacher", "admin"]}>
          <div>Forbidden Teacher Content</div>
        </AuthGate>
      )

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith("/teacher/submissions")
      })
      expect(screen.queryByText("Forbidden Teacher Content")).toBeNull()
      unmount()
    }
  })

  it("chuyển hướng ngay sau getMeApi nếu JWT cũ chưa đổi tm nhưng profile mới là grader", async () => {
    const tokenWithFullClaim = makeToken(3600, { role: "teacher", tm: "full" })
    useAuthStore.getState().setAccessToken(tokenWithFullClaim)
    mockPathname = "/teacher/materials/exams"
    window.history.replaceState({}, "", "/teacher/materials/exams")

    const graderUser: User = {
      ...makeUser("teacher"),
      teacherProfile: {
        mode: "grader",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: false,
      },
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ success: true, data: graderUser }))
    )

    render(
      <AuthGate allowedRoles={["teacher", "admin"]}>
        <div>Materials Page</div>
      </AuthGate>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/teacher/submissions")
    })
    expect(screen.queryByText("Materials Page")).toBeNull()
  })

  it("cho phép grader truy cập /teacher/submissions, /teacher/grading/*, /teacher/classes, /teacher/students", async () => {
    const token = makeToken(3600, { role: "teacher", tm: "grader" })
    const graderUser: User = {
      ...makeUser("teacher"),
      teacherProfile: {
        mode: "grader",
        assignedClassIds: ["c1"],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      },
    }
    useAuthStore.getState().setAuth(graderUser, token)

    for (const allowedPath of [
      "/teacher/submissions",
      "/teacher/grading/att-1",
      "/teacher/classes",
      "/teacher/classes/c1",
      "/teacher/students",
    ]) {
      mockReplace.mockReset()
      mockPathname = allowedPath
      window.history.replaceState({}, "", allowedPath)

      const { unmount } = render(
        <AuthGate allowedRoles={["teacher", "admin"]}>
          <div>Grader Allowed Content</div>
        </AuthGate>
      )

      expect(await screen.findByText("Grader Allowed Content")).toBeTruthy()
      expect(mockReplace).not.toHaveBeenCalled()
      unmount()
    }
  })
})
