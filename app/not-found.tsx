"use client"

import Link from "next/link"
import {
  IconArrowLeft,
  IconFileUnknown,
  IconHome,
  IconLogin,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import { useAuthStore } from "@/stores/auth.store"

export default function NotFoundPage() {
  const user = useAuthStore((s) => s.user)
  const dashboardHref = user ? getDefaultDashboardForRole(user.role) : "/"
  const primaryHref = user ? dashboardHref : "/"
  const primaryLabel = user ? "Về bảng điều khiển" : "Về trang chủ"

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-6">
        <BrandLogo href={primaryHref} size="md" />
      </div>

      <Card className="w-full max-w-md border-border bg-surface">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
              <IconFileUnknown className="size-4" aria-hidden />
            </span>
            <Badge variant="outline" className="font-mono tabular-nums">
              Mã lỗi 404
            </Badge>
          </div>
          <h1
            data-slot="card-title"
            className="font-heading text-lg font-semibold leading-tight text-foreground"
          >
            Không tìm thấy trang
          </h1>
          <CardDescription>
            Đường dẫn bạn truy cập không tồn tại, đã đổi vị trí hoặc bạn không có quyền mở trang này.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Vui lòng kiểm tra lại địa chỉ hoặc quay về trang chính theo tài khoản của bạn.
          </p>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center gap-2 pt-2">
          <Button variant="default" asChild>
            <Link href={primaryHref}>
              {user ? (
                <IconArrowLeft data-icon="inline-start" aria-hidden />
              ) : (
                <IconHome data-icon="inline-start" aria-hidden />
              )}
              {primaryLabel}
            </Link>
          </Button>

          {user ? (
            <Button variant="outline" asChild>
              <Link href="/">
                <IconHome data-icon="inline-start" aria-hidden />
                Về trang chủ
              </Link>
            </Button>
          ) : (
            <Button variant="outline" asChild>
              <Link href="/login">
                <IconLogin data-icon="inline-start" aria-hidden />
                Đăng nhập
              </Link>
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
