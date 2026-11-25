import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient, ApiError } from "./client"
import { refreshAccessTokenApi } from "./auth"
import { useAuthStore } from "@/stores/auth.store"
import * as authSession from "@/lib/auth-session"

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("refreshAccessTokenSingleFlight", () => {
  beforeEach(() => {
    vi.spyOn(authSession, "forceLogout").mockImplementation(() => {})
    useAuthStore.getState().logout()
    useAuthStore.getState().setAccessToken("expired-token")
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("gửi duy nhất 1 request POST /api/auth/refresh khi apiClient 401 và refreshAccessTokenApi chạy song song", async () => {
    let resolveRefresh: ((res: Response) => void) | undefined
    let refreshCalls = 0
    let meCalls = 0

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url === "/api/auth/refresh") {
        refreshCalls += 1
        return new Promise<Response>((resolve) => {
          resolveRefresh = resolve
        })
      }
      if (url === "/api/users/me") {
        meCalls += 1
        const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization
        if (meCalls === 1 || authHeader === "Bearer expired-token") {
          return Promise.resolve(
            makeJsonResponse({ success: false, error: { code: "TOKEN_EXPIRED" } }, 401)
          )
        }
        return Promise.resolve(
          makeJsonResponse({ success: true, data: { id: "u1", fullName: "Student" } }, 200)
        )
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    vi.stubGlobal("fetch", fetchMock)

    const mePromise = apiClient<{ id: string; fullName: string }>("/api/users/me")
    await vi.waitFor(() => {
      expect(refreshCalls).toBe(1)
    })

    const authGateRefreshPromise = refreshAccessTokenApi()
    expect(refreshCalls).toBe(1)

    resolveRefresh?.(
      makeJsonResponse({ success: true, data: { accessToken: "fresh-token" } }, 200)
    )

    const [meResult, refreshResult] = await Promise.all([mePromise, authGateRefreshPromise])

    expect(refreshCalls).toBe(1)
    expect(refreshResult).toEqual({ token: "fresh-token" })
    expect(meResult.data).toEqual({ id: "u1", fullName: "Student" })
    expect(useAuthStore.getState().accessToken).toBe("fresh-token")
  })

  it("gọi forceLogout với SESSION_REPLACED và giải phóng lock để lần sau chạy lại được", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeJsonResponse({ success: false, error: { code: "TOKEN_EXPIRED" } }, 401)
      )
      .mockResolvedValueOnce(
        makeJsonResponse({ success: false, error: { code: "SESSION_REPLACED" } }, 401)
      )
      .mockResolvedValueOnce(
        makeJsonResponse({ success: true, data: { accessToken: "recovered-token" } }, 200)
      )

    vi.stubGlobal("fetch", fetchMock)

    await expect(apiClient("/api/users/me")).rejects.toBeInstanceOf(ApiError)
    expect(authSession.forceLogout).toHaveBeenCalledWith("session_replaced")

    // Lock đã được giải phóng trong finally nên lần gọi kế tiếp vẫn thực hiện fetch mới
    const second = await refreshAccessTokenApi()
    expect(second).toEqual({ token: "recovered-token" })
  })

  it("trả TOKEN_REVOKED và gọi forceLogout với token_revoked", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeJsonResponse({ success: false, error: { code: "TOKEN_EXPIRED" } }, 401)
      )
      .mockResolvedValueOnce(
        makeJsonResponse({ success: false, error: { code: "TOKEN_REVOKED" } }, 401)
      )

    vi.stubGlobal("fetch", fetchMock)

    await expect(apiClient("/api/users/me")).rejects.toMatchObject({
      status: 401,
      code: "TOKEN_REVOKED",
    })
    expect(authSession.forceLogout).toHaveBeenCalledWith("token_revoked")
  })
})
