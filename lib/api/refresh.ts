import { useAuthStore } from "@/stores/auth.store"

export interface RefreshAccessTokenResult {
  token: string | null
  errorCode?: string
}

const REFRESH_TIMEOUT_MS = 15_000

let inFlightRefreshPromise: Promise<RefreshAccessTokenResult> | null = null

/**
 * Single-flight refresh lock shared across `apiClient` (401 retry) and
 * `AuthGate` (mount bootstrap + proactive timer) so concurrent triggers in
 * the same tab send at most one `POST /api/auth/refresh` request.
 */
export function refreshAccessTokenSingleFlight(): Promise<RefreshAccessTokenResult> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise
  }

  inFlightRefreshPromise = (async () => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), REFRESH_TIMEOUT_MS)

    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: controller.signal,
      })

      if (!res.ok) {
        let errorCode: string | undefined
        try {
          const json = (await res.json()) as { error?: { code?: string } }
          errorCode = json?.error?.code
        } catch (parseErr) {
          console.warn("Không thể đọc mã lỗi từ phản hồi làm mới phiên", parseErr)
        }
        return { token: null, errorCode }
      }

      const json = (await res.json()) as {
        success?: boolean
        data?: { accessToken?: string }
      }
      if (json?.success && json?.data?.accessToken) {
        const token = json.data.accessToken
        useAuthStore.getState().setAccessToken(token)
        return { token }
      }
      return { token: null }
    } catch (err) {
      console.warn("Không thể làm mới phiên đăng nhập", err)
      return { token: null }
    } finally {
      clearTimeout(timeoutId)
      inFlightRefreshPromise = null
    }
  })()

  return inFlightRefreshPromise
}
