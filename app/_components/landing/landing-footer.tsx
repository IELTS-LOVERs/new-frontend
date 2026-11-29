import Link from "next/link"
import { BrandLogo } from "@/components/layout/brand-logo"

export function LandingFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface py-8">
      <div className="container mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <BrandLogo href="/" compact />
        <span className="text-sm font-medium text-foreground">IELTS LOVERs</span>
        <div className="flex items-center gap-5">
          <Link
            href="/student"
            className="inline-flex min-h-10 items-center text-foreground transition-colors hover:text-primary"
          >
            Học sinh
          </Link>
          <Link
            href="/teacher"
            className="inline-flex min-h-10 items-center text-foreground transition-colors hover:text-primary"
          >
            Giáo viên
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center text-foreground transition-colors hover:text-primary"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    </footer>
  )
}
