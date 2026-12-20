import { useAuthStore } from "@/stores/auth.store"
import { forceLogout, type ForcedLogoutReason } from "@/lib/auth-session"
import { refreshAccessTokenSingleFlight } from "./refresh"
import { formatApiError, formatHttpStatusError } from "./error-messages"
import type { User } from "./types"

const ME_PATH = "/api/users/me"
let teacherModeSync: { userId: string; task: Promise<void> } | null = null

function syncTeacherMode(userId?: string) {
  const user = useAuthStore.getState().user
  if (user?.role !== "teacher" || user.id !== userId || user.teacherProfile?.mode === "grader") {
    return
  }
  if (teacherModeSync?.userId === user.id) return

  const task = (async () => {
    const { token } = await refreshAccessTokenSingleFlight()
    if (useAuthStore.getState().user?.id !== user.id) return
    // The profile endpoint remains available to teachers in either mode.
    const { data: me } = await apiClient<User>(ME_PATH)
    const current = useAuthStore.getState()
    if (current.user?.id === user.id && (!token || current.accessToken === token)) {
      current.setUser(me)
    }
  })()
    .catch(() => {
      // Preserve the original permission error if the background sync fails.
    })
    .finally(() => {
      if (teacherModeSync?.task === task) teacherModeSync = null
    })
  teacherModeSync = { userId: user.id, task }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: unknown = null
  ) {
    super(message)
    this.name = "ApiError"
  }
}

function toForcedLogoutReason(...codes: Array<string | undefined>): ForcedLogoutReason {
  if (codes.includes("SESSION_REPLACED")) return "session_replaced"
  if (codes.includes("TOKEN_REVOKED")) return "token_revoked"
  return "session_expired"
}

function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return true
  if (
    typeof DOMException !== "undefined" &&
    error instanceof DOMException &&
    error.name === "AbortError"
  ) {
    return true
  }
  return false
}

