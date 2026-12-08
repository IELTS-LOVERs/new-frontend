"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuthStore, initAuthFromStorage } from "@/stores/auth.store"
import { getMeApi, refreshAccessTokenApi } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { forceLogout, decodeJwtExpMs } from "@/lib/auth-session"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import { Skeleton } from "@/components/ui/skeleton"
import type { User, UserRole } from "@/lib/api/types"

interface AuthGateProps {
  children: React.ReactNode
  allowedRoles: UserRole[]
}

function isJwtExpired(token: string): boolean {
  const expMs = decodeJwtExpMs(token)
  return expMs !== null && expMs <= Date.now()
}

function isGraderForbiddenTeacherPath(pathname: string): boolean {
  const path = pathname.split("?")[0]
  if (path === "/teacher" || path === "/teacher/") return true
  const forbiddenPrefixes = [
    "/teacher/materials",
    "/teacher/exams",
    "/teacher/questions",
    "/teacher/collections",
    "/teacher/media",
    "/teacher/practices",
    "/teacher/analytics",
    "/teacher/assignments",
    "/teacher/placement",
    "/teacher/courses",
  ]
  if (forbiddenPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return true
  }
  return /^\/teacher\/classes\/[^/]+\/reports(?:\/|$)/.test(path)
}

function isGraderOnForbiddenRoute(
  user: User | null | undefined,
  pathname: string | null | undefined
): boolean {
  return Boolean(
    user &&
      user.role === "teacher" &&
      user.teacherProfile?.mode === "grader" &&
      pathname &&
      isGraderForbiddenTeacherPath(pathname)
  )
}

/**
 * AuthGate client-side:
 * 1. Hydrate token từ sessionStorage
 * 2. Nếu chưa có user hoặc token đã hết hạn: gọi refresh (cookie) → GET /users/me
 * 3. Tự động chạy background timer để gia hạn token trước khi hết hạn
 * 4. Nếu không có session: redirect /login?next=<path>
 * 5. Nếu sai role: redirect về trang gốc của role
 */
