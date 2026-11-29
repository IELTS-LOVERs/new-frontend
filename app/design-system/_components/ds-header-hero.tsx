"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useTheme } from "next-themes"
import { IconChevronRight, IconClockHour4, IconMoon, IconSun } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { DS_NAV_ITEMS } from "./ds-data"

export function DsHeader({ activeNav }: { activeNav: string }) {
  const { setTheme, resolvedTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const currentTheme = mounted ? resolvedTheme : "light"

  return (
    <header className="nav ds-nav">
      <div className="wrap">
        <a className="skip-link" href="#main-content" aria-label="Bỏ qua điều hướng">
          Bỏ qua điều hướng
        </a>

        <Link
          href="/"
          aria-label="Trang chủ IELTS LOVERs"
          className="nav__logo inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground"
        >
          <Image
            src="/logo.png"
            alt="Logo IELTS LOVERs"
            width={36}
            height={22}
            className="h-[22px] w-auto shrink-0"
            priority
          />
          <span className="hidden sm:inline">IELTS LOVERs</span>
        </Link>

        <nav aria-label="Điều hướng Design System" className="hidden lg:flex items-center gap-6">
          {DS_NAV_ITEMS.map((item) => {
            const isCurrent = activeNav === item.id
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isCurrent ? "location" : undefined}
                className={cn(
                  "border-b-2 py-1 text-sm font-medium transition-colors",
                  isCurrent
                    ? "border-primary font-semibold text-primary"
                    : "border-transparent text-foreground hover:text-primary"
                )}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="nav__actions flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
            aria-label={currentTheme === "dark" ? "Đổi sang nền sáng" : "Đổi sang nền tối"}
          >
            {currentTheme === "dark" ? (
              <IconSun data-icon="inline-start" aria-hidden />
            ) : (
              <IconMoon data-icon="inline-start" aria-hidden />
            )}
            <span className="hidden min-[400px]:inline">
              {currentTheme === "dark" ? "Nền sáng" : "Nền tối"}
            </span>
          </Button>

          <Button variant="default" asChild>
            <Link href="/student">Vào học thử</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}

export function DsHero() {
  return (
    <section className="hero ds-hero" data-enter="on">
        <div className="wrap">
          <div className="hero-text ds-grid-12 items-start">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-6">
              <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Sapphire Studio & Warm Ivory · Phiên bản 2.0
              </span>

              <h1 className="ds-h1 text-foreground">
                Hệ thống Giao diện Luyện thi IELTS.
              </h1>

              <p className="hero__lead ds-body max-w-[48ch] text-text-secondary">
                Kỷ luật bề mặt phẳng #F8F9FB, điểm nhấn Sapphire #1749B8, bộ chữ Google Sans và Newsreader tiếng Việt cho trang giới thiệu lẫn phòng thi trên máy tính.
              </p>

              <div className="btn-row flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" variant="default" asChild>
                  <Link href="/student">
                    <span>Vào học thử</span>
                    <IconChevronRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <a href="#components">Xem thành phần</a>
                </Button>
              </div>

              <div className="mt-6 hidden grid-cols-3 gap-4 border-t border-border pt-5 font-mono tabular-nums lg:grid">
                <div>
                  <span className="block text-xs text-muted-foreground">Tương phản mực</span>
                  <span className="text-lg font-semibold text-foreground">17.8 : 1</span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">Bề mặt phòng thi</span>
                  <span className="text-lg font-semibold text-foreground">3 chế độ</span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">Ngữ liệu đọc</span>
                  <span className="text-lg font-semibold text-foreground">Newsreader</span>
                </div>
              </div>
            </div>

            {/* Zero headings inside [data-ui="hero-exam-preview"] per page.test.tsx */}
            <div
              data-ui="hero-exam-preview"
              className="hero__window min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] lg:col-span-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border bg-bg-subtle px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Image
                    src="/logo.png"
                    alt="Biểu trưng IELTS LOVERs"
                    width={24}
                    height={15}
                    className="h-[15px] w-auto shrink-0"
                  />
                  <span className="truncate font-mono text-xs font-semibold text-foreground">
                    Reading Mock 04
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                    <IconClockHour4 className="size-3.5" aria-hidden />
                    48:32
                  </span>
                  <span className="hidden items-center rounded-md border border-[var(--success-border)] bg-[var(--success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--success)] sm:inline-flex">
                    Đã lưu 0ms
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="exam-theme-cream flex flex-col gap-2.5 border-b border-border bg-background p-4 text-foreground sm:col-span-7 sm:border-r sm:border-b-0 sm:p-5">
                  <span className="block font-mono text-xs font-medium text-muted-foreground">
                    BÀI ĐỌC 01 · GIẤY CREAM
                  </span>
                  <p className="font-serif text-lg font-medium leading-snug text-foreground">
                    Maritime Trade Across the Monsoon Belt
                  </p>
                  <p className="exam-prose text-[15px] leading-[1.7] text-foreground">
                    Recent archival findings confirm that{" "}
                    <mark>seasonal coastal navigation</mark>{" "}
                    sustained reliable scholarly exchange across Indian Ocean ports long before steamships arrived.
                  </p>
                </div>

                <div className="hidden flex-col justify-between gap-4 bg-surface p-4 sm:col-span-5 sm:flex">
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                        Câu 13–16 / 40
                      </span>
                      <span className="rounded-sm bg-bg-subtle px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                        T / F / NG
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground">
                      13. Coastal vessels sailed dependably across predictable monsoon seasons.
                    </p>
                    <div className="rounded-md border border-border bg-bg-subtle/70 p-2 text-xs text-foreground">
                      Đã chọn: <strong className="font-semibold">TRUE</strong> · Tự lưu 2s
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 border-t border-border pt-2.5 font-mono text-xs tabular-nums">
                    <span className="flex h-7 items-center justify-center rounded-sm bg-primary font-semibold text-primary-foreground">
                      13
                    </span>
                    <span className="flex h-7 items-center justify-center rounded-sm border border-border bg-bg-subtle text-foreground">
                      14
                    </span>
                    <span className="flex h-7 items-center justify-center rounded-sm border border-border bg-bg-subtle text-foreground">
                      15
                    </span>
                    <span className="flex h-7 items-center justify-center rounded-sm border border-border bg-bg-subtle text-foreground">
                      16
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden items-center justify-between border-t border-border bg-bg-subtle px-4 py-2.5 text-xs lg:flex">
                <span className="font-medium text-foreground">Sapphire #1749B8 · Warm Ivory · Không sắc tím</span>
                <span className="font-mono font-semibold text-primary">Tỷ lệ đọc 14.5 : 1</span>
              </div>
            </div>
          </div>
        </div>
      </section>
  )
}
