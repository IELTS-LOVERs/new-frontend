"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ColorPair } from "./ds-helpers"
import {
  COLOR_ROLE_PAIRS,
  ELEVATION_LEVELS,
  PALETTE_SWATCHES,
  RADIUS_STEPS,
  SKILL_CHART_TOKENS,
  TYPE_SPECIMENS,
} from "./ds-data"

type PreviewTypeMode = "editorial" | "product" | "exam"

export function DsFoundations() {
  const { resolvedTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const currentTheme = mounted ? resolvedTheme : "light"
  const [typeMode, setTypeMode] = React.useState<PreviewTypeMode>("editorial")

  return (
    <section id="foundations" className="section ds-section">
      <div className="wrap ds-stack-lg">
        <div className="ds-section-head max-w-3xl">
          <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
            01 · Nền tảng Hệ thống
          </span>
          <h2 className="ds-h2 text-foreground">
            Màu sắc, Kiểu chữ, Bo góc & Độ nổi Bề mặt
          </h2>
          <p className="ds-body text-text-secondary">
            Mỗi token được gán vai trò cụ thể: phân tách nền làm việc #F8F9FB với bề mặt thẻ trắng #FFFFFF, giữ độ tương phản WCAG AA+ và loại bỏ hoàn toàn sắc tím.
          </p>
        </div>

        {/* Color Roles + Contrast Pairs */}
        <div className="flex flex-col gap-4">
          <h3 className="ds-h3 text-foreground">
            Vai trò Màu & Kiểm định Tương phản Trực tiếp
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COLOR_ROLE_PAIRS.map((pair) => (
              <ColorPair
                key={`${pair.background}-${pair.foreground}`}
                name={pair.name}
                background={pair.background}
                foreground={pair.foreground}
              />
            ))}
          </div>
        </div>

        {/* Proposal C Refined Palette + 4-Skill Chart Hues */}
        <div className="flex flex-col gap-4">
          <h3 className="ds-h3 text-foreground">
            Bảng màu Proposal C Refined & 4 Kỹ năng IELTS
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
              {PALETTE_SWATCHES.map((sw) => (
                <div
                  key={sw.token}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface p-3.5 shadow-[var(--elevation-card)]"
                >
                  <div className={cn("flex h-12 items-end justify-between rounded-md px-3 py-2", sw.previewClass)}>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {currentTheme === "dark" ? sw.hexDark : sw.hexLight}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-foreground">{sw.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{sw.token}</span>
                    <p className="text-xs leading-relaxed text-text-secondary">{sw.role}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] lg:col-span-4">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-foreground">
                  4 Kỹ năng IELTS (Colorblind-safe)
                </span>
                <p className="text-xs text-muted-foreground">
                  Không dùng dải tím 265°–325° trên biểu đồ hoặc huy hiệu.
                </p>
              </div>
              <ul className="divide-y divide-border text-sm">
                {SKILL_CHART_TOKENS.map((item) => (
                  <li key={item.token} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
                      <span
                        className="size-3 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: `var(${item.token})` }}
                        aria-hidden
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{item.token}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Typography Specimen */}
        <div className="flex flex-col gap-4">
          <h3 className="ds-h3 text-foreground">
            Hệ Chữ Song ngữ: Google Sans, Google Sans Code & Newsreader
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] lg:col-span-7">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Token</TableHead>
                    <TableHead>Thông số</TableHead>
                    <TableHead>Mẫu hiển thị</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TYPE_SPECIMENS.map((row) => (
                    <TableRow key={row.token}>
                      <TableCell className="font-medium text-foreground whitespace-normal">
                        <div>{row.token}</div>
                        <div className="text-xs font-normal text-muted-foreground">{row.use}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        {row.spec}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className={cn("block truncate max-w-[26ch] text-foreground", row.className)}>
                          {row.sample}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div
              data-ui="bilingual-type-specimen"
              className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] lg:col-span-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <span className="font-mono text-xs font-semibold text-foreground">
                  Kiểm thử Dấu tiếng Việt
                </span>
                <Tabs
                  value={typeMode}
                  onValueChange={(v) => setTypeMode(v as PreviewTypeMode)}
                >
                  <TabsList>
                    <TabsTrigger value="editorial">Newsreader</TabsTrigger>
                    <TabsTrigger value="product">Google Sans</TabsTrigger>
                    <TabsTrigger value="exam">Giấy Cream</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <div
                className={cn(
                  "flex flex-col gap-2.5 rounded-md border border-border p-4 transition-colors",
                  typeMode === "exam"
                    ? "exam-theme-cream bg-background text-foreground"
                    : "bg-bg-subtle/60 text-foreground"
                )}
              >
                <p
                  className={cn(
                    "text-lg leading-snug",
                    typeMode === "product" ? "font-sans font-semibold" : "font-serif font-medium"
                  )}
                >
                  Đọc sâu ngữ liệu học thuật: Trật tự dấu thanh tiếng Việt giữ nhịp dòng êm mắt.
                </p>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Từ khóa dấu hỏi, dấu ngã, dấu nặng như “luyện đề chuẩn xác, ngữ điệu vững vàng” hiển thị đồng bộ trên 1440px và 390px.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-border pt-3 font-mono tabular-nums">
                <div>
                  <span className="block text-xs text-muted-foreground">Đồng hồ</span>
                  <span className="text-lg font-semibold text-foreground">59:48</span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">Band</span>
                  <span className="text-lg font-semibold text-foreground">8.0 C1</span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">Độ rộng</span>
                  <span className="text-lg font-semibold text-foreground">65ch</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Radius & Elevation Ladders */}
        <div className="flex flex-col gap-4">
          <h3 className="ds-h3 text-foreground">
            Thang Bo góc (4/6/8/10–12px) & Độ nổi Bề mặt
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)]">
              {RADIUS_STEPS.map((step) => (
                <div
                  key={step.token}
                  className="flex items-start gap-3 rounded-md border border-border bg-background p-3"
                >
                  <div
                    className={cn(
                      "size-9 shrink-0 border border-primary/50 bg-primary-soft",
                      step.className
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {step.px} · {step.token}
                    </span>
                    <span className="text-xs text-muted-foreground">{step.usage}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              {ELEVATION_LEVELS.map((lvl) => (
                <div
                  key={lvl.name}
                  style={lvl.style}
                  className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-3"
                >
                  <span className="text-xs font-semibold text-foreground">{lvl.name}</span>
                  <span className="font-mono text-xs text-primary">{lvl.token}</span>
                  <span className="text-xs text-muted-foreground">{lvl.usage}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
