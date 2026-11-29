"use client"

import Link from "next/link"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import type { User } from "@/lib/api/types"

export function LandingHeader({
  user,
  roleLabel,
}: {
  user: User | null
  roleLabel: string
}) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95">
      <a className="skip-link" href="#main-content">
        Bỏ qua điều hướng
      </a>
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <BrandLogo href="/" />

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-7 text-sm font-medium text-foreground md:flex"
        >
          <Link
            href="#features"
            className="inline-flex min-h-10 items-center transition-colors hover:text-primary"
          >
            Trải nghiệm thi
          </Link>
          <Link
            href="#students"
            className="inline-flex min-h-10 items-center transition-colors hover:text-primary"
          >
            Dành cho Học sinh
          </Link>
          <Link
            href="#teachers"
            className="inline-flex min-h-10 items-center transition-colors hover:text-primary"
          >
            Dành cho Giáo viên
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user ? (
            <Button variant="default" size="sm" className="sm:h-9 sm:px-3.5" asChild>
              <Link href={getDefaultDashboardForRole(user.role)}>
                Vào bảng điều khiển ({roleLabel})
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" className="px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-sm" asChild>
                <Link href="/login">Đăng nhập</Link>
              </Button>
              <Button variant="default" size="sm" className="px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-sm" asChild>
                <Link href="/student">Bắt đầu học</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
