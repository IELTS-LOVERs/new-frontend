"use client"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCreateUserMutation } from "@/hooks/use-admin"
import { formatApiError } from "@/lib/api/error-messages"
import { IconCopy, IconRefresh, IconUserPlus } from "@tabler/icons-react"
import {
  copyPasswordToClipboard,
  randomPassword,
  validateAdminPassword,
} from "../user-helpers"

export interface CreateTeacherDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTeacherDialog({ open, onOpenChange }: CreateTeacherDialogProps) {
  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [password, setPassword] = React.useState(() => randomPassword())
  const createUser = useCreateUserMutation()

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && createUser.isPending) return
    if (!nextOpen) {
      setFullName("")
      setEmail("")
      setPhone("")
      setPassword(randomPassword())
    } else if (!password) {
      setPassword(randomPassword())
    }
    onOpenChange(nextOpen)
  }

  const handleCopyPassword = async () => {
    if (!password) return
    await copyPasswordToClipboard(password, "Đã sao chép mật khẩu tạm thời")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (createUser.isPending) return
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    const trimmedPhone = phone.trim()

    if (trimmedName.length < 2) {
      toast.error("Họ tên tối thiểu 2 ký tự")
      return
    }
    if (!trimmedEmail) {
      toast.error("Vui lòng nhập email")
      return
    }
    const passwordError = validateAdminPassword(
      password,
      "Mật khẩu tạm thời tối thiểu 8 ký tự"
    )
    if (passwordError) {
      toast.error(passwordError)
      return
    }

    createUser.mutate(
      {
        email: trimmedEmail,
        fullName: trimmedName,
        phone: trimmedPhone || undefined,
        role: "teacher",
        password,
      },
      {
        onSuccess: () => {
          toast.success(`Đã tạo tài khoản giáo viên ${trimmedName}`, {
            description:
              "Tài khoản đã được kích hoạt. Hãy gửi mật khẩu tạm thời cho giáo viên để đăng nhập.",
          })
          handleOpenChange(false)
        },
        onError: (error) =>
          toast.error(formatApiError(error, "Không tạo được tài khoản.")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md"
        showCloseButton={!createUser.isPending}
        onEscapeKeyDown={(e) => {
          if (createUser.isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (createUser.isPending) e.preventDefault()
        }}
      >
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">
              Tạo tài khoản giáo viên
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tài khoản giáo viên được kích hoạt ngay sau khi tạo. Hãy sao chép mật khẩu tạm thời để
              gửi cho giáo viên.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="teacher-full-name" className="text-xs">
                Họ và tên
              </Label>
              <Input
                id="teacher-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Mạnh Hùng"
                className="h-9 text-sm"
                disabled={createUser.isPending}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="teacher-email" className="text-xs">
                Email
              </Label>
              <Input
                id="teacher-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hung.nguyen@ieltslovers.com"
                className="h-9 text-sm"
                disabled={createUser.isPending}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="teacher-phone" className="text-xs">
                Số điện thoại (tuỳ chọn)
              </Label>
              <Input
                id="teacher-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="h-9 text-sm"
                disabled={createUser.isPending}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="teacher-temp-password" className="text-xs">
                Mật khẩu tạm thời
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="teacher-temp-password"
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  minLength={8}
                  className="h-9 font-mono text-sm"
                  disabled={createUser.isPending}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                  disabled={createUser.isPending}
                  onClick={() => setPassword(randomPassword())}
                >
                  <IconRefresh size={14} aria-hidden />
                  <span>Tạo lại</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                  disabled={createUser.isPending}
                  onClick={handleCopyPassword}
                >
                  <IconCopy size={14} aria-hidden />
                  <span>Sao chép</span>
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={createUser.isPending}
              onClick={() => handleOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" className="gap-2 font-semibold" disabled={createUser.isPending}>
              <IconUserPlus size={15} aria-hidden />
              {createUser.isPending ? "Đang tạo..." : "Tạo tài khoản"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
