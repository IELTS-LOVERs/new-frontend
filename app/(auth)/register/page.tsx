"use client"

export const dynamic = "force-dynamic"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconAlertCircle,
  IconCircleCheck,
  IconClockHour4,
} from "@tabler/icons-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button"
import { useRegisterMutation } from "@/hooks/use-auth"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"

export default function RegisterPage() {
  return (
    <React.Suspense>
      <RegisterForm />
    </React.Suspense>
  )
}

function RegisterForm() {
  const router = useRouter()
  const [inviteCode] = useQueryState("code", parseAsString)
  const registerMutation = useRegisterMutation()

  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [classCode, setClassCode] = React.useState("")
  const [formError, setFormError] = React.useState<string | null>(null)
  const [pendingNotice, setPendingNotice] = React.useState<string | null>(null)

  // Đồng bộ mã lớp từ URL khi tải trang (điều chỉnh state trong render)
  const [syncedCode, setSyncedCode] = React.useState<string | null>(null)
  if (inviteCode !== syncedCode) {
    setSyncedCode(inviteCode)
    if (inviteCode) setClassCode(inviteCode.toUpperCase().slice(0, 6))
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setPendingNotice(null)

    const cleanClassCode = classCode.trim().toUpperCase()

    try {
      const result = await registerMutation.mutateAsync({
        fullName,
        email,
        password,
        ...(cleanClassCode ? { classCode: cleanClassCode } : {}),
      })

      if (result.pendingApproval || !result.accessToken) {
        const msg =
          result.message ||
          "Đăng ký thành công! Tài khoản của bạn đang chờ giáo viên hoặc quản trị viên duyệt."
        setPendingNotice(msg)
        toast.success("Đã gửi yêu cầu đăng ký", { description: msg })
        return
      }

      // Nếu có mã lớp và tài khoản được kích hoạt ngay, tự động tham gia lớp
      if (cleanClassCode && cleanClassCode.length === 6) {
        try {
          const { joinClassApi } = await import("@/lib/api/classes")
          const joinRes = await joinClassApi(cleanClassCode)
          toast.success("Đăng ký tài khoản thành công!", {
            description: `Đã tham gia lớp "${joinRes.name}"`,
          })
        } catch {
          toast.success("Đăng ký tài khoản thành công!", {
            description: "Chưa thể tham gia lớp — bạn có thể nhập mã lớp lại ở trang Lớp học.",
          })
        }
      } else {
        toast.success("Đăng ký tài khoản thành công!", {
          description: "Chào mừng bạn đến với IELTS LOVERs",
        })
      }

      router.replace("/student")
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setFormError("Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.")
        return
      }
      setFormError(formatApiError(err, "Đã xảy ra lỗi. Vui lòng thử lại."))
    }
  }

  if (pendingNotice) {
    return (
      <Card className="p-5 sm:p-6">
        <CardHeader className="items-center text-center mb-4 gap-2">
          <div className="flex size-10 items-center justify-center rounded-lg border border-[var(--pending-border)] bg-[var(--pending-bg)] text-[var(--pending)]">
            <IconClockHour4 className="size-5" aria-hidden />
          </div>
          <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
            Đăng ký đang chờ duyệt
          </h1>
          <CardDescription className="text-xs leading-relaxed">
            {pendingNotice}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/60 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <IconCircleCheck className="size-4 shrink-0 text-[var(--success)]" aria-hidden />
              <span>Thông tin đã ghi nhận</span>
            </div>
            <p className="text-muted-foreground">
              Email: <span className="font-mono text-foreground">{email}</span>
            </p>
            {classCode && (
              <p className="text-muted-foreground">
                Mã lớp đăng ký:{" "}
                <span className="font-mono font-semibold text-foreground">{classCode}</span>{" "}
                (sẽ tự động thêm vào lớp khi được duyệt)
              </p>
            )}
          </div>

          <Button variant="default" asChild className="w-full">
            <Link href="/login">Quay lại trang đăng nhập</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader className="items-center text-center mb-4">
        <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
          Tạo tài khoản học viên
        </h1>
        <CardDescription className="text-xs">
          Bắt đầu luyện thi IELTS trực tuyến cùng giáo viên của bạn
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleRegister}>
        <CardContent className="flex flex-col gap-4">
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

          <FieldGroup className="gap-3.5">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="fullName" className="text-xs">
                Họ và tên
              </FieldLabel>
              <Input
                id="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn An"
                required
              />
            </Field>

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
              <FieldLabel htmlFor="password" className="text-xs">
                Mật khẩu (≥ 8 ký tự)
              </FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
              />
            </Field>

            <Field className="gap-1.5">
              <FieldLabel htmlFor="classCode" className="text-xs">
                Mã lớp học (nếu có lời mời)
              </FieldLabel>
              <Input
                id="classCode"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                placeholder="VD: FOUND1"
                maxLength={6}
                className="font-mono uppercase"
              />
              <FieldDescription className="text-xs">
                Bỏ trống nếu bạn tự luyện tập cá nhân.
              </FieldDescription>
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            variant="default"
            className="w-full"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending && <Spinner data-icon="inline-start" aria-hidden />}
            <span>{registerMutation.isPending ? "Đang tạo tài khoản..." : "Đăng ký học"}</span>
          </Button>

          <GoogleSignInButton
            pendingClassCode={classCode.trim().toUpperCase() || undefined}
            label="Đăng nhập bằng Google"
            onPendingApproval={(msg, googleEmail) => {
              if (googleEmail) setEmail(googleEmail)
              setPendingNotice(msg)
              toast.success("Đã gửi yêu cầu đăng ký", { description: msg })
            }}
            onError={(msg) => setFormError(msg)}
          />
        </CardContent>
      </form>

      <CardFooter className="justify-center gap-1 text-xs text-muted-foreground">
        <span>Đã có tài khoản?</span>
        <Link href="/login" className="font-medium text-primary hover:underline">
          Đăng nhập
        </Link>
      </CardFooter>
    </Card>
  )
}
