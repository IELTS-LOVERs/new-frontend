import { NextResponse, type NextRequest } from "next/server"
import {
  decodeBase64Url,
  getDefaultDashboardForRole,
  sanitizeRedirectPath,
} from "@/lib/redirect-utils"

type UserRole = "student" | "teacher" | "admin"
type TeacherMode = "full" | "grader"

interface DecodedJwt {
  id?: string
  role?: string
  tm?: unknown
  email?: string
  exp?: unknown
}

function isUserRole(value: unknown): value is UserRole {
  return value === "student" || value === "teacher" || value === "admin"
}

function isGraderForbiddenTeacherRoute(pathWithQuery: string): boolean {
  const path = pathWithQuery.split("?")[0]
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

/**
 * Decode JWT payload on Edge Runtime without external libraries.
 */
function decodeJwt(token: string): DecodedJwt | null {
  try {
    if (!token || typeof token !== "string") return null
    const parts = token.split(".")
    if (parts.length !== 3) return null
    const parsed: unknown = JSON.parse(decodeBase64Url(parts[1]))
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null
    }
    return parsed as DecodedJwt
  } catch {
    return null
  }
}

/**
 * Check whether token exists, has a finite numeric exp claim, and is not expired.
 */
function isTokenValid(token?: string): boolean {
  if (!token) return false
  const decoded = decodeJwt(token)
  if (!decoded) return false
  if (
    typeof decoded.exp !== "number" ||
    !Number.isFinite(decoded.exp) ||
    decoded.exp * 1000 <= Date.now()
  ) {
    return false
  }
  return true
}

/**
 * Check whether a session might exist (token exists with a valid positive numeric exp claim,
 * even if expired, or a valid role cookie fallback exists).
 * This allows client-side AuthGate to perform silent refresh with the 7-day refresh token.
 */
function hasSession(token?: string, roleCookie?: string): boolean {
  if (!token) return isUserRole(roleCookie)
  const decoded = decodeJwt(token)
  return (
    decoded !== null &&
    typeof decoded.exp === "number" &&
    Number.isFinite(decoded.exp) &&
    decoded.exp > 0
  )
}

/**
 * Extract user role from token payload or role cookie fallback.
 * When a valid non-expired token is present, only trust an explicit role claim inside the token.
 */
function getUserRole(token?: string, roleCookie?: string): UserRole | null {
  if (token && isTokenValid(token)) {
    const decoded = decodeJwt(token)
    return decoded && isUserRole(decoded.role) ? decoded.role : null
  }
  if (token) {
    const decoded = decodeJwt(token)
    if (decoded && isUserRole(decoded.role)) {
      return decoded.role
    }
  }
  if (isUserRole(roleCookie)) {
    return roleCookie
  }
  return null
}

function getTeacherMode(token?: string): TeacherMode | null {
  if (!token || !isTokenValid(token)) return null
  const decoded = decodeJwt(token)
  if (!decoded) return null
  if (decoded.tm === "grader") return "grader"
  if (decoded.tm === "full") return "full"
  return null
}

function redirectToLoginWithClearedCookies(
  request: NextRequest,
  pathname: string,
  search: string,
  tokenCookie?: string,
  roleCookie?: string
) {
  const returnUrl = encodeURIComponent(`${pathname}${search}`)
  const loginUrl = new URL(`/login?next=${returnUrl}`, request.url)
  const response = NextResponse.redirect(loginUrl)

  if (tokenCookie) {
    response.cookies.delete("ielts_access_token")
  }
  if (roleCookie) {
    response.cookies.delete("ielts_user_role")
  }
  return response
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  const tokenCookie = request.cookies.get("ielts_access_token")?.value
  const roleCookie = request.cookies.get("ielts_user_role")?.value
  const isAuthenticated = isTokenValid(tokenCookie)
  const hasExistingSession = hasSession(tokenCookie, roleCookie)
  const role = hasExistingSession ? getUserRole(tokenCookie, roleCookie) : null
  const teacherMode = isAuthenticated && role === "teacher" ? getTeacherMode(tokenCookie) : null
  const isGrader = role === "teacher" && teacherMode === "grader"

  const isAuthRoute = pathname === "/login" || pathname === "/register"
  const isStudentRoute = pathname.startsWith("/student")
  const isTeacherRoute = pathname.startsWith("/teacher")
  const isAdminRoute = pathname.startsWith("/admin")
  const isExamRoute = pathname.startsWith("/exam")
  const isProtectedRoute = isStudentRoute || isTeacherRoute || isAdminRoute || isExamRoute
  const isDesignSystemRoute =
    pathname === "/design-system" || pathname.startsWith("/design-system/")
  const isProduction = process.env.NODE_ENV === "production"

  // ─── 1. Already authenticated users visiting Auth routes (/login, /register)
  if (isAuthRoute) {
    if (isAuthenticated && role) {
      const nextParam = request.nextUrl.searchParams.get("next")
      const fallback = isGrader ? "/teacher/submissions" : getDefaultDashboardForRole(role)
      const sanitizedNext = sanitizeRedirectPath(nextParam)
      const targetUrl =
        sanitizedNext && !(isGrader && isGraderForbiddenTeacherRoute(sanitizedNext))
          ? sanitizedNext
          : fallback
      return NextResponse.redirect(new URL(targetUrl, request.url))
    }
    return NextResponse.next()
  }

  // ─── 2. Unauthenticated access to protected routes
  // Only redirect if there is completely NO session. If the token is expired, allow
  // the page to load so AuthGate can perform silent refresh via /api/auth/refresh.
  if (isProtectedRoute && !hasExistingSession) {
    return redirectToLoginWithClearedCookies(
      request,
      pathname,
      search,
      tokenCookie,
      roleCookie
    )
  }

  // ─── 3. Role-based route authorization
  if (isProtectedRoute && isAuthenticated && !role) {
    return redirectToLoginWithClearedCookies(
      request,
      pathname,
      search,
      tokenCookie,
      roleCookie
    )
  }

  if (isAuthenticated && role) {
    // Student attempting to access Teacher area
    if (isTeacherRoute && role === "student") {
      return NextResponse.redirect(new URL("/student", request.url))
    }

    // Grader teacher attempting to access authoring/overview/analytics/report routes
    if (isTeacherRoute && isGrader && isGraderForbiddenTeacherRoute(pathname)) {
      return NextResponse.redirect(new URL("/teacher/submissions", request.url))
    }

    // Non-admin attempting to access Admin area
    if (isAdminRoute && role !== "admin") {
      const target = isGrader ? "/teacher/submissions" : role === "teacher" ? "/teacher" : "/student"
      return NextResponse.redirect(new URL(target, request.url))
    }
  }

  // ─── 4. Restrict /design-system in production to authenticated staff (teacher | admin)
  if (isDesignSystemRoute && isProduction) {
    if (!isAuthenticated || !role) {
      return redirectToLoginWithClearedCookies(
        request,
        pathname,
        search,
        tokenCookie,
        roleCookie
      )
    }

    if (role !== "teacher" && role !== "admin") {
      return NextResponse.redirect(
        new URL(getDefaultDashboardForRole(role), request.url)
      )
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static build files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon)
     * - static media extensions (.svg, .png, .jpg, .jpeg, .gif, .webp, .ico, .mp3, .mp4, .wav)
     * - api routes (/api/*) handled by Next.js rewrites/proxy to backend
     */
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|mp4|wav)$).*)",
  ],
}
