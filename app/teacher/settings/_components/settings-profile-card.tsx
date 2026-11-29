"use client"

import * as React from "react"
import { IconCircleCheck } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { initials } from "@/lib/format"

export interface SettingsProfileCardProps {
  isAdmin: boolean
  fullName: string
  phone: string
  email: string
  isPending: boolean
  onFullNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
}

export function SettingsProfileCard({
  isAdmin,
  fullName,
  phone,
  email,
  isPending,
  onFullNameChange,
  onPhoneChange,
  onSubmit,
}: SettingsProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{isAdmin ? "Hồ sơ quản trị viên" : "Hồ sơ giáo viên"}</CardTitle>
        <CardDescription className="text-xs">
          {isAdmin
            ? "Thông tin tài khoản quản trị hệ thống."
            : "Thông tin hiển thị với học sinh."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-base font-bold text-primary-foreground">
            {initials(fullName || (isAdmin ? "AD" : "GV"))}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {fullName || (isAdmin ? "Quản trị viên" : "Giáo viên")}
            </p>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "Quản trị viên · IELTS LOVERs" : "Giáo viên · IELTS LOVERs"}
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="settings-full-name" className="text-xs">
                  Họ và tên
                </FieldLabel>
                <Input
                  id="settings-full-name"
                  value={fullName}
                  onChange={(e) => onFullNameChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="settings-phone" className="text-xs">
                  Số điện thoại
                </FieldLabel>
                <Input
                  id="settings-phone"
                  value={phone}
                  onChange={(e) => onPhoneChange(e.target.value)}
                  className="h-9 font-mono text-sm tabular-nums"
                />
              </Field>
            </div>
            <Field data-disabled>
              <FieldLabel htmlFor="settings-email" className="text-xs">
                Email
              </FieldLabel>
              <Input
                id="settings-email"
                value={email}
                readOnly
                disabled
                className="h-9 font-mono text-sm"
              />
            </Field>
          </FieldGroup>

          <div className="flex justify-end border-t border-border pt-3">
            <Button
              type="submit"
              variant="default"
              size="sm"
              className="font-semibold"
              disabled={isPending || !fullName.trim()}
              title={!fullName.trim() ? "Họ tên không được để trống" : undefined}
            >
              <IconCircleCheck data-icon="inline-start" aria-hidden />
              <span>{isPending ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
