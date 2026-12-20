// @vitest-environment node
import { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { config, middleware } from "./middleware"

function encodeBase64UrlUnpadded(text: string): string {
  return Buffer.from(text, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

function makeJwt(payload: unknown): string {
  const header = encodeBase64UrlUnpadded(JSON.stringify({ alg: "HS256", typ: "JWT" }))
  const body = encodeBase64UrlUnpadded(JSON.stringify(payload))
  return `${header}.${body}.signature`
}

function makeRequest(
  path: string,
  cookies?: Record<string, string>
): NextRequest {
  const req = new NextRequest(new URL(path, "http://localhost:3000"))
  if (cookies) {
    for (const [name, value] of Object.entries(cookies)) {
      req.cookies.set(name, value)
    }
  }
  return req
}

const FUTURE_EXP = Math.floor(Date.now() / 1000) + 3600
const PAST_EXP = Math.floor(Date.now() / 1000) - 3600

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("middleware", () => {
  describe("/design-system in non-production", () => {
    it("allows unauthenticated and student access when NODE_ENV !== production", () => {
      vi.stubEnv("NODE_ENV", "development")

      const anonRes = middleware(makeRequest("/design-system"))
      expect(anonRes.status).toBe(200)
      expect(anonRes.headers.get("x-middleware-next")).toBe("1")
      expect(anonRes.headers.get("location")).toBeNull()

      const subRes = middleware(
        makeRequest("/design-system/tokens", {
          ielts_access_token: makeJwt({ id: "s1", role: "student", exp: FUTURE_EXP }),
          ielts_user_role: "student",
        })
      )
      expect(subRes.status).toBe(200)
      expect(subRes.headers.get("x-middleware-next")).toBe("1")
    })
  })

  describe("/design-system in production", () => {
    it("redirects unauthenticated visitors to /login?next=...", () => {
      vi.stubEnv("NODE_ENV", "production")

      const res = middleware(makeRequest("/design-system"))
      expect(res.status).toBe(307)
      expect(res.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fdesign-system"
      )

      const nestedRes = middleware(makeRequest("/design-system/tokens?tab=1"))
      expect(nestedRes.status).toBe(307)
      expect(nestedRes.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fdesign-system%2Ftokens%3Ftab%3D1"
      )
    })

    it("redirects expired or malformed tokens and clears stale cookies", () => {
      vi.stubEnv("NODE_ENV", "production")

      const expiredRes = middleware(
        makeRequest("/design-system", {
          ielts_access_token: makeJwt({ id: "t1", role: "teacher", exp: PAST_EXP }),
          ielts_user_role: "teacher",
        })
      )
      expect(expiredRes.status).toBe(307)
      expect(expiredRes.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fdesign-system"
      )
      expect(expiredRes.cookies.get("ielts_access_token")?.value).toBe("")
      expect(expiredRes.cookies.get("ielts_user_role")?.value).toBe("")

      const roleOnlyRes = middleware(
        makeRequest("/design-system", {
          ielts_user_role: "teacher",
        })
      )
      expect(roleOnlyRes.status).toBe(307)
      expect(roleOnlyRes.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fdesign-system"
      )
      expect(roleOnlyRes.cookies.get("ielts_user_role")?.value).toBe("")
    })

    it("redirects authenticated students to /student", () => {
      vi.stubEnv("NODE_ENV", "production")

      const res = middleware(
        makeRequest("/design-system", {
          ielts_access_token: makeJwt({ id: "s1", role: "student", exp: FUTURE_EXP }),
          ielts_user_role: "student",
        })
      )
      expect(res.status).toBe(307)
      expect(res.headers.get("location")).toBe("http://localhost:3000/student")
    })

    it("allows authenticated teachers and admins", () => {
      vi.stubEnv("NODE_ENV", "production")

      const teacherRes = middleware(
        makeRequest("/design-system", {
          ielts_access_token: makeJwt({ id: "t1", role: "teacher", exp: FUTURE_EXP }),
          ielts_user_role: "teacher",
        })
      )
      expect(teacherRes.status).toBe(200)
      expect(teacherRes.headers.get("x-middleware-next")).toBe("1")

      const adminRes = middleware(
        makeRequest("/design-system/tokens", {
          ielts_access_token: makeJwt({ id: "a1", role: "admin", exp: FUTURE_EXP }),
          ielts_user_role: "admin",
        })
      )
      expect(adminRes.status).toBe(200)
      expect(adminRes.headers.get("x-middleware-next")).toBe("1")
    })

    it("rejects forged JWTs missing exp, non-numeric exp, or non-object payloads and clears cookies", () => {
      vi.stubEnv("NODE_ENV", "production")

      const invalidPayloads: unknown[] = [
        { id: "a1", role: "admin" },
        { id: "a1", role: "admin", exp: null },
        { id: "a1", role: "admin", exp: "1" },
        [],
      ]

      for (const payload of invalidPayloads) {
        const res = middleware(
          makeRequest("/design-system", {
            ielts_access_token: makeJwt(payload),
            ielts_user_role: "admin",
          })
        )
        expect(res.status).toBe(307)
        expect(res.headers.get("location")).toBe(
          "http://localhost:3000/login?next=%2Fdesign-system"
        )
        expect(res.cookies.get("ielts_access_token")?.value).toBe("")
        expect(res.cookies.get("ielts_user_role")?.value).toBe("")
      }
    })

    it("rejects valid JWT with unrecognized role even when ielts_user_role cookie is admin", () => {
      vi.stubEnv("NODE_ENV", "production")

      const res = middleware(
        makeRequest("/design-system", {
          ielts_access_token: makeJwt({ id: "u1", role: "superuser", exp: FUTURE_EXP }),
          ielts_user_role: "admin",
        })
      )
      expect(res.status).toBe(307)
      expect(res.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fdesign-system"
      )
      expect(res.cookies.get("ielts_access_token")?.value).toBe("")
      expect(res.cookies.get("ielts_user_role")?.value).toBe("")
    })
  })

  describe("config.matcher", () => {
    it("matches /design-system routes and excludes static assets and api routes", () => {
      const rawPattern = config.matcher[0]
      const regex = new RegExp(`^${rawPattern}$`)

      expect(regex.test("/design-system")).toBe(true)
      expect(regex.test("/design-system/tokens")).toBe(true)
      expect(regex.test("/_next/static/chunk.js")).toBe(false)
      expect(regex.test("/api/auth/login")).toBe(false)
      expect(regex.test("/logo.png")).toBe(false)
    })
  })

  describe("protected route regressions", () => {
    it("redirects unauthenticated protected requests to /login?next=...", () => {
      vi.stubEnv("NODE_ENV", "production")

      for (const path of ["/student", "/teacher", "/admin/users", "/exam/att-1"]) {
        const res = middleware(makeRequest(path))
        expect(res.status).toBe(307)
        expect(res.headers.get("location")).toBe(
          `http://localhost:3000/login?next=${encodeURIComponent(path)}`
        )
      }
    })

    it("preserves silent-refresh passthrough when token is expired but session role cookie exists", () => {
      vi.stubEnv("NODE_ENV", "production")

      for (const path of ["/student", "/teacher", "/admin", "/exam/att-1"]) {
        const res = middleware(
          makeRequest(path, {
            ielts_access_token: makeJwt({ id: "s1", role: "student", exp: PAST_EXP }),
            ielts_user_role: "student",
          })
        )
        expect(res.status).toBe(200)
        expect(res.headers.get("x-middleware-next")).toBe("1")
      }
    })

    it("rejects tokens missing exp or with invalid exp on /teacher and /admin in production and clears cookies", () => {
      vi.stubEnv("NODE_ENV", "production")

      const invalidPayloads: unknown[] = [
        { id: "a1", role: "admin" },
        { id: "a1", role: "admin", exp: null },
        { id: "a1", role: "admin", exp: "1" },
        { id: "a1", role: "admin", exp: "Infinity" },
        { id: "a1", role: "admin", exp: 0 },
        { id: "a1", role: "admin", exp: -1 },
      ]

      for (const path of ["/teacher", "/admin"]) {
        for (const payload of invalidPayloads) {
          const res = middleware(
            makeRequest(path, {
              ielts_access_token: makeJwt(payload),
              ielts_user_role: "admin",
            })
          )
          expect(res.status).toBe(307)
          expect(res.headers.get("location")).toBe(
            `http://localhost:3000/login?next=${encodeURIComponent(path)}`
          )
          expect(res.cookies.get("ielts_access_token")?.value).toBe("")
          expect(res.cookies.get("ielts_user_role")?.value).toBe("")
        }

        const pastRes = middleware(
          makeRequest(path, {
            ielts_access_token: makeJwt({ id: "a1", role: "admin", exp: PAST_EXP }),
            ielts_user_role: "admin",
          })
        )
        expect(pastRes.status).toBe(200)
        expect(pastRes.headers.get("x-middleware-next")).toBe("1")
      }
    })

    it("accepts only valid role cookies for role-only silent-refresh sessions", () => {
      vi.stubEnv("NODE_ENV", "production")

      const validRoleOnly = middleware(
        makeRequest("/student", {
          ielts_user_role: "student",
        })
      )
      expect(validRoleOnly.status).toBe(200)
      expect(validRoleOnly.headers.get("x-middleware-next")).toBe("1")

      const invalidRoleOnly = middleware(
        makeRequest("/teacher", {
          ielts_user_role: "superuser",
        })
      )
      expect(invalidRoleOnly.status).toBe(307)
      expect(invalidRoleOnly.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fteacher"
      )
      expect(invalidRoleOnly.cookies.get("ielts_user_role")?.value).toBe("")
    })

    it("redirects protected routes with valid JWT but unrecognized role to /login and clears cookies", () => {
      vi.stubEnv("NODE_ENV", "production")

      const res = middleware(
        makeRequest("/teacher/classes", {
          ielts_access_token: makeJwt({ id: "u1", role: "superuser", exp: FUTURE_EXP }),
          ielts_user_role: "admin",
        })
      )
      expect(res.status).toBe(307)
      expect(res.headers.get("location")).toBe(
        "http://localhost:3000/login?next=%2Fteacher%2Fclasses"
      )
      expect(res.cookies.get("ielts_access_token")?.value).toBe("")
      expect(res.cookies.get("ielts_user_role")?.value).toBe("")
    })

    it("enforces role boundaries and sanitizes auth redirects", () => {
      vi.stubEnv("NODE_ENV", "production")

      const studentOnTeacher = middleware(
        makeRequest("/teacher", {
          ielts_access_token: makeJwt({ id: "s1", role: "student", exp: FUTURE_EXP }),
          ielts_user_role: "student",
        })
      )
      expect(studentOnTeacher.headers.get("location")).toBe("http://localhost:3000/student")

      const teacherOnAdmin = middleware(
        makeRequest("/admin/users", {
          ielts_access_token: makeJwt({ id: "t1", role: "teacher", exp: FUTURE_EXP }),
          ielts_user_role: "teacher",
        })
      )
      expect(teacherOnAdmin.headers.get("location")).toBe("http://localhost:3000/teacher")

      const validNext = middleware(
        makeRequest("/login?next=/teacher/classes", {
          ielts_access_token: makeJwt({ id: "t1", role: "teacher", exp: FUTURE_EXP }),
          ielts_user_role: "teacher",
        })
      )
      expect(validNext.headers.get("location")).toBe("http://localhost:3000/teacher/classes")

      const openRedirect = middleware(
        makeRequest("/login?next=//evil.com", {
          ielts_access_token: makeJwt({ id: "t1", role: "teacher", exp: FUTURE_EXP }),
          ielts_user_role: "teacher",
        })
      )
      expect(openRedirect.headers.get("location")).toBe("http://localhost:3000/teacher")
    })
  })

  describe("teacher grader mode (tm claim)", () => {
    it("redirects tm=grader away from /teacher and all authoring/analytics/report routes to /teacher/submissions", () => {
      vi.stubEnv("NODE_ENV", "production")
      const graderToken = makeJwt({ id: "t-grader", role: "teacher", tm: "grader", exp: FUTURE_EXP })
      const cookies = {
        ielts_access_token: graderToken,
        ielts_user_role: "teacher",
      }

      const forbiddenPaths = [
        "/teacher",
        "/teacher/materials",
        "/teacher/materials/exams",
        "/teacher/materials/bank",
        "/teacher/exams/new",
        "/teacher/exams/ex-1",
        "/teacher/questions",
        "/teacher/collections/col-1",
        "/teacher/media",
        "/teacher/practices",
        "/teacher/analytics",
        "/teacher/assignments",
        "/teacher/courses",
        "/teacher/courses/c-1/edit",
        "/teacher/courses/c-1/preview",
        "/teacher/classes/c1/reports",
        "/teacher/classes/c1/reports/weekly",
      ]

      for (const path of forbiddenPaths) {
        const res = middleware(makeRequest(path, cookies))
        expect(res.status, `Expected redirect for ${path}`).toBe(307)
        expect(res.headers.get("location")).toBe("http://localhost:3000/teacher/submissions")
      }
    })

    it("allows tm=grader on /teacher/submissions, /teacher/grading/*, /teacher/students, /teacher/classes/*, and /teacher/settings", () => {
      vi.stubEnv("NODE_ENV", "production")
      const graderToken = makeJwt({ id: "t-grader", role: "teacher", tm: "grader", exp: FUTURE_EXP })
      const cookies = {
        ielts_access_token: graderToken,
        ielts_user_role: "teacher",
      }

      const allowedPaths = [
        "/teacher/submissions",
        "/teacher/grading/att-1",
        "/teacher/students",
        "/teacher/classes",
        "/teacher/classes/c1",
        "/teacher/settings",
      ]

      for (const path of allowedPaths) {
        const res = middleware(makeRequest(path, cookies))
        expect(res.status, `Expected 200 passthrough for ${path}`).toBe(200)
        expect(res.headers.get("x-middleware-next")).toBe("1")
      }
    })

    it("redirects tm=grader on /login and /admin to /teacher/submissions while preserving allowed next", () => {
      vi.stubEnv("NODE_ENV", "production")
      const graderToken = makeJwt({ id: "t-grader", role: "teacher", tm: "grader", exp: FUTURE_EXP })
      const cookies = {
        ielts_access_token: graderToken,
        ielts_user_role: "teacher",
      }

      expect(middleware(makeRequest("/login", cookies)).headers.get("location")).toBe(
        "http://localhost:3000/teacher/submissions"
      )
      expect(middleware(makeRequest("/login?next=/teacher", cookies)).headers.get("location")).toBe(
        "http://localhost:3000/teacher/submissions"
      )
      expect(
        middleware(makeRequest("/login?next=/teacher/classes", cookies)).headers.get("location")
      ).toBe("http://localhost:3000/teacher/classes")
      expect(middleware(makeRequest("/admin/users", cookies)).headers.get("location")).toBe(
        "http://localhost:3000/teacher/submissions"
      )
    })

    it("allows tm=full and legacy tokens without tm on all teacher routes", () => {
      vi.stubEnv("NODE_ENV", "production")

      for (const claims of [
        { id: "t-full", role: "teacher", tm: "full", exp: FUTURE_EXP },
        { id: "t-legacy", role: "teacher", exp: FUTURE_EXP },
      ]) {
        const cookies = {
          ielts_access_token: makeJwt(claims),
          ielts_user_role: "teacher",
        }
        for (const path of [
          "/teacher",
          "/teacher/materials/exams",
          "/teacher/exams/new",
          "/teacher/questions",
          "/teacher/collections/col-1",
          "/teacher/media",
          "/teacher/practices",
          "/teacher/analytics",
          "/teacher/classes/c1/reports",
        ]) {
          const res = middleware(makeRequest(path, cookies))
          expect(res.status, `Expected 200 for ${path}`).toBe(200)
          expect(res.headers.get("x-middleware-next")).toBe("1")
        }
      }
    })
  })
})