async function readErrorCode(res: Response): Promise<string | undefined> {
  try {
    const json = await res.clone().json()
    return json?.error?.code as string | undefined
  } catch {
    return undefined
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number
  skipAuth?: boolean
  /**
   * FIX-06: when true, pass `keepalive` to fetch so the request survives page
   * unload (used by the autosave flush on `pagehide`). Unlike `sendBeacon` this
   * still carries the Authorization header. Payloads must stay under ~64KB.
   */
  keepalive?: boolean
}

export async function apiClient<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta?: unknown }> {
  const {
    timeoutMs = 15000,
    skipAuth = false,
    headers = {},
    signal: externalSignal,
    ...rest
  } = options

  const controller = new AbortController()
  let didTimeout = false
  const timeoutId = setTimeout(() => {
    didTimeout = true
    controller.abort()
  }, timeoutMs)

  let onExternalAbort: (() => void) | undefined
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason)
    } else {
      onExternalAbort = () => controller.abort(externalSignal.reason)
      externalSignal.addEventListener("abort", onExternalAbort, { once: true })
    }
  }

  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  }
  const requestUserId = skipAuth ? undefined : useAuthStore.getState().user?.id

  if (!skipAuth) {
    const token = useAuthStore.getState().accessToken
    if (token) {
      reqHeaders["Authorization"] = `Bearer ${token}`
    }
  }

  const normalizedUrl = path.startsWith("http") ? path : path.startsWith("/") ? path : `/${path}`

  try {
    let res = await fetch(normalizedUrl, {
      ...rest,
      headers: reqHeaders,
      signal: controller.signal,
      credentials: "include",
    })

    // If 401, attempt single-flight token refresh. Same-browser tabs share the
    // refresh cookie, so a tab holding an older access token recovers silently.
    if (res.status === 401 && !skipAuth && !path.includes("/auth/")) {
      const originalCode = await readErrorCode(res)
      const attempt = await refreshAccessTokenSingleFlight()
      if (attempt.token) {
        reqHeaders["Authorization"] = `Bearer ${attempt.token}`
        res = await fetch(normalizedUrl, {
          ...rest,
          headers: reqHeaders,
          signal: controller.signal,
          credentials: "include",
        })
      } else {
        forceLogout(toForcedLogoutReason(attempt.errorCode, originalCode))
        throw new ApiError(
          401,
          attempt.errorCode ?? originalCode ?? "UNAUTHORIZED",
          "Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại."
        )
      }
    }

    const contentType = res.headers.get("content-type") || ""
    if (!contentType.includes("application/json")) {
      if (!res.ok) {
        throw new ApiError(res.status, "HTTP_ERROR", formatHttpStatusError(res.status))
      }
      return { data: (await res.text()) as unknown as T }
    }

    let json: {
      success?: boolean
      data?: T
      meta?: unknown
      error?: { code?: string; message?: string; details?: unknown }
    }
    try {
      json = (await res.json()) as typeof json
    } catch {
      if (!res.ok) {
        throw new ApiError(res.status, "HTTP_ERROR", formatHttpStatusError(res.status))
      }
      throw new ApiError(
        res.status || 0,
        "INVALID_RESPONSE",
        formatApiError({ status: res.status || 0, code: "INVALID_RESPONSE" })
      )
    }

    if (!res.ok || json.success === false) {
      const err = json.error || {}
      const code = typeof err.code === "string" && err.code ? err.code : "UNKNOWN_ERROR"
      if (res.status === 403 && code === "TEACHER_MODE_FORBIDDEN" && normalizedUrl !== ME_PATH) {
        syncTeacherMode(requestUserId)
      }
      const message = formatApiError(
        {
          status: res.status,
          code,
          message: typeof err.message === "string" ? err.message : undefined,
        },
        formatHttpStatusError(res.status)
      )
      throw new ApiError(res.status, code, message, err.details)
    }

    return { data: json.data as T, meta: json.meta }
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (isAbortError(err)) {
      const code = didTimeout ? "REQUEST_TIMEOUT" : "ABORT_ERROR"
      throw new ApiError(0, code, formatApiError({ status: 0, code }))
    }
    if (err instanceof TypeError) {
      throw new ApiError(0, "NETWORK_ERROR", formatApiError({ status: 0, code: "NETWORK_ERROR" }))
    }
    throw new ApiError(0, "UNKNOWN_ERROR", formatApiError(err))
  } finally {
    clearTimeout(timeoutId)
    if (externalSignal && onExternalAbort) {
      externalSignal.removeEventListener("abort", onExternalAbort)
    }
  }
}

export async function downloadCsv(path: string, filename: string): Promise<void> {
  const token = useAuthStore.getState().accessToken
  const controller = new AbortController()
  let didTimeout = false
  const timeoutId = setTimeout(() => {
    didTimeout = true
    controller.abort()
  }, 30000)

  let res: Response
  try {
    res = await fetch(path, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
      signal: controller.signal,
    })
  } catch (err) {
    if (isAbortError(err)) {
      const code = didTimeout ? "REQUEST_TIMEOUT" : "ABORT_ERROR"
      throw new ApiError(0, code, formatApiError({ status: 0, code }))
    }
    if (err instanceof TypeError) {
      throw new ApiError(0, "NETWORK_ERROR", formatApiError({ status: 0, code: "NETWORK_ERROR" }))
    }
    throw new ApiError(0, "EXPORT_FAILED", formatApiError(err, "Không thể xuất tệp CSV. Vui lòng thử lại."))
  } finally {
    clearTimeout(timeoutId)
  }

  if (!res.ok) {
    let serverCode: string | undefined
    let serverMessage: string | undefined
    try {
      const contentType = res.headers.get("content-type") || ""
      if (contentType.includes("application/json")) {
        const json = (await res.json()) as { error?: { code?: string; message?: string } }
        if (json?.error?.code) serverCode = json.error.code
        if (json?.error?.message) serverMessage = json.error.message
      }
    } catch {
      // ignore parse failure on error body and fall back to status message
    }
    const statusMessage = formatHttpStatusError(res.status)
    throw new ApiError(
      res.status,
      serverCode ?? "EXPORT_FAILED",
      formatApiError({ status: res.status, code: serverCode, message: serverMessage }, statusMessage)
    )
  }

  const blob = await res.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}
