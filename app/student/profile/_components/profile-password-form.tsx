"use client"

import * as React from "react"
import { IconKey, IconLock } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useChangePasswordMutation } from "@/hooks/use-auth"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"

export function ProfilePasswordForm() {
  const changePasswordMutation = useChangePasswordMutation()
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [oldPasswordError, setOldPasswordError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setOldPasswordError(null)

    if (newPassword.length < 8) {
      toast.error("Mật khẩu mới cần tối thiểu 8 ký tự")
      return
    }

    try {
      await changePasswordMutation.mutateAsync({
        oldPassword: currentPassword,
        newPassword,
      })
      toast.success("Đã đổi mật khẩu", {
        description: "Bạn sẽ cần đăng nhập lại trên các thiết bị khác.",
      })
      setCurrentPassword("")
      setNewPassword("")
    } catch (err) {
      const msg = formatApiError(err, "Vui lòng thử lại.")
      if (err instanceof ApiError && err.code === "OLD_PASSWORD_INCORRECT") {
        setOldPasswordError(msg || "Mật khẩu hiện tại không đúng.")
      } else if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        toast.error("Mật khẩu không hợp lệ", { description: msg })
      } else {
        toast.error("Không thể đổi mật khẩu", { description: msg })
      }
    }
  }

  return (
    <Card id="password" padding="default" className="scroll-mt-20">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="flex items-center gap-2">
          <IconLock className="size-4 text-primary" aria-hidden />
          <span>Đổi mật khẩu</span>
        </CardTitle>
        <CardDescription>
          Sử dụng mật khẩu mạnh tối thiểu 8 ký tự.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(oldPasswordError) || undefined}>
                <FieldLabel htmlFor="current-password">Mật khẩu hiện tại</FieldLabel>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value)
                    if (oldPasswordError) setOldPasswordError(null)
                  }}
                  disabled={changePasswordMutation.isPending}
                  aria-invalid={Boolean(oldPasswordError) || undefined}
                  required
                />
                {oldPasswordError && <FieldError>{oldPasswordError}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="new-password">Mật khẩu mới</FieldLabel>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={changePasswordMutation.isPending}
                  required
                />
              </Field>
            </div>
          </FieldGroup>

          <div className="flex justify-end">
            <Button type="submit" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <IconKey data-icon="inline-start" aria-hidden />
              )}
              <span>
                {changePasswordMutation.isPending ? "Đang đổi…" : "Đổi mật khẩu"}
              </span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
