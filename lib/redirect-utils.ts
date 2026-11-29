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

/**
 * Validates post-login/middleware redirect paths to block open-redirect
 * attacks (`//evil.com`, `/\evil.com`, external URLs) and auth loops.
 */
export function sanitizeRedirectPath(
  nextParam: string | null | undefined
): string | null {
  if (!nextParam || typeof nextParam !== "string") return null
  const trimmed = nextParam.trim()
  if (!trimmed.startsWith("/")) return null
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null
  if (trimmed === "/login" || trimmed.startsWith("/login?") || trimmed.startsWith("/login/")) {
    return null
  }
  if (
    trimmed === "/register" ||
    trimmed.startsWith("/register?") ||
    trimmed.startsWith("/register/")
  ) {
    return null
  }
  return trimmed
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
