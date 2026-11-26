import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient, ApiError, downloadCsv } from "./client"
import { ERROR_CODE_VI_MAP } from "./error-messages"
import { useAuthStore } from "@/stores/auth.store"

describe("apiClient", () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("wraps network TypeError into ApiError with status 0 and NETWORK_ERROR", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")))

    let caught: unknown
    try {
      await apiClient("/api/exams")
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    const apiErr = caught as ApiError
    expect(apiErr.status).toBe(0)
    expect(apiErr.code).toBe("NETWORK_ERROR")
    expect(apiErr.message).toBe(ERROR_CODE_VI_MAP.NETWORK_ERROR)
  })

  it("wraps timeout AbortError into ApiError with status 0 and REQUEST_TIMEOUT", async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("The operation was aborted.", "AbortError"))
            })
          })
      )
    )

    const promise = apiClient("/api/exams", { timeoutMs: 50 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(60)
    const caught = await promise

    expect(caught).toBeInstanceOf(ApiError)
    const apiErr = caught as ApiError
    expect(apiErr.status).toBe(0)
    expect(apiErr.code).toBe("REQUEST_TIMEOUT")
    expect(apiErr.message).toBe(ERROR_CODE_VI_MAP.REQUEST_TIMEOUT)
  })

  it("forwards external AbortSignal and throws ApiError(0, ABORT_ERROR)", async () => {
    const externalController = new AbortController()
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted by caller", "AbortError"))
            })
          })
      )
    )

    const promise = apiClient("/api/exams", { signal: externalController.signal }).catch((e) => e)
    externalController.abort()
    const caught = await promise

    expect(caught).toBeInstanceOf(ApiError)
    const apiErr = caught as ApiError
    expect(apiErr.status).toBe(0)
    expect(apiErr.code).toBe("ABORT_ERROR")
    expect(apiErr.message).toBe(ERROR_CODE_VI_MAP.ABORT_ERROR)
  })

  it("maps non-JSON HTTP error responses to Vietnamese HTTP_ERROR messages", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response("<html>502 Bad Gateway</html>", {
          status: 502,
          headers: { "Content-Type": "text/html" },
        })
      )
    )

    let caught: unknown
    try {
      await apiClient("/api/exams")
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    const apiErr = caught as ApiError
    expect(apiErr.status).toBe(502)
    expect(apiErr.code).toBe("HTTP_ERROR")
    expect(apiErr.message).toBe(ERROR_CODE_VI_MAP.INTERNAL_SERVER_ERROR)
  })

  it("maps malformed 200 JSON responses to INVALID_RESPONSE", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response("{invalid json", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    )

    let caught: unknown
    try {
      await apiClient("/api/exams")
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    const apiErr = caught as ApiError
    expect(apiErr.code).toBe("INVALID_RESPONSE")
    expect(apiErr.message).toBe(ERROR_CODE_VI_MAP.INVALID_RESPONSE)
  })

  it("maps English backend JSON error codes while preserving specific Vietnamese backend messages", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              success: false,
              error: { code: "MEDIA_INVALID_FILE", message: "Invalid file" },
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          )
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              success: false,
              error: {
                code: "INVALID_PARENT",
                message: "Hệ thống chỉ hỗ trợ tối đa 2 cấp bộ đề (Gốc -> Bộ con).",
              },
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          )
        )
    )

    await expect(apiClient("/api/media")).rejects.toMatchObject({
      status: 400,
      code: "MEDIA_INVALID_FILE",
      message: ERROR_CODE_VI_MAP.MEDIA_INVALID_FILE,
    })

    await expect(apiClient("/api/collections")).rejects.toMatchObject({
      status: 400,
      code: "INVALID_PARENT",
      message: "Hệ thống chỉ hỗ trợ tối đa 2 cấp bộ đề (Gốc -> Bộ con).",
    })
  })
})

describe("downloadCsv", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("wraps network error with status 0 and maps HTTP 403 error to Vietnamese", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(new Response("Forbidden", { status: 403 }))
    )

    await expect(downloadCsv("/api/export", "report.csv")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    })

    await expect(downloadCsv("/api/export", "report.csv")).rejects.toMatchObject({
      status: 403,
      code: "EXPORT_FAILED",
      message: ERROR_CODE_VI_MAP.FORBIDDEN,
    })
  })
})
