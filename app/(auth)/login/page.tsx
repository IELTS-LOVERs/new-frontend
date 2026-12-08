"use client"

export const dynamic = "force-dynamic"

import * as React from "react"
import Link from "next/link"
import { parseAsString, useQueryState } from "nuqs"
import { IconAlertCircle, IconInfoCircle } from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button"
import { useLoginMutation } from "@/hooks/use-auth"
import { formatApiError } from "@/lib/api/error-messages"
import {
  getDefaultDashboardForRole,
  sanitizeRedirectPath,
} from "@/lib/redirect-utils"

export default function LoginPage() {
  return (
    <React.Suspense>
      <LoginForm />
    </React.Suspense>
  )
}

function LoginForm() {
  const [next] = useQueryState("next", parseAsString)
  const [reason] = useQueryState("reason", parseAsString)
  const loginMutation = useLoginMutation()

  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [formError, setFormError] = React.useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    try {
      const result = await loginMutation.mutateAsync({ email, password })
      toast.success("Đăng nhập thành công!", {
        description: `Chào mừng ${result.user.fullName}`,
      })
      const safeNext = sanitizeRedirectPath(next)
      const fallback = getDefaultDashboardForRole(result.user.role)
      window.location.assign(safeNext ?? fallback)
    } catch (err) {
      setFormError(formatApiError(err, "Đã xảy ra lỗi. Vui lòng thử lại."))
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader className="items-center text-center mb-4">
        <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
          Chào mừng trở lại
        </h1>
        <CardDescription className="text-xs">
          Đăng nhập vào tài khoản IELTS LOVERs của bạn
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleLogin}>
        <CardContent className="flex flex-col gap-4">
          {(reason === "session_replaced" || reason === "token_revoked") && (
            <Alert className="border-[var(--info-border)] bg-[var(--info-bg)] text-foreground">
              <IconInfoCircle className="text-[var(--info)]" aria-hidden />
              <AlertTitle className="text-xs font-semibold leading-snug">
                {reason === "session_replaced"
                  ? "Phiên đăng nhập trước đã kết thúc vì tài khoản được đăng nhập trên thiết bị khác."
                  : "Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại."}
              </AlertTitle>
              {next?.startsWith("/exam") && (
                <AlertDescription className="text-xs text-muted-foreground">
                  Bài làm đã được lưu tạm trên thiết bị này. Đăng nhập lại để tiếp tục.
                </AlertDescription>
              )}
            </Alert>
          )}

          {formError && (
            <Alert
              variant="destructive"
              className="border-[var(--error-border)] bg-[var(--danger-bg)]"
            >
              <IconAlertCircle aria-hidden />
              <AlertDescription className="text-xs font-medium text-[var(--danger)]">
                {formError}
              </AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="email" className="text-xs">
                Email
              </FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </Field>

            <Field className="gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="password" className="text-xs">
                  Mật khẩu
                </FieldLabel>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            variant="default"
            className="w-full"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending && <Spinner data-icon="inline-start" aria-hidden />}
            <span>{loginMutation.isPending ? "Đang đăng nhập..." : "Đăng nhập"}</span>
          </Button>

          <GoogleSignInButton
            next={next}
            label="Đăng nhập bằng Google"
            onError={(msg) => setFormError(msg)}
          />
        </CardContent>
      </form>

      <CardFooter className="justify-center gap-1 text-xs text-muted-foreground">
        <span>Chưa có tài khoản?</span>
        <Link href="/register" className="font-medium text-primary hover:underline">
          Đăng ký ngay
        </Link>
      </CardFooter>
    </Card>
  )
}
