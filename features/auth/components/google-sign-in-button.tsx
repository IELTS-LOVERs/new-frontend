"use client"

import * as React from "react"
import { IconBrandGoogle } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useGoogleLoginMutation } from "@/hooks/use-auth"
import { formatApiError } from "@/lib/api/error-messages"
import {
  getDefaultDashboardForRole,
  sanitizeRedirectPath,
} from "@/lib/redirect-utils"

interface GoogleIdAccounts {
  initialize: (options: {
    client_id: string
    callback: (response: { credential?: string }) => void
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }) => void
  renderButton?: (
    parent: HTMLElement,
    options: Record<string, unknown>
  ) => void
  prompt?: () => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdAccounts
      }
    }
  }
}

export interface GoogleSignInButtonProps {
  next?: string | null
  pendingClassCode?: string
  label?: string
  onAuthenticated?: () => void
  onPendingApproval?: (message: string, email?: string) => void
  onError?: (message: string) => void
  className?: string
}

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client"

export function GoogleSignInButton({
  next,
  pendingClassCode,
  label = "Đăng nhập bằng Google",
  onAuthenticated,
  onPendingApproval,
  onError,
  className,
}: GoogleSignInButtonProps) {
  const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim()
  const googleMutation = useGoogleLoginMutation()

  const gsiContainerRef = React.useRef<HTMLDivElement | null>(null)
  const [gsiReady, setGsiReady] = React.useState(false)
  const [gsiRendered, setGsiRendered] = React.useState(false)

  const handleCredential = React.useCallback(
    async (credential: string) => {
      try {
        const cleanCode = pendingClassCode?.trim().toUpperCase()
        const result = await googleMutation.mutateAsync({
          idToken: credential,
          ...(cleanCode ? { pendingClassCode: cleanCode } : {}),
        })

        if (result.pendingApproval || !result.accessToken) {
          const msg =
            result.message ||
            "Đăng ký thành công! Tài khoản của bạn đang chờ giáo viên hoặc quản trị viên duyệt."
          if (onPendingApproval) {
            onPendingApproval(msg, result.user?.email)
          } else {
            toast.success("Đã gửi yêu cầu đăng ký", { description: msg })
          }
          return
        }

        toast.success("Đăng nhập thành công!", {
          description: `Chào mừng ${result.user.fullName}`,
        })

        if (onAuthenticated) {
          onAuthenticated()
          return
        }

        const safeNext = sanitizeRedirectPath(next)
        const fallback = getDefaultDashboardForRole(result.user.role)
        window.location.assign(safeNext ?? fallback)
      } catch (err) {
        const message = formatApiError(
          err,
          "Không thể đăng nhập bằng Google. Vui lòng thử lại."
        )
        if (onError) {
          onError(message)
        } else {
          toast.error(message)
        }
      }
    },
    [
      googleMutation,
      next,
      onAuthenticated,
      onError,
      onPendingApproval,
      pendingClassCode,
    ]
  )

  const handleCredentialRef = React.useRef(handleCredential)

  React.useEffect(() => {
    handleCredentialRef.current = handleCredential
  }, [handleCredential])

  React.useEffect(() => {
    if (!clientId || typeof window === "undefined") return

    let cancelled = false
    const initGsi = () => {
      if (cancelled) return
      const gsi = window.google?.accounts?.id
      if (!gsi) return
      gsi.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            void handleCredentialRef.current(response.credential)
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      })
      if (gsiContainerRef.current && gsi.renderButton) {
        try {
          gsiContainerRef.current.innerHTML = ""
          gsi.renderButton(gsiContainerRef.current, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "signin_with",
            locale: "vi",
            width: 360,
          })
          setGsiRendered(true)
        } catch {
          setGsiRendered(false)
        }
      }
      setGsiReady(true)
    }

    if (window.google?.accounts?.id) {
      initGsi()
      return () => {
        cancelled = true
      }
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`
    )
    if (existingScript) {
      existingScript.addEventListener("load", initGsi)
      return () => {
        cancelled = true
        existingScript.removeEventListener("load", initGsi)
      }
    }

    const script = document.createElement("script")
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = initGsi
    document.head.appendChild(script)

    return () => {
      cancelled = true
    }
  }, [clientId])

  if (!clientId) {
    return null
  }

  const handleFallbackClick = () => {
    if (googleMutation.isPending) return
    const gsi = window.google?.accounts?.id
    if (gsi?.prompt) {
      gsi.prompt()
    } else if (!gsiReady) {
      toast.error("Đang tải dịch vụ Google. Vui lòng thử lại sau giây lát.")
    }
  }

  return (
    <div className={className}>
      <div className="relative h-10 w-full">
        <Button
          type="button"
          variant="outline"
          disabled={googleMutation.isPending}
          onClick={handleFallbackClick}
          className="h-10 w-full justify-center gap-2 border-border bg-surface text-xs font-medium text-foreground hover:bg-surface-hover"
        >
          {googleMutation.isPending ? (
            <Spinner data-icon="inline-start" aria-hidden />
          ) : (
            <IconBrandGoogle size={16} aria-hidden />
          )}
          <span>
            {googleMutation.isPending ? "Đang xác thực Google..." : label}
          </span>
        </Button>

        {!googleMutation.isPending && (
          <div
            ref={gsiContainerRef}
            aria-hidden="true"
            className={
              gsiRendered
                ? "absolute inset-0 overflow-hidden opacity-[0.01]"
                : "pointer-events-none absolute inset-0 overflow-hidden opacity-0"
            }
          />
        )}
      </div>
    </div>
  )
}
