export type RedirectRole = "student" | "teacher" | "admin" | string

/**
 * Decodes a Base64Url string with proper padding (`=`) and UTF-8 handling.
 * Avoids `atob` DOMException when unpadded JWT payload length % 4 !== 0.
 */
export function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/")
  const remainder = normalized.length % 4
  const padded = remainder === 0 ? normalized : normalized + "=".repeat(4 - remainder)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

const CONTROL_CHARS_RE = /[\x00-\x1f\x7f]/

function normalizeAppRelativeUrl(
  rawPath: string | null | undefined
): URL | null {
  if (!rawPath || typeof rawPath !== "string") return null
  if (CONTROL_CHARS_RE.test(rawPath) || rawPath.includes("\\")) {
    return null
  }
  const trimmed = rawPath.trim()
  if (!trimmed) {
    return null
  }
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null
  }
  let url: URL
  try {
    url = new URL(trimmed, "https://app.local")
  } catch {
    return null
  }
  if (
    url.origin !== "https://app.local" ||
    !url.pathname.startsWith("/") ||
    url.pathname.startsWith("//")
  ) {
    return null
  }
  return url
}

/**
 * Validates post-login/middleware redirect paths to block open-redirect
 * attacks (`//evil.com`, `/\evil.com`, `/\t/evil.com`, external URLs) and auth loops.
 */
export function sanitizeRedirectPath(
  nextParam: string | null | undefined
): string | null {
  const url = normalizeAppRelativeUrl(nextParam)
  if (!url) return null
  const p = url.pathname
  if (p === "/login" || p.startsWith("/login/")) {
    return null
  }
  if (p === "/register" || p.startsWith("/register/")) {
    return null
  }
  return `${url.pathname}${url.search}${url.hash}`
}

/**
 * Strictly validates `returnToCourse` query params to prevent open-redirect
 * and path-traversal attacks. Only relative paths starting with `/student/courses/` are accepted.
 */
export function sanitizeCourseReturnPath(
  rawPath: string | null | undefined
): string | null {
  if (!rawPath || typeof rawPath !== "string") return null
  if (CONTROL_CHARS_RE.test(rawPath) || rawPath.includes("\\")) return null
  const trimmed = rawPath.trim()
  if (/%2e/i.test(trimmed)) return null
  const pathPart = trimmed.split(/[?#]/)[0] ?? ""
  if (/(?:^|\/)\.\.(?:\/|$)/.test(pathPart)) return null

  const url = normalizeAppRelativeUrl(trimmed)
  if (!url) return null
  if (!url.pathname.startsWith("/student/courses/")) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/**
 * Validates notification in-app navigation paths, rejecting external origins,
 * protocol-relative URLs, backslashes, and ASCII control characters.
 */
export function sanitizeNotificationPath(
  linkUrl: string | null | undefined
): string | null {
  const url = normalizeAppRelativeUrl(linkUrl)
  if (!url) return null
  return `${url.pathname}${url.search}${url.hash}`
}

const COURSE_RETURN_STORAGE_PREFIX = "ielts:returnToCourse:"

export function saveAttemptReturnToCourse(
  attemptId: string,
  returnPath: string | null | undefined
): void {
  if (typeof window === "undefined" || !attemptId) return
  const safe = sanitizeCourseReturnPath(returnPath)
  if (!safe) return
  try {
    window.sessionStorage.setItem(`${COURSE_RETURN_STORAGE_PREFIX}${attemptId}`, safe)
  } catch {
    // ignore storage errors
  }
}

export function readAttemptReturnToCourse(attemptId: string): string | null {
  if (typeof window === "undefined" || !attemptId) return null
  try {
    return sanitizeCourseReturnPath(
      window.sessionStorage.getItem(`${COURSE_RETURN_STORAGE_PREFIX}${attemptId}`)
    )
  } catch {
    return null
  }
}

export function getDefaultDashboardForRole(role?: RedirectRole | null): string {
  if (role === "teacher") return "/teacher"
  if (role === "admin") return "/admin"
  return "/student"
}

/**
 * Builds a redirect target URL preserving single- and multi-value query params
 * from Next.js `searchParams`, while applying `forcedParams` for keys not
 * already present in the incoming query string.
 */
export function buildPreservedQueryUrl(
  targetPathname: string,
  searchParams: Record<string, string | string[] | undefined> = {},
  forcedParams: Record<string, string> = {}
): string {
  const sp = new URLSearchParams()
  for (const [key, val] of Object.entries(searchParams)) {
    if (Array.isArray(val)) {
      for (const v of val) {
        if (typeof v === "string" && v.length > 0) {
          sp.append(key, v)
        }
      }
    } else if (typeof val === "string" && val.length > 0) {
      sp.set(key, val)
    }
  }
  for (const [key, val] of Object.entries(forcedParams)) {
    if (!sp.has(key)) {
      sp.set(key, val)
    }
  }
  const qs = sp.toString()
  return qs ? `${targetPathname}?${qs}` : targetPathname
}
