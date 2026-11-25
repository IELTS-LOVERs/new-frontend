"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardHeader,
  CardContent,
  CardAction,
  CardFooter,
} from "@/components/ui/card"
import { ListRow } from "@/components/shared/list-row"
import { EmptyState } from "@/components/shared/empty-state"
import {
  SubmissionStatusBadge,
  ExamStatusBadge,
  AssignmentStatusBadge,
  WritingPendingBadge,
  SuspiciousBadge,
} from "@/components/shared/status-badge"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  IconAlertTriangle,
  IconAward,
  IconBook,
  IconChevronRight,
  IconCircleCheck,
  IconClock,
  IconClockHour4,
  IconEdit,
  IconEye,
  IconFile,
  IconMoon,
  IconPencil,
  IconPlayerPlay,
  IconPlus,
  IconSun,
  IconVolume,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"

type PreviewPaperMode = "light" | "cream" | "dark"
type PreviewTypeMode = "editorial" | "product" | "exam"

const NAV_ITEMS = [
  { id: "tokens", label: "Hệ màu" },
  { id: "type", label: "Chữ viết" },
  { id: "controls", label: "Điều khiển" },
  { id: "surfaces", label: "Phòng thi" },
] as const

const COLOR_SWATCHES = [
  {
    name: "Mực Học thuật",
    token: "--foreground",
    hexLight: "#11161d",
    hexDark: "#f3f5f8",
    contrast: "18.16 : 1",
    role: "Thân chữ & tiêu đề chính",
    swatchBg: "bg-[#11161d] text-white dark:bg-[#f3f5f8] dark:text-[#0b0e14]",
    icon: IconBook,
  },
  {
    name: "Oxford Cobalt",
    token: "--primary",
    hexLight: "#1644b8",
    hexDark: "#6096ff",
    contrast: "8.23 : 1",
    role: "Nút CTA chính & focus ring",
    swatchBg: "bg-primary text-primary-foreground",
    icon: IconPlayerPlay,
  },
  {
    name: "Oxford Slate-Navy",
    token: "--brand-navy",
    hexLight: "#2e3947",
    hexDark: "#d7e0ec",
    contrast: "11.72 : 1",
    role: "Khiên LOGO.png & chuẩn C2",
    swatchBg: "bg-[#2e3947] text-white dark:bg-[#d7e0ec] dark:text-[#0b0e14]",
    icon: IconAward,
  },
  {
    name: "Academic Brass",
    token: "--brand-brass",
    hexLight: "#7d521b",
    hexDark: "#e2be8f",
    contrast: "6.79 : 1",
    role: "Highlight & huy hiệu C2",
    swatchBg: "bg-[#fdf8ef] text-[#7d521b] border border-[#d8b07e] dark:bg-[#2a2115] dark:text-[#e2be8f]",
    icon: IconPencil,
  },
] as const

const CONTRAST_ROWS = [
  { pair: "Thân chữ trên nền trắng", tokens: "#11161d / #ffffff", ratio: "18.16 : 1", level: "AAA" },
  { pair: "Nhãn phụ trên nền trắng", tokens: "#525d6c / #ffffff", ratio: "6.69 : 1", level: "AA+" },
  { pair: "Chữ trắng trên Oxford Cobalt", tokens: "#ffffff / #1644b8", ratio: "8.23 : 1", level: "AAA" },
  { pair: "Highlight Brass trên nền kem", tokens: "#7d521b / #fdf8ef", ratio: "6.41 : 1", level: "AA+" },
  { pair: "Ngữ liệu trên Paper Cream", tokens: "#2d2a26 / #faf8f5", ratio: "13.47 : 1", level: "AAA" },
] as const

const RADIUS_STEPS = [
  { scale: "4px · Tag mã câu", usage: "Nhãn câu hỏi Q1–Q40" },
  { scale: "8px · Sub-panel", usage: "Ô đáp án & khung con" },
  { scale: "12px · Button / Card", usage: "Nút thao tác & trường nhập" },
  { scale: "16px · Frame", usage: "Cửa sổ thi & hộp thoại" },
] as const

const PALETTE_QUESTIONS = [
  { num: 1, answered: true, flagged: false },
  { num: 2, answered: true, flagged: false },
  { num: 3, answered: true, flagged: true },
  { num: 4, answered: false, flagged: false },
  { num: 5, answered: true, flagged: false },
  { num: 6, answered: false, flagged: false },
  { num: 7, answered: true, flagged: false },
  { num: 8, answered: false, flagged: false },
] as const

