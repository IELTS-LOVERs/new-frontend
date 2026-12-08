import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GoogleSignInButton } from "./google-sign-in-button"
import { googleLoginApi } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { useAuthStore } from "@/stores/auth.store"

vi.mock("@/lib/api/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/auth")>()
  return {
    ...actual,
    googleLoginApi: vi.fn(),
  }
})

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("GoogleSignInButton", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().logout()
    document.head.querySelectorAll('script[src*="accounts.google.com"]').forEach((el) => el.remove())
    delete (window as unknown as { google?: unknown }).google
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
  })

  it("ẩn hoàn toàn khi NEXT_PUBLIC_GOOGLE_CLIENT_ID trống", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "")
    const { container } = renderWithQuery(<GoogleSignInButton />)
    expect(container.firstChild).toBeNull()
  })

  it("tải script GSI, khởi tạo và gọi POST /api/auth/google khi nhận credential", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-google-client-id.apps.googleusercontent.com")
    let capturedCallback: ((resp: { credential?: string }) => void) | undefined

    const initialize = vi.fn((opts: { callback: (resp: { credential?: string }) => void }) => {
      capturedCallback = opts.callback
    })
    const renderButton = vi.fn()
    const prompt = vi.fn()

    ;(window as unknown as { google?: unknown }).google = {
      accounts: {
        id: {
          initialize,
          renderButton,
          prompt,
        },
      },
    }

    vi.mocked(googleLoginApi).mockResolvedValue({
      user: {
        id: "u-g1",
        email: "student@gmail.com",
        fullName: "Nguyen Google",
        role: "student",
        status: "active",
      },
      accessToken: "jwt-google-1",
      pendingApproval: false,
    })

    const onAuthenticated = vi.fn()

    renderWithQuery(
      <GoogleSignInButton
        pendingClassCode="FOUND1"
        onAuthenticated={onAuthenticated}
      />
    )

    expect(screen.getByRole("button", { name: /Đăng nhập bằng Google/i })).toBeTruthy()

    await waitFor(() => {
      expect(initialize).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: "test-google-client-id.apps.googleusercontent.com",
        })
      )
    })

    expect(capturedCallback).toBeDefined()
    capturedCallback?.({ credential: "eyJhbGciOiJSUzI1NiJ9.mock.sig" })

    await waitFor(() => {
      expect(googleLoginApi).toHaveBeenCalledWith({
        idToken: "eyJhbGciOiJSUzI1NiJ9.mock.sig",
        pendingClassCode: "FOUND1",
      })
      expect(useAuthStore.getState().isAuthenticated).toBe(true)
      expect(onAuthenticated).toHaveBeenCalledTimes(1)
    })
  })

  it("xử lý tài khoản pendingApproval và hiển thị lỗi tiếng Việt khi thất bại", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-google-client-id")
    let capturedCallback: ((resp: { credential?: string }) => void) | undefined

    ;(window as unknown as { google?: unknown }).google = {
      accounts: {
        id: {
          initialize: (opts: { callback: (resp: { credential?: string }) => void }) => {
            capturedCallback = opts.callback
          },
          renderButton: vi.fn(),
          prompt: vi.fn(),
        },
      },
    }

    vi.mocked(googleLoginApi).mockResolvedValueOnce({
      user: {
        id: "u-p1",
        email: "pending@gmail.com",
        fullName: "Pending User",
        role: "student",
        status: "pending",
      },
      pendingApproval: true,
      message: "Tài khoản đang chờ duyệt.",
    })

    const onPendingApproval = vi.fn()
    renderWithQuery(<GoogleSignInButton onPendingApproval={onPendingApproval} />)

    await waitFor(() => expect(capturedCallback).toBeDefined())
    capturedCallback?.({ credential: "eyJhbGciOiJSUzI1NiJ9.pending.sig" })

    await waitFor(() => {
      expect(onPendingApproval).toHaveBeenCalledWith(
        "Tài khoản đang chờ duyệt.",
        "pending@gmail.com"
      )
    })

    vi.mocked(googleLoginApi).mockRejectedValueOnce(
      new ApiError(401, "GOOGLE_TOKEN_INVALID", "Phiên xác thực Google không hợp lệ.")
    )
    const onError = vi.fn()
    renderWithQuery(<GoogleSignInButton onError={onError} />)
    fireEvent.click(screen.getAllByRole("button", { name: /Đăng nhập bằng Google/i })[1]!)
    capturedCallback?.({ credential: "eyJhbGciOiJSUzI1NiJ9.bad.sig" })

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith("Phiên xác thực Google không hợp lệ.")
    })
  })
})