export function AuthGate({ children, allowedRoles }: AuthGateProps) {
  const router = useRouter()
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isHydrated = useAuthStore((s) => s.isHydrated)
  const setAuth = useAuthStore((s) => s.setAuth)
  const logout = useAuthStore((s) => s.logout)

  // Ổn định tham chiếu allowedRoles để array literal từ layout không làm restart bootstrap
  const allowedRolesKey = allowedRoles.join(",")
  const stableAllowedRoles = React.useMemo(
    () => allowedRolesKey.split(",").filter(Boolean) as UserRole[],
    [allowedRolesKey]
  )

  const hasRedirectedRef = React.useRef(false)
  const isMountedRef = React.useRef(true)
  const meAttemptTokenRef = React.useRef<string | null>(null)
  const bootstrapAttemptIdRef = React.useRef(0)
  const inFlightMeRef = React.useRef<{ token: string; promise: Promise<User> } | null>(null)

  React.useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const [status, setStatus] = React.useState<"checking" | "ready" | "redirecting">(() => {
    if (typeof window === "undefined") return "checking"
    const currentStore = useAuthStore.getState()
    if (currentStore.isAuthenticated && currentStore.user && currentStore.accessToken) {
      if (
        !isJwtExpired(currentStore.accessToken) &&
        allowedRoles.includes(currentStore.user.role) &&
        !isGraderOnForbiddenRoute(currentStore.user, pathname)
      ) {
        return "ready"
      }
    }
    return "checking"
  })

  // ─── Proactive silent auto-refresh timer ───
  React.useEffect(() => {
    if (!isAuthenticated || !accessToken) return

    const expMs = decodeJwtExpMs(accessToken)
    const now = Date.now()
    // Gia hạn ngầm trước khi token hết hạn 2 phút (tối thiểu 10s, tối đa 10 phút)
    const msUntilRefresh = expMs
      ? Math.max(Math.min(expMs - now - 2 * 60 * 1000, 10 * 60 * 1000), 10 * 1000)
      : 10 * 60 * 1000

    const timer = setTimeout(async () => {
      try {
        const result = await refreshAccessTokenApi()
        if (
          !result.token &&
          (result.errorCode === "SESSION_REPLACED" || result.errorCode === "TOKEN_REVOKED")
        ) {
          hasRedirectedRef.current = true
          setStatus("redirecting")
          forceLogout(
            result.errorCode === "TOKEN_REVOKED" ? "token_revoked" : "session_replaced"
          )
        }
      } catch (err) {
        // Bỏ qua lỗi ngầm (mạng/5xx), client.ts sẽ thử lại khi cần
        console.warn("Gia hạn phiên ngầm thất bại", err)
      }
    }, msUntilRefresh)

    return () => clearTimeout(timer)
  }, [isAuthenticated, accessToken])

  React.useEffect(() => {
    if (
      isAuthenticated &&
      user &&
      accessToken &&
      !isJwtExpired(accessToken) &&
      stableAllowedRoles.includes(user.role) &&
      !isGraderOnForbiddenRoute(user, pathname)
    ) {
      hasRedirectedRef.current = false
    }
  }, [isAuthenticated, user, accessToken, stableAllowedRoles, pathname])

  React.useEffect(() => {
    if (typeof window === "undefined") return
    if (hasRedirectedRef.current) return
    if (
      meAttemptTokenRef.current !== null &&
      !useAuthStore.getState().accessToken &&
      !useAuthStore.getState().user
    ) {
      return
    }

    if (!isHydrated) {
      initAuthFromStorage()
      return
    }

    let cancelled = false
    const attemptId = ++bootstrapAttemptIdRef.current

    function redirectToLogin() {
      if (!isMountedRef.current || hasRedirectedRef.current) return
      hasRedirectedRef.current = true
      setStatus("redirecting")
      const fullPath =
        pathname && pathname !== "/"
          ? `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`
          : ""
      const next = fullPath ? `?next=${encodeURIComponent(fullPath)}` : ""
      router.replace(`/login${next}`)
    }

    function redirectToRoleHome(role: UserRole) {
      if (!isMountedRef.current || hasRedirectedRef.current) return
      hasRedirectedRef.current = true
      setStatus("redirecting")
      const dest = getDefaultDashboardForRole(role)
      router.replace(dest)
    }

    function redirectGraderToSubmissions() {
      if (!isMountedRef.current || hasRedirectedRef.current) return
      hasRedirectedRef.current = true
      setStatus("redirecting")
      router.replace("/teacher/submissions")
    }

    async function bootstrap() {
      // Đọc trực tiếp từ store để cập nhật setAccessToken trong refreshAccessTokenSingleFlight
      // không hủy ngang getMeApi() đang chờ phản hồi.
      const storeState = useAuthStore.getState()
      const currentUser = storeState.user
      const initialUser = currentUser
      const currentToken = storeState.accessToken

      // Đã có user + token VÀ token chưa hết hạn → kiểm tra role
      if (storeState.isAuthenticated && currentUser && currentToken && !isJwtExpired(currentToken)) {
        if (!stableAllowedRoles.includes(currentUser.role)) {
          redirectToRoleHome(currentUser.role)
          return
        }
        if (isGraderOnForbiddenRoute(currentUser, pathname)) {
          redirectGraderToSubmissions()
          return
        }
        if (!cancelled) setStatus("ready")
        return
      }

      // Nếu đã có accessToken hợp lệ trong store hoặc sessionStorage (khi user === null),
      // bỏ qua refreshAccessTokenApi() và gọi thẳng getMeApi().
      let validToken: string | null =
        currentToken && !isJwtExpired(currentToken) ? currentToken : null

      if (!validToken && !currentToken) {
        try {
          const storedToken = sessionStorage.getItem("ielts_access_token")
          if (storedToken && !isJwtExpired(storedToken)) {
            validToken = storedToken
            storeState.setAccessToken(storedToken)
          }
        } catch (err) {
          console.warn("Không thể đọc accessToken từ sessionStorage", err)
        }
      }

      if (!validToken) {
        const refreshResult = await refreshAccessTokenApi()
        if (cancelled || attemptId !== bootstrapAttemptIdRef.current) return
        const postRefreshStore = useAuthStore.getState()
        if (
          postRefreshStore.isAuthenticated &&
          postRefreshStore.user !== null &&
          postRefreshStore.accessToken !== null &&
          postRefreshStore.user !== initialUser
        ) {
          return
        }

        if (!refreshResult.token) {
          if (
            refreshResult.errorCode === "SESSION_REPLACED" ||
            refreshResult.errorCode === "TOKEN_REVOKED"
          ) {
            hasRedirectedRef.current = true
            setStatus("redirecting")
            forceLogout(
              refreshResult.errorCode === "TOKEN_REVOKED" ? "token_revoked" : "session_replaced"
            )
            return
          }
          logout()
          redirectToLogin()
          return
        }

        validToken = refreshResult.token
      }

      let mePromise: Promise<User>
      const existingInFlight = inFlightMeRef.current
      if (existingInFlight && existingInFlight.token === validToken) {
        mePromise = existingInFlight.promise
      } else {
        const createdPromise = getMeApi().finally(() => {
          if (inFlightMeRef.current?.promise === createdPromise) {
            inFlightMeRef.current = null
          }
        })
        inFlightMeRef.current = { token: validToken, promise: createdPromise }
        mePromise = createdPromise
      }

      try {
        meAttemptTokenRef.current = validToken
        const me = await mePromise
        if (meAttemptTokenRef.current === validToken) {
          meAttemptTokenRef.current = null
        }
        if (cancelled || attemptId !== bootstrapAttemptIdRef.current) return
        const latestStore = useAuthStore.getState()
        if (
          latestStore.isAuthenticated &&
          latestStore.user !== null &&
          latestStore.accessToken !== null &&
          latestStore.user !== initialUser
        ) {
          return
        }
        const resolvedToken = latestStore.accessToken ?? validToken
        setAuth(me, resolvedToken)
        if (!stableAllowedRoles.includes(me.role)) {
          redirectToRoleHome(me.role)
          return
        }
        if (isGraderOnForbiddenRoute(me, pathname)) {
          redirectGraderToSubmissions()
          return
        }
        if (!cancelled) setStatus("ready")
      } catch (err) {
        if (meAttemptTokenRef.current === validToken) {
          meAttemptTokenRef.current = null
        }
        const latestStore = useAuthStore.getState()
        const hasNewSession =
          latestStore.isAuthenticated &&
          latestStore.user !== null &&
          latestStore.accessToken !== null &&
          latestStore.user !== initialUser
        if (
          !isMountedRef.current ||
          hasRedirectedRef.current ||
          attemptId !== bootstrapAttemptIdRef.current ||
          hasNewSession
        ) {
          return
        }
        if (
          err instanceof ApiError &&
          (err.code === "SESSION_REPLACED" || err.code === "TOKEN_REVOKED")
        ) {
          // forceLogout đã được gọi từ api client.
          hasRedirectedRef.current = true
          setStatus("redirecting")
          return
        }
        if (err instanceof ApiError && err.status === 401) {
          logout()
          redirectToLogin()
        } else {
          // Lỗi mạng/500 — đăng xuất và đưa về login an toàn
          logout()
          redirectToLogin()
        }
      }
    }

    bootstrap()

    return () => {
      cancelled = true
    }
  }, [isHydrated, user, stableAllowedRoles, pathname, router, setAuth, logout])

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-5/6" />
          <Skeleton className="h-6 w-4/6" />
        </div>
      </div>
    )
  }

  if (status === "redirecting" || isGraderOnForbiddenRoute(user, pathname)) {
    return null
  }

  return <>{children}</>
}