export function DesignSystemShowcase() {
  const { setTheme, resolvedTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  const [activeNav, setActiveNav] = React.useState<string>("tokens")
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [selectedExamMode, setSelectedExamMode] = React.useState<"practice" | "real">("real")
  const [paperMode, setPaperMode] = React.useState<PreviewPaperMode>("cream")
  const [typeMode, setTypeMode] = React.useState<PreviewTypeMode>("editorial")
  const [activeQuestion, setActiveQuestion] = React.useState<number>(3)
  const [answerChoice, setAnswerChoice] = React.useState<"TRUE" | "FALSE" | "NOT GIVEN">("NOT GIVEN")

  const currentTheme = mounted ? resolvedTheme : "light"

  React.useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id)
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!sections.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) {
          setActiveNav(visible.target.id)
        }
      },
      { threshold: [0.25, 0.55] }
    )

    sections.forEach((sec) => observer.observe(sec))
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <header className="nav ds-nav">
        <div className="wrap">
          <a
            className="skip-link"
            href="#main-content"
            aria-label="Skip to content — Bỏ qua điều hướng"
          >
            Bỏ qua điều hướng
          </a>

          <Link
            href="/"
            aria-label="Trang chủ IELTS LOVERs"
            className="nav__logo inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-foreground"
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
            {NAV_ITEMS.map((item) => {
              const isCurrent = activeNav === item.id
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isCurrent ? "location" : undefined}
                  className={cn(
                    "py-1 text-[15px] font-medium transition-colors border-b-2",
                    isCurrent
                      ? "border-primary text-primary font-semibold"
                      : "border-transparent text-foreground hover:text-primary"
                  )}
                >
                  {item.label}
                </a>
              )
            })}
          </nav>

          <div className="nav__actions flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
              aria-label={currentTheme === "dark" ? "Đổi sang nền sáng" : "Đổi sang nền tối"}
              className="btn btn--secondary px-3 sm:px-4"
            >
              {currentTheme === "dark" ? <IconSun size={18} aria-hidden /> : <IconMoon size={18} aria-hidden />}
              <span className="hidden min-[400px]:inline">
                {currentTheme === "dark" ? "Đổi nền sáng" : "Đổi nền tối"}
              </span>
            </button>

            <Link href="/student" className="btn btn--primary px-4">
              Vào học thử
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Screen 1: Hero */}
        <section className="hero ds-hero" data-enter="on">
          <div className="wrap">
            <div className="hero-text ds-grid-12 items-start">
              <div className="lg:col-span-6 min-w-0 flex flex-col gap-5">
                <span className="block font-mono text-[13px] font-medium text-foreground">
                  Hệ thống Thiết kế IELTS LOVERs · Phiên bản 1.0
                </span>

                <h1 className="ds-h1 text-foreground">
                  Hệ thống Giao diện Luyện thi IELTS.
                </h1>

                <p className="hero__lead ds-body text-foreground max-w-[48ch]">
                  Kỷ luật bề mặt phẳng, mực đọc tương phản cao và bộ chữ Newsreader tiếng Việt cho trang giới thiệu lẫn phòng thi Computer-delivered.
                </p>

                <div className="btn-row flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/student" className="btn btn--primary">
                    Vào học thử
                    <IconChevronRight size={18} aria-hidden />
                  </Link>
                  <a href="#controls" className="btn btn--secondary">
                    Xem thành phần
                  </a>
                </div>

                <div className="hidden lg:grid grid-cols-3 gap-4 border-t border-border pt-6 mt-8 font-mono tabular-nums">
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Tương phản mực</span>
                    <span className="text-[18px] font-semibold text-foreground">18.16 : 1</span>
                  </div>
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Bề mặt phòng thi</span>
                    <span className="text-[18px] font-semibold text-foreground">3 chế độ</span>
                  </div>
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Chữ tiếng Việt</span>
                    <span className="text-[18px] font-semibold text-foreground">Newsreader</span>
                  </div>
                </div>
              </div>

              <div
                data-ui="hero-exam-preview"
                className="hero__window lg:col-span-6 min-w-0 rounded-2xl border border-border bg-card overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Image
                      src="/logo.png"
                      alt="Biểu trưng IELTS LOVERs"
                      width={24}
                      height={15}
                      className="h-[15px] w-auto shrink-0"
                    />
                    <span className="font-mono text-[13px] font-semibold text-foreground">
                      Reading Mock 04
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-background border border-border px-2.5 py-1 font-mono text-[13px] font-semibold tabular-nums text-foreground">
                      <IconClockHour4 size={14} aria-hidden />
                      48:32
                    </span>
                    <span className="hidden sm:inline-flex items-center rounded-md bg-[#edf7f1] px-2.5 py-1 text-[13px] font-medium text-[#157347] dark:bg-[#10b981]/15 dark:text-[#34d399]">
                      Đã lưu
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-7 bg-[#faf8f5] text-[#2d2a26] p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#e4dfd6] space-y-2.5">
                    <span className="block font-mono text-[13px] font-medium text-[#645f57]">
                      PASSAGE 01 · PAPER CREAM
                    </span>
                    <h3 className="font-serif ds-h3 text-[#2d2a26]">
                      Maritime Trade Across the Monsoon Belt
                    </h3>
                    <p className="font-serif text-[16px] leading-[1.65] text-[#2d2a26]">
                      Recent archival findings confirm that{" "}
                      <mark className="rounded bg-[#fdf8ef] px-1 py-0.5 font-medium text-[#7d521b] ring-1 ring-[#d8b07e]">
                        seasonal coastal navigation
                      </mark>{" "}
                      sustained reliable scholarly exchange across Indian Ocean ports long before steamships arrived.
                    </p>
                    <p className="hidden lg:block font-serif text-[15px] leading-[1.6] text-[#2d2a26]">
                      Ledger tablets excavated along western estuaries list spices, timber, and inked manuscripts shipped cleanly on regular monsoon cycles.
                    </p>
                  </div>

                  <div className="hidden sm:flex sm:col-span-5 flex-col justify-between bg-card p-4 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[13px] font-semibold text-foreground tabular-nums">
                          Câu 13–16 / 40
                        </span>
                        <span className="rounded bg-muted px-2 py-0.5 text-[13px] font-medium text-muted-foreground">
                          T / F / NG
                        </span>
                      </div>
                      <p className="text-[14px] leading-snug text-foreground">
                        13. Coastal vessels sailed dependably across predictable monsoon seasons.
                      </p>
                      <div className="hidden lg:block rounded-lg border border-border bg-muted p-2.5 text-[13px] text-foreground">
                        Đã chọn: <strong className="font-semibold">TRUE</strong> · Tự lưu 10s
                      </div>
                      <p className="hidden lg:block text-[14px] leading-snug text-foreground">
                        14. Manuscript records were stored only in inland monasteries.
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-border font-mono text-[13px] tabular-nums">
                      <span className="flex h-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold">
                        13
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                        14
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                        15
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                        16
                      </span>
                    </div>
                  </div>
                </div>

                <div className="hidden lg:flex items-center justify-between border-t border-border bg-muted px-4 py-3 text-[13px]">
                  <span className="font-medium text-foreground">Oxford Navy · Paper Cream · Zero Violet</span>
                  <span className="font-mono font-semibold text-primary">Tỷ lệ đọc 13.47 : 1</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Scroll Moment + Synthesis Formula */}
        <section
          id="principles"
          className="section ds-section"
          data-moment="word-highlight"
          data-moment-opts='{"from": 1.0, "to": 0.82}'
        >
          <div className="wrap ds-stack-lg">
            <div className="ds-section-head max-w-4xl">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                01 · Tuyên ngôn Thẩm mỹ IELTS LOVERs
              </span>
              <h2 className="ds-h2 text-foreground">
                Nguyên tắc Thiết kế Phòng thi IELTS LOVERs
              </h2>
              <p className="mo-wh__text ds-h2">
                Giữ nền giấy tĩnh tại để thí sinh đọc sâu cùng <strong>Newsreader</strong> và <strong>Oxford Navy</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="ds-feature-card ds-card-col rounded-xl border border-border bg-card p-5">
                <div className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-primary">
                  <IconBook size={20} aria-hidden />
                </div>
                <h3 className="ds-h3 text-foreground">
                  Bề mặt Entry IELTS LOVERs
                </h3>
                <p className="ds-body text-foreground">
                  Kế thừa nhịp điềm tĩnh và trình diễn sản phẩm thật từ useorigin.com.
                </p>
              </div>

              <div className="ds-feature-card ds-card-col rounded-xl border border-border bg-card p-5">
                <div className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-primary">
                  <IconEye size={20} aria-hidden />
                </div>
                <h3 className="ds-h3 text-foreground">
                  Bảng Token IELTS LOVERs
                </h3>
                <p className="ds-body text-foreground">
                  Giữ kỷ luật nền trắng trên 93% và viền 1px từ render.com, bỏ sắc tím.
                </p>
              </div>

              <div className="ds-feature-card ds-card-col rounded-xl border border-border bg-card p-5">
                <div className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-primary">
                  <IconCircleCheck size={20} aria-hidden />
                </div>
                <h3 className="ds-h3 text-foreground">
                  Phòng thi Reading & Writing
                </h3>
                <p className="ds-body text-foreground">
                  Bảo toàn bộ lọc đa tầng và bố cục hai cột thực chiến từ youpass.vn.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 3: Color System & Contrast */}
        <section id="tokens" className="section ds-section">
          <div className="wrap ds-stack">
            <div className="ds-section-head max-w-3xl">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                02 · Hệ Token Màu IELTS LOVERs
              </span>
              <h2 className="ds-h2 text-foreground">
                Hệ Token Màu Oxford Navy & Brass IELTS LOVERs
              </h2>
              <p className="ds-body text-foreground">
                Mỗi biến màu trích từ khiên LOGO.png, đạt tương phản đọc từ 13.4:1 đến 18.1:1.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 sm:gap-6">
              {COLOR_SWATCHES.map((sw) => (
                <div key={sw.token} className="ds-swatch-card ds-card-col rounded-xl border border-border bg-card p-3 sm:p-4">
                  <div className={cn("flex items-center justify-between rounded-lg px-2.5 py-2 sm:px-3.5 sm:py-3", sw.swatchBg)}>
                    <sw.icon size={18} aria-hidden />
                    <span className="font-mono text-[13px] font-semibold tabular-nums">
                      {sw.contrast}
                    </span>
                  </div>
                  <div className="ds-card-col gap-1">
                    <h3 className="ds-h3 text-foreground">
                      {sw.name}
                    </h3>
                    <p className="hidden sm:block ds-body text-foreground">
                      {sw.role}
                    </p>
                    <span className="block font-mono text-[13px] text-muted-foreground break-all">
                      {sw.token} · {currentTheme === "dark" ? sw.hexDark : sw.hexLight}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="ds-grid-12 items-start gap-4 sm:gap-6" data-ui="contrast-token-table">
              <div className="lg:col-span-6 min-w-0 ds-card-col rounded-xl border border-border bg-card p-3.5 sm:p-4">
                <h3 className="ds-h3 text-foreground">
                  Thang Màu 4 Kỹ năng IELTS (Zero Violet)
                </h3>
                <ul className="divide-y divide-border text-[15px]">
                  <li className="flex items-center justify-between py-1.5 sm:py-2">
                    <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
                      <span className="size-3 rounded-sm bg-[var(--chart-1)]" aria-hidden />
                      Reading · Oxford Cobalt
                    </span>
                    <span className="font-mono text-[13px] text-muted-foreground">--chart-1</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 sm:py-2">
                    <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
                      <span className="size-3 rounded-sm bg-[var(--chart-2)]" aria-hidden />
                      Listening · Pine Emerald
                    </span>
                    <span className="font-mono text-[13px] text-muted-foreground">--chart-2</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 sm:py-2">
                    <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
                      <span className="size-3 rounded-sm bg-[var(--chart-3)]" aria-hidden />
                      Writing · Academic Brass
                    </span>
                    <span className="font-mono text-[13px] text-muted-foreground">--chart-3</span>
                  </li>
                  <li className="flex items-center justify-between py-1.5 sm:py-2">
                    <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
                      <span className="size-3 rounded-sm bg-[var(--chart-4)]" aria-hidden />
                      Speaking · Deep Slate
                    </span>
                    <span className="font-mono text-[13px] text-muted-foreground">--chart-4</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-6 min-w-0 rounded-xl border border-border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted text-[13px] font-semibold text-foreground">
                        <th className="px-3.5 py-2 sm:px-4 sm:py-3">Cặp màu kiểm định WCAG</th>
                        <th className="px-3.5 py-2 sm:px-4 sm:py-3 text-right">Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-[14px]">
                      {CONTRAST_ROWS.map((row, idx) => (
                        <tr key={row.pair} className={idx >= 4 ? "hidden sm:table-row" : undefined}>
                          <td className="px-3.5 py-1.5 sm:px-4 sm:py-2.5 text-foreground font-medium">
                            {row.pair}
                            <span className="hidden sm:block font-mono text-[13px] text-muted-foreground">
                              {row.tokens}
                            </span>
                          </td>
                          <td className="px-3.5 py-1.5 sm:px-4 sm:py-2.5 text-right font-mono text-[13px] font-semibold tabular-nums text-foreground whitespace-nowrap">
                            {row.ratio} · {row.level}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 4: Bilingual Typography & Unified Geometry (Text Left, Visual Right) */}
        <section id="type" className="section ds-section">
          <div className="wrap ds-stack">
            <div className="ds-section-head max-w-3xl">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                03 · Kiểu chữ Song ngữ & Hình khối
              </span>
              <h2 className="ds-h2 text-foreground">
                Kiểu chữ Reading & Tiếng Việt IELTS LOVERs
              </h2>
              <p className="ds-body text-foreground">
                Hỗ trợ đầy đủ dấu tiếng Việt và khóa cứng thứ bậc tiêu đề.
              </p>
            </div>

            <div className="ds-grid-12 items-start gap-4 sm:gap-6">
              <div className="lg:col-span-6 min-w-0 ds-card-col gap-3 sm:gap-4">
                <div className="ds-card-col rounded-xl border border-border bg-card p-3.5 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="ds-h3 text-foreground">
                      4 Bậc Bo góc IELTS
                    </h3>
                    <IconEdit size={18} aria-hidden className="text-primary" />
                  </div>
                  <ul className="divide-y divide-border">
                    {RADIUS_STEPS.map((item) => (
                      <li key={item.scale} className="py-1.5 sm:py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[14px] font-semibold text-foreground">
                          {item.scale}
                        </span>
                        <span className="text-[14px] text-foreground text-right">
                          {item.usage}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ds-card-col rounded-xl border border-border bg-card p-3.5 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="ds-h3 text-foreground">
                      Thang Cỡ chữ Phòng thi
                    </h3>
                    <IconFile size={18} aria-hidden className="text-primary" />
                  </div>
                  <ul className="divide-y divide-border text-[14px]">
                    <li className="flex justify-between py-1.5 sm:py-2">
                      <span className="text-foreground">h1 Hero</span>
                      <span className="font-mono font-semibold text-foreground">36–52px</span>
                    </li>
                    <li className="flex justify-between py-1.5 sm:py-2">
                      <span className="text-foreground">h2 Heading</span>
                      <span className="font-mono font-semibold text-foreground">28–34px</span>
                    </li>
                    <li className="flex justify-between py-1.5 sm:py-2">
                      <span className="text-foreground">h3 & Thân bài</span>
                      <span className="font-mono font-semibold text-foreground">19px / 16px</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div
                data-ui="bilingual-type-specimen"
                className="lg:col-span-6 min-w-0 rounded-2xl border border-border bg-card p-3.5 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5 sm:pb-3">
                  <span className="font-mono text-[13px] font-semibold text-foreground">
                    Kiểm thử Dấu tiếng Việt & Tabular
                  </span>
                  <div role="tablist" aria-label="Chế độ mẫu chữ" className="flex items-center gap-4">
                    {(
                      [
                        { id: "editorial", label: "Newsreader" },
                        { id: "product", label: "Geist UI" },
                        { id: "exam", label: "Exam Cream" },
                      ] as const
                    ).map((tab) => (
                      <div
                        key={tab.id}
                        role="tab"
                        tabIndex={0}
                        aria-selected={typeMode === tab.id}
                        onClick={() => setTypeMode(tab.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            setTypeMode(tab.id)
                          }
                        }}
                        className={cn(
                          "cursor-pointer border-b-2 pb-1 text-[14px] font-medium transition-colors",
                          typeMode === tab.id
                            ? "border-primary text-primary font-semibold"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {tab.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={cn(
                    "rounded-xl border p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-3 transition-colors",
                    typeMode === "exam"
                      ? "bg-[#faf8f5] text-[#2d2a26] border-[#e4dfd6]"
                      : "bg-muted text-foreground border-border"
                  )}
                >
                  <p
                    className={cn(
                      "text-[20px] sm:text-[22px] leading-[1.35]",
                      typeMode === "product" ? "font-sans font-semibold" : "font-serif font-medium"
                    )}
                  >
                    Đọc sâu ngữ liệu học thuật: Trật tự dấu thanh tiếng Việt giữ nguyên nhịp dòng êm mắt.
                  </p>
                  <p className="hidden sm:block ds-body">
                    Từ khóa dấu hỏi, dấu ngã, dấu nặng như “luyện đề chuẩn xác, ngữ điệu vững vàng” hiển thị đồng bộ trên mọi độ phân giải.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-border pt-3 sm:pt-4 font-mono tabular-nums">
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Thời gian thi</span>
                    <span className="text-[18px] sm:text-[20px] font-semibold text-foreground">59:48</span>
                  </div>
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Band ước tính</span>
                    <span className="text-[18px] sm:text-[20px] font-semibold text-foreground">8.0 C1</span>
                  </div>
                  <div>
                    <span className="block text-[13px] text-muted-foreground">Bề rộng đọc</span>
                    <span className="text-[18px] sm:text-[20px] font-semibold text-foreground">65ch</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 5: Product App Controls & Modal Workbench */}
        <section id="controls" className="section ds-section">
          <div className="wrap ds-stack">
            <div className="ds-section-head max-w-3xl">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                04 · Thành phần Phòng thi IELTS
              </span>
              <h2 className="ds-h2 text-foreground">
                Thành phần Điều khiển & Hộp thoại IELTS LOVERs
              </h2>
              <p className="ds-body text-foreground">
                Trang công khai giữ hai hình hài nút; các biến thể ứng dụng hiển thị theo quy chuẩn.
              </p>
            </div>

            <div data-ui="controls-workbench" className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-6 items-start">
              <div className="lg:col-span-4 min-w-0 ds-card-col gap-3 sm:gap-4 rounded-xl border border-border bg-card p-3.5 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="ds-h3 text-foreground">
                    Biến thể Nút & Thao tác
                  </h3>
                  <IconPlus size={18} aria-hidden className="text-primary" />
                </div>

                <div className="flex flex-col gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    className="btn btn--primary w-full justify-between"
                  >
                    <span>Tạo bài thi mới</span>
                    <span className="font-mono text-[13px]">--primary</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary w-full justify-between"
                  >
                    <span>Chỉnh sửa bộ đề</span>
                    <span className="font-mono text-[13px]">--border-strong</span>
                  </button>
                </div>

                <div className="hidden sm:flex border-t border-border pt-3 flex-col gap-2.5">
                  <span className="block text-[13px] font-medium text-muted-foreground">
                    Biến thể trong Product App (/student, /teacher):
                  </span>
                  <div className="flex items-center justify-between rounded-lg bg-muted px-3.5 py-2.5 text-[14px] font-medium text-foreground">
                    <span>Ghost · Xem cấu trúc</span>
                    <span className="font-mono text-[13px] text-muted-foreground">bg-button-hover</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#fef2f2] px-3.5 py-2.5 text-[14px] font-medium text-[#b91c1c] dark:bg-red-500/15 dark:text-red-300">
                    <span>Destructive · Xoá nháp</span>
                    <span className="font-mono text-[13px]">--danger</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-[14px] font-medium text-foreground">
                    <span>Chiều cao chạm chuẩn</span>
                    <span className="font-mono text-[13px] text-muted-foreground">min 44px</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 min-w-0 rounded-xl border border-border bg-card p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="ds-h3 text-foreground">
                    Nhãn Trạng thái & Bộ lọc
                  </h3>
                  <IconClock size={18} aria-hidden className="text-primary" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <SubmissionStatusBadge status="not_started" />
                  <SubmissionStatusBadge status="in_progress" />
                  <SubmissionStatusBadge status="submitted" />
                  <SubmissionStatusBadge status="expired" />
                  <ExamStatusBadge status="published" />
                  <AssignmentStatusBadge status="active" />
                  <WritingPendingBadge />
                  <SuspiciousBadge label="Cần đối chiếu" />
                </div>
                <div className="hidden sm:flex pt-3 border-t border-border flex-col gap-3">
                  <span className="block text-[13px] font-medium text-muted-foreground">
                    Chip lọc kỹ năng trên kho đề:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="default" className="gap-1.5">
                      <IconBook size={14} aria-hidden />
                      Reading
                    </Badge>
                    <Badge variant="outline" className="gap-1.5">
                      <IconVolume size={14} aria-hidden />
                      Listening
                    </Badge>
                    <Badge variant="outline" className="gap-1.5">
                      <IconPencil size={14} aria-hidden />
                      Writing
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-muted px-3 py-2.5 text-[13px]">
                    <span className="text-muted-foreground">Đồng bộ phiên làm bài</span>
                    <span className="font-mono font-semibold text-foreground">10s auto-save</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-muted px-3 py-2.5 text-[13px]">
                    <span className="text-muted-foreground">Focus indicator chuẩn</span>
                    <span className="font-mono font-semibold text-foreground">2px #1644b8</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 min-w-0 rounded-xl border border-border bg-card p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="ds-h3 text-foreground">
                    Trường Nhập & Hộp thoại
                  </h3>
                  <IconAlertTriangle size={18} aria-hidden className="text-primary" />
                </div>

                <div className="flex flex-col gap-3">
                  <div>
                    <label htmlFor="ds-student-name" className="block text-[13px] font-medium text-foreground mb-1">
                      Họ và tên thí sinh
                    </label>
                    <Input id="ds-student-name" defaultValue="Nguyễn Minh Anh" />
                  </div>
                  <div>
                    <label htmlFor="ds-exam-code" className="block text-[13px] font-medium text-foreground mb-1">
                      Mã đề (trạng thái báo lỗi)
                    </label>
                    <Input id="ds-exam-code" defaultValue="CAM-19-R" aria-invalid="true" />
                    <span className="mt-1 block text-[13px] font-medium text-destructive">
                      Mã đề phải theo mẫu IELTS-YYYY-NN.
                    </span>
                  </div>
                </div>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="btn btn--secondary w-full">
                      Mở hộp thoại chọn chế độ
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Chọn chế độ làm bài Reading</DialogTitle>
                      <DialogDescription>
                        Chế độ Thi thật khoá đồng hồ 60 phút và tự lưu bài; Luyện tập cho phép chọn từng Passage.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 gap-2.5 py-2">
                      <label className={cn(
                        "cursor-pointer rounded-xl border p-3.5 text-left transition-colors block",
                        selectedExamMode === "real"
                          ? "border-primary bg-primary-light"
                          : "border-border bg-card hover:bg-muted"
                      )}>
                        <input
                          type="radio"
                          name="ds-exam-mode"
                          className="sr-only"
                          checked={selectedExamMode === "real"}
                          onChange={() => setSelectedExamMode("real")}
                        />
                        <span className="block font-semibold text-[15px] text-foreground">
                          Thi thật (Full Test · 60:00)
                        </span>
                        <span className="block text-[13px] text-muted-foreground mt-0.5">
                          Mô phỏng phòng thi máy tính Cambridge chuẩn.
                        </span>
                      </label>
                      <label className={cn(
                        "cursor-pointer rounded-xl border p-3.5 text-left transition-colors block",
                        selectedExamMode === "practice"
                          ? "border-primary bg-primary-light"
                          : "border-border bg-card hover:bg-muted"
                      )}>
                        <input
                          type="radio"
                          name="ds-exam-mode"
                          className="sr-only"
                          checked={selectedExamMode === "practice"}
                          onChange={() => setSelectedExamMode("practice")}
                        />
                        <span className="block font-semibold text-[15px] text-foreground">
                          Luyện tập theo Passage
                        </span>
                        <span className="block text-[13px] text-muted-foreground mt-0.5">
                          Lọc riêng dạng True/False/Not Given hoặc Matching Headings.
                        </span>
                      </label>
                    </div>
                    <DialogFooter>
                      <button type="button" className="btn btn--secondary" onClick={() => setIsDialogOpen(false)}>
                        Đóng hộp thoại
                      </button>
                      <button type="button" className="btn btn--primary" onClick={() => setIsDialogOpen(false)}>
                        Xác nhận chế độ
                      </button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 6: Data Surfaces & High-Stakes Exam Workspace */}
        <section id="surfaces" className="section ds-section">
          <div className="wrap ds-stack">
            <div className="ds-section-head max-w-3xl">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                05 · Bề mặt Dữ liệu & Exam Engine
              </span>
              <h2 className="ds-h2 text-foreground">
                Bảng Dữ liệu & Phòng thi Hai Cột IELTS LOVERs
              </h2>
              <p className="ds-body text-foreground">
                Thẻ giới hạn hai cấp lồng; phòng làm bài giữ tĩnh hoàn toàn với chế độ Sáng, Giấy Cream hay Nền tối.
              </p>
            </div>

            <div className="ds-grid-12 items-start gap-4 sm:gap-6">
              <div data-ui="card-list-specimen" className="lg:col-span-6 min-w-0 flex flex-col gap-4">
                <Card isFlushList className="p-0 overflow-hidden">
                  <CardHeader className="px-4 pt-4 pb-3 border-b border-border mb-0">
                    <div>
                      <h3 className="ds-h3 text-foreground">
                        Kho đề đang mở (ListRow)
                      </h3>
                      <span className="text-[13px] text-muted-foreground">
                        Tách lớp bằng đường kẻ hairline 1px
                      </span>
                    </div>
                    <CardAction>
                      <Badge variant="default">3 đề</Badge>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="p-2">
                    <ul className="divide-y divide-border">
                      <ListRow
                        leading={
                          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-primary">
                            <IconBook size={16} aria-hidden />
                          </span>
                        }
                        title="Cambridge 19 · Reading Test 02"
                        subtitle="Passage 1–3 · Matching Headings & T/F/NG"
                        badge={<SubmissionStatusBadge status="in_progress" />}
                      />
                      <ListRow
                        leading={
                          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-primary">
                            <IconVolume size={16} aria-hidden />
                          </span>
                        }
                        title="Academic Listening Mock 07"
                        subtitle="Part 1–4 · Auto-play 32 phút"
                        badge={<SubmissionStatusBadge status="submitted" />}
                      />
                    </ul>
                  </CardContent>
                  <CardFooter className="px-4 py-2.5 bg-muted border-t border-border justify-between text-[13px] text-muted-foreground">
                    <span>Band mục tiêu: 7.5</span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">128 bài nộp</span>
                  </CardFooter>
                </Card>

                <EmptyState
                  icon={IconFile}
                  title="Chưa có bài Writing chờ chấm"
                  description="Giao bài mới hoặc chọn bộ đề Task 2 từ kho học liệu."
                  className="hidden sm:flex py-5 px-4"
                />
              </div>

              <div data-ui="exam-engine-specimen" className="lg:col-span-6 min-w-0 rounded-2xl border border-border overflow-hidden flex flex-col bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3">
                  <span className="font-mono text-[13px] font-semibold text-foreground">
                    EXAM ENGINE · SPLIT-PANE
                  </span>
                  <div role="tablist" aria-label="Chế độ nền phòng thi" className="flex items-center gap-4">
                    {(
                      [
                        { id: "light", label: "Sáng" },
                        { id: "cream", label: "Giấy Cream" },
                        { id: "dark", label: "Tối" },
                      ] as const
                    ).map((mode) => (
                      <div
                        key={mode.id}
                        role="tab"
                        tabIndex={0}
                        aria-selected={paperMode === mode.id}
                        onClick={() => setPaperMode(mode.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            setPaperMode(mode.id)
                          }
                        }}
                        className={cn(
                          "cursor-pointer border-b-2 pb-1 text-[13px] font-medium transition-colors",
                          paperMode === mode.id
                            ? "border-primary text-primary font-semibold"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {mode.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={cn(
                    "grid grid-cols-1 sm:grid-cols-12 flex-1",
                    paperMode === "cream" && "bg-[#faf8f5] text-[#2d2a26]",
                    paperMode === "light" && "bg-white text-[#11161d]",
                    paperMode === "dark" && "bg-[#121721] text-[#f3f5f8]"
                  )}
                >
                  <div
                    className={cn(
                      "sm:col-span-7 p-4 sm:p-5 flex flex-col gap-2.5 border-b sm:border-b-0 sm:border-r",
                      paperMode === "cream" && "border-[#e4dfd6]",
                      paperMode === "light" && "border-[#d9dee7]",
                      paperMode === "dark" && "border-[#232b38]"
                    )}
                  >
                    <span
                      className={cn(
                        "block font-mono text-[13px] font-medium",
                        paperMode === "cream"
                          ? "text-[#645f57]"
                          : paperMode === "dark"
                            ? "text-[#9aa5b5]"
                            : "text-[#525d6c]"
                      )}
                    >
                      READING PASSAGE 1 · LORA
                    </span>
                    <h3 className="font-serif ds-h3">
                      Urban Canopy and Microclimate Regulation
                    </h3>
                    <p className="font-serif text-[16px] leading-[1.7] max-w-[50ch]">
                      Thermal readings across four coastal districts showed that{" "}
                      <span
                        className={cn(
                          "rounded px-1 py-0.5 font-medium",
                          paperMode === "dark"
                            ? "bg-[#2a2115] text-[#e2be8f] ring-1 ring-[#e2be8f]/40"
                            : "bg-[#fdf8ef] text-[#7d521b] ring-1 ring-[#d8b07e]"
                        )}
                      >
                        continuous broadleaf shade
                      </span>{" "}
                      reduced afternoon surface heat compared with open stone plazas.
                    </p>
                  </div>

                  <div className="sm:col-span-5 p-3.5 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4">
                    <div className="flex flex-col gap-2 sm:gap-2.5">
                      <span className="font-mono text-[13px] font-semibold tabular-nums">
                        Question {activeQuestion}
                      </span>
                      <p className="text-[14px] leading-snug">
                        Broadleaf trees lowered surface heat only during night-time.
                      </p>
                      <div role="radiogroup" aria-label="Đáp án câu hỏi" className="grid grid-cols-3 sm:flex sm:flex-col gap-1.5 pt-1">
                        {(["TRUE", "FALSE", "NOT GIVEN"] as const).map((choice) => (
                          <label
                            key={choice}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-center sm:justify-between rounded-lg border px-2 py-1.5 sm:px-3 sm:py-2 text-[13px] font-medium transition-colors",
                              answerChoice === choice
                                ? "border-[#1644b8] bg-[#1644b8] text-white dark:border-[#6096ff] dark:bg-[#6096ff] dark:text-[#0b0e14]"
                                : paperMode === "dark"
                                  ? "border-[#232b38] bg-[#171e2b] text-[#f3f5f8]"
                                  : "border-[#cbd3df] bg-white/80 text-[#11161d]"
                            )}
                          >
                            <input
                              type="radio"
                              name="ds-tfng-choice"
                              className="sr-only"
                              checked={answerChoice === choice}
                              onChange={() => setAnswerChoice(choice)}
                            />
                            <span>{choice}</span>
                            <span className="hidden sm:inline font-mono text-[13px]">
                              {answerChoice === choice ? "Đã chọn" : "Chọn"}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="hidden sm:block border-t border-current/15 pt-3">
                      <span className="block text-[13px] font-medium mb-2 opacity-80">
                        Bảng định vị câu hỏi:
                      </span>
                      <div role="tablist" aria-label="Chọn câu hỏi" className="flex flex-wrap gap-1.5 font-mono text-[13px] tabular-nums">
                        {PALETTE_QUESTIONS.map((q) => (
                          <div
                            key={q.num}
                            role="tab"
                            tabIndex={0}
                            aria-selected={activeQuestion === q.num}
                            onClick={() => setActiveQuestion(q.num)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault()
                                setActiveQuestion(q.num)
                              }
                            }}
                            className={cn(
                              "flex size-8 cursor-pointer items-center justify-center rounded-md border font-semibold transition-colors",
                              activeQuestion === q.num
                                ? "border-[#1644b8] bg-[#1644b8] text-white"
                                : q.flagged
                                  ? "border-[#7d521b] bg-[#fdf8ef] text-[#7d521b]"
                                  : q.answered
                                    ? paperMode === "dark"
                                      ? "border-[#34d399]/40 bg-[#34d399]/15 text-[#34d399]"
                                      : "border-[#a3d9bc] bg-[#edf7f1] text-[#157347]"
                                    : paperMode === "dark"
                                      ? "border-[#232b38] bg-[#171e2b] text-[#9aa5b5]"
                                      : "border-[#cbd3df] bg-white text-[#525d6c]"
                            )}
                          >
                            {q.num}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="closing ds-closing border-t border-border">
        <div className="wrap">
          <div className="ds-grid-12 items-start">
            <div className="lg:col-span-6 min-w-0 ds-section-head gap-4">
              <span className="block font-mono text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                06 · Kiểm định Mode B
              </span>
              <h2 className="ds-h2 text-foreground">
                Ứng dụng Hệ thống IELTS LOVERs vào Sản phẩm
              </h2>
              <p className="ds-body text-foreground max-w-[48ch]">
                Bộ token Light, Dark và Paper Cream trong tệp CSS gốc phục vụ đồng thời trang giới thiệu và phòng thi máy tính chuyên sâu.
              </p>
              <div className="btn-row flex flex-wrap items-center gap-3 pt-1">
                <Link href="/student" className="btn btn--primary">
                  Vào học thử
                </Link>
                <Link href="/" className="btn btn--secondary">
                  Mở trang chủ
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <div data-ui="verification-checklist" className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <Image src="/logo.png" alt="Logo C2" width={28} height={17} className="h-[17px] w-auto" />
                    <span className="font-heading text-[15px] font-semibold text-foreground">
                      Tóm tắt Kiến trúc Token
                    </span>
                  </div>
                  <span className="font-mono text-[13px] text-primary font-semibold">Zero Violet</span>
                </div>
                <ul className="divide-y divide-border font-mono text-[13px] text-foreground">
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Tương phản thân chữ</span>
                    <span>18.16 : 1 (AAA)</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Họ chữ tiếng Việt</span>
                    <span>Newsreader · Geist</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Chế độ phòng thi</span>
                    <span>Light · Dark · Cream</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Bo góc thống nhất</span>
                    <span>4px / 8px / 12px / 16px</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="ds-closing-links grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-border pt-6">
            <div className="flex flex-col gap-2">
              <h3 className="ds-h3 text-foreground">
                Phân mục Hệ thống
              </h3>
              <ul className="flex flex-col gap-1 text-[15px] text-foreground">
                <li>
                  <a href="#tokens" className="hover:text-primary transition-colors">
                    Hệ màu & Độ tương phản
                  </a>
                </li>
                <li>
                  <a href="#type" className="hover:text-primary transition-colors">
                    Ngôn ngữ Chữ & Bo góc
                  </a>
                </li>
                <li>
                  <a href="#controls" className="hover:text-primary transition-colors">
                    Điều khiển & Hộp thoại
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="ds-h3 text-foreground">
                Cổng Ứng dụng
              </h3>
              <ul className="flex flex-col gap-1 text-[15px] text-foreground">
                <li>
                  <Link href="/student" className="hover:text-primary transition-colors">
                    Không gian Học viên
                  </Link>
                </li>
                <li>
                  <Link href="/teacher" className="hover:text-primary transition-colors">
                    Không gian Giảng viên
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-primary transition-colors">
                    Đăng nhập hệ thống
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="ds-h3 text-foreground">
                Quy chuẩn Kiểm định
              </h3>
              <p className="ds-body text-foreground">
                Calm Academic Precision · Chuẩn hoá IELTS LOVERs.
              </p>
              <span className="block font-mono text-[13px] text-muted-foreground break-words">
                Đặc tả Design System v1.0
              </span>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
