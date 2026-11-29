"use client"

import * as React from "react"
import { IconKey, IconLock } from "@tabler/icons-react"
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

export interface SettingsPasswordCardProps {
  currentPassword: string
  newPassword: string
  confirmPassword: string
  passwordError: string | null
  isPending: boolean
  onCurrentPasswordChange: (value: string) => void
  onNewPasswordChange: (value: string) => void
  onConfirmPasswordChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
}

export function SettingsPasswordCard({
  currentPassword,
  newPassword,
  confirmPassword,
  passwordError,
  isPending,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}: SettingsPasswordCardProps) {
  return (
    <Card id="password">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconLock size={16} className="text-primary" aria-hidden />
          <span>Đổi mật khẩu</span>
        </CardTitle>
        <CardDescription className="text-xs">
          Nên đổi mật khẩu định kỳ để bảo mật tài khoản.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FieldGroup className="gap-4">
            <Field data-invalid={passwordError ? "true" : undefined}>
              <FieldLabel htmlFor="settings-current-password" className="text-xs">
                Mật khẩu hiện tại
              </FieldLabel>
              <Input
                id="settings-current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => onCurrentPasswordChange(e.target.value)}
                className="h-9 text-sm"
                aria-invalid={!!passwordError}
              />
              {passwordError && (
                <FieldError className="text-xs">{passwordError}</FieldError>
              )}
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="settings-new-password" className="text-xs">
                  Mật khẩu mới
                </FieldLabel>
                <Input
                  id="settings-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => onNewPasswordChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="settings-confirm-password" className="text-xs">
                  Xác nhận mật khẩu mới
                </FieldLabel>
                <Input
                  id="settings-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => onConfirmPasswordChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </Field>
            </div>
          </FieldGroup>

          <div className="flex justify-end border-t border-border pt-3">
            <Button
              type="submit"
              variant="default"
              size="sm"
              className="font-semibold"
              disabled={isPending || !currentPassword || !newPassword}
              title={
                !currentPassword || !newPassword
                  ? "Nhập đầy đủ mật khẩu hiện tại và mật khẩu mới"
                  : undefined
              }
            >
              <IconKey data-icon="inline-start" aria-hidden />
              <span>{isPending ? "Đang đổi..." : "Đổi mật khẩu"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
