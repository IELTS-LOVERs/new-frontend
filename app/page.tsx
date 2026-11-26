"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  IconBook,
  IconChartBar,
  IconChevronRight,
  IconCircleCheck,
  IconClockHour4,
  IconPencil,
  IconSchool,
  IconVolume,
} from "@tabler/icons-react"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import { useAuthStore } from "@/stores/auth.store"

const STUDENT_HIGHLIGHTS = [
  {
    title: "Kho luyện tập 4 kỹ năng",
    description:
      "Lọc bài theo Part/Passage, nguồn đề và trạng thái Chưa làm hoặc Đã làm.",
    href: "/student/practice",
    linkLabel: "Mở kho luyện tập",
    icon: IconBook,
  },
  {
    title: "Luyện tập và Thi thật tách biệt",
    description:
      "Chế độ Luyện tập linh hoạt thời gian hoặc Thi thật mô phỏng áp lực phòng thi.",
    href: "/student/exams",
    linkLabel: "Xem danh sách đề thi",
    icon: IconSchool,
  },
  {
    title: "Theo dõi band điểm theo kỹ năng",
    description:
      "Biểu đồ tiến độ Reading, Listening, Writing đối chiếu trực tiếp với band mục tiêu.",
    href: "/student/progress",
    linkLabel: "Xem tiến độ học tập",
    icon: IconChartBar,
  },
] as const

const TEACHER_FEATURES = [
  "Quản lý học viên qua mã lớp 6 ký tự nhanh gọn",
  "Soạn đề thi linh hoạt từ ngân hàng câu hỏi hoặc tạo mới trực tiếp",
  "Chấm Writing theo từng tiêu chí IELTS chuẩn thang 0.5",
  "Theo dõi tiến độ làm bài và lịch sử nộp bài tập trung",
] as const

export default function LandingPage() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)

  React.useEffect(() => {
    if (user) {
      router.replace(getDefaultDashboardForRole(user.role))
    }
  }, [user, router])

  const roleLabel =
    user?.role === "admin"
      ? "Quản trị viên"
      : user?.role === "teacher"
        ? "Giáo viên"
        : "Học sinh"

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur-sm">
        <a className="skip-link" href="#main-content">
          Bỏ qua điều hướng
        </a>
        <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <BrandLogo href="/" />

          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-7 text-[15px] font-medium text-foreground"
          >
            <Link
              href="#features"
              className="inline-flex min-h-11 items-center hover:text-primary transition-colors"
            >
              Trải nghiệm thi
            </Link>
            <Link
              href="#students"
              className="inline-flex min-h-11 items-center hover:text-primary transition-colors"
            >
              Dành cho Học sinh
            </Link>
            <Link
              href="#teachers"
              className="inline-flex min-h-11 items-center hover:text-primary transition-colors"
            >
              Dành cho Giáo viên
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {user ? (
              <Button size="lg" className="min-h-11 px-3 text-xs font-medium sm:px-4 sm:text-sm" asChild>
                <Link href={getDefaultDashboardForRole(user.role)}>
                  Vào bảng điều khiển ({roleLabel})
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="lg"
                  className="min-h-11 px-2.5 text-xs font-medium sm:px-4 sm:text-sm"
                  asChild
                >
                  <Link href="/login">Đăng nhập</Link>
                </Button>
                <Button size="lg" className="min-h-11 px-2.5 text-xs font-medium sm:px-4 sm:text-sm" asChild>
                  <Link href="/student">Bắt đầu học</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border pt-14 pb-16 md:pt-20 md:pb-20">
          <div className="container mx-auto max-w-5xl px-4 sm:px-6 text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5 text-[13px] font-medium text-foreground">
              <span className="size-2 rounded-full bg-primary" aria-hidden />
              <span>Nền tảng luyện thi IELTS trên máy tính</span>
            </div>

            <h1 className="mx-auto mb-5 max-w-3xl font-serif text-4xl font-medium tracking-tight text-foreground leading-[1.08] sm:text-5xl md:text-6xl">
              Luyện IELTS thực chất hơn.
            </h1>

            <p className="mx-auto mb-8 max-w-2xl text-base text-foreground leading-relaxed">
              Phòng thi Reading hai cột có đánh dấu đoạn văn, tự động lưu mỗi 10 giây và hệ thống giao đề, chấm Writing tập trung cho lớp học IELTS.
            </p>

            <div className="mb-12 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" className="min-h-11 gap-2 px-6 font-medium" asChild>
                <Link href="/student">
                  <span>Bắt đầu học</span>
                  <IconChevronRight size={18} aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="min-h-11 px-6 font-medium"
                asChild
              >
                <Link href="/teacher">Dành cho giáo viên</Link>
              </Button>
            </div>

            {/* Exam Simulator Mockup Preview */}
            <div
              data-ui="hero-exam-preview"
              className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-border bg-card text-left"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted px-4 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <IconBook size={16} className="text-primary shrink-0" aria-hidden />
                  <span className="font-mono text-[13px] font-semibold text-foreground truncate">
                    ieltslovers.com/exam/mock-test-01
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-[13px] tabular-nums">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 font-semibold text-foreground">
                    <IconClockHour4 size={14} aria-hidden />
                    <span>48:32 còn lại</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--success-bg)] px-2.5 py-1 font-sans text-[13px] font-medium text-[var(--success)]">
                    <IconCircleCheck size={14} aria-hidden />
                    <span>Tự động lưu</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
                {/* Left: Reading Passage preview */}
                <div className="exam-theme-cream flex flex-col gap-3 bg-background p-5 text-foreground dark:bg-card dark:text-foreground">
                  <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-primary">
                    Reading Passage 1 · Chia đôi màn hình
                  </span>
                  <p className="font-serif text-lg font-semibold leading-snug">
                    The Evolutionary Miracle of Oceanic Mammals
                  </p>
                  <p className="font-serif text-base leading-relaxed">
                    Cetaceans have long fascinated marine biologists with their acoustic adaptations. Over millions of years, land-dwelling ancestors transitioned into aquatic species with specialized echolocation pathways.
                  </p>
                  <div className="inline-flex w-fit items-center rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-[13px] text-muted-foreground">
                    Cuộn độc lập hai vùng
                  </div>
                </div>

                {/* Right: Question preview */}
                <div className="flex flex-col justify-between gap-4 bg-card p-5">
                  <div className="flex flex-col gap-3">
                    <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-primary">
                      Câu hỏi 1–3 · True / False / Not Given
                    </span>
                    <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4">
                      <p className="text-base font-medium leading-snug text-foreground">
                        1. Humpback whales communicate using structured melodic sequences.
                      </p>
                      <div className="flex flex-wrap gap-2 font-mono text-[13px]">
                        <span className="rounded-md bg-primary px-2.5 py-1 font-semibold text-primary-foreground">
                          TRUE
                        </span>
                        <span className="rounded-md border border-border bg-background px-2.5 py-1 text-foreground">
                          FALSE
                        </span>
                        <span className="rounded-md border border-border bg-background px-2.5 py-1 text-foreground">
                          NOT GIVEN
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
                    <span className="font-mono text-muted-foreground tabular-nums">
                      Câu hỏi 1 / 40
                    </span>
                    <Link
                      href="/student/exams"
                      className="inline-flex min-h-11 items-center gap-1 font-medium text-primary hover:underline"
                    >
                      <span>Trải nghiệm phòng thi</span>
                      <IconChevronRight size={15} aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Core Exam Experiences */}
        <section id="features" className="border-b border-border bg-muted/30 py-16">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto mb-12 flex max-w-2xl flex-col gap-3 text-center">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                Trải nghiệm thi máy tính toàn diện
              </h2>
              <p className="text-base text-foreground leading-relaxed">
                Thiết kế theo tiêu chuẩn thi IELTS trên máy tính quốc tế, đảm bảo sự tập trung cao độ và phản hồi tức thì.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border bg-card">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <IconVolume size={20} aria-hidden />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Trải nghiệm phòng nghe
                  </h3>
                  <p className="text-base text-foreground leading-relaxed">
                    Trình phát âm thanh cố định luôn hiển thị, điều khiển âm lượng mượt mà và trực quan.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <IconBook size={20} aria-hidden />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Đọc hiểu chia đôi màn hình
                  </h3>
                  <p className="text-base text-foreground leading-relaxed">
                    Hai vùng cuộn độc lập giữa bài đọc và câu hỏi, đối chiếu thông tin dễ dàng mà không mất dấu.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <IconPencil size={20} aria-hidden />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Không gian viết bài
                  </h3>
                  <p className="text-base text-foreground leading-relaxed">
                    Khu vực làm bài Task 1 và Task 2 tách biệt, đếm từ thời gian thực và tự động lưu an toàn.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <IconClockHour4 size={20} aria-hidden />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Đồng bộ & Tự động lưu
                  </h3>
                  <p className="text-base text-foreground leading-relaxed">
                    Tự động lưu bài sau mỗi thao tác, sẵn sàng khôi phục phiên thi khi gặp sự cố mạng.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* For Students Section */}
        <section id="students" className="border-b border-border bg-background py-16">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
              {/* Student Progress Mockup */}
              <div
                data-ui="student-progress-preview"
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <p className="font-heading text-lg font-semibold text-foreground">
                      Tiến độ luyện thi cá nhân
                    </p>
                    <span className="text-[13px] text-muted-foreground">
                      Mục tiêu Band 7.5 · 12 đề đã hoàn thành
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-bg)] px-3 py-1 text-[13px] font-medium text-[var(--success)]">
                    <IconCircleCheck size={14} aria-hidden />
                    <span>Đạt tiến độ</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block text-[13px] font-sans text-muted-foreground">
                      Listening
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-foreground">
                      7.5
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block text-[13px] font-sans text-muted-foreground">
                      Reading
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-foreground">
                      8.0
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block text-[13px] font-sans text-muted-foreground">
                      Writing
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-primary">
                      6.5
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-foreground">
                      Cambridge 18 · Reading Test 02
                    </span>
                    <span className="font-mono text-[var(--success)] font-semibold">
                      Band 8.0
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    Chế độ Thi thật · 35/40 câu đúng · Đã chấm tự động
                  </span>
                </div>
              </div>

              {/* Student Copy & Feature Links */}
              <div className="flex flex-col gap-5">
                <Badge variant="secondary" className="w-fit text-[13px] font-medium">
                  Dành cho Học sinh
                </Badge>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground leading-snug sm:text-4xl">
                  Lộ trình luyện đề và theo dõi tiến độ cho Học sinh
                </h2>
                <p className="text-base text-foreground leading-relaxed">
                  Luyện tập từng Part riêng lẻ hoặc làm trọn bộ đề thi thử, nhận bài tập từ giáo viên qua mã lớp và theo dõi biến động band điểm từng ngày.
                </p>

                <div className="flex flex-col gap-3">
                  {STUDENT_HIGHLIGHTS.map((item) => (
                    <div
                      key={item.href}
                      className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
                    >
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <item.icon size={18} aria-hidden />
                      </div>
                      <div className="flex flex-col gap-1">
                        <h3 className="font-heading text-base font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <p className="text-base text-foreground leading-relaxed">
                          {item.description}
                        </p>
                        <Link
                          href={item.href}
                          className="inline-flex w-fit items-center gap-1 pt-1 text-[14px] font-medium text-primary hover:underline"
                        >
                          <span>{item.linkLabel}</span>
                          <IconChevronRight size={15} aria-hidden />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button size="lg" className="min-h-11 gap-2 font-medium" asChild>
                    <Link href="/student">
                      <span>Bắt đầu luyện đề</span>
                      <IconChevronRight size={18} aria-hidden />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-h-11 font-medium"
                    asChild
                  >
                    <Link href="/student/practice">Khám phá kho luyện tập</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* For Teachers Highlights */}
        <section id="teachers" className="border-b border-border bg-muted/20 py-16">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
              <div className="flex flex-col gap-5">
                <Badge variant="secondary" className="w-fit text-[13px] font-medium">
                  Dành cho Giáo viên & Trung tâm
                </Badge>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground leading-snug sm:text-4xl">
                  Quản lý lớp học, giao đề và chấm Writing tập trung
                </h2>
                <p className="text-base text-foreground leading-relaxed">
                  Tối ưu hoá quy trình giảng dạy. Giáo viên tạo đề thi theo cấu trúc IELTS, giao bài cho cả lớp với mã lớp nhanh và chấm Writing với tiêu chí rõ ràng.
                </p>

                <ul className="flex flex-col gap-3">
                  {TEACHER_FEATURES.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-base font-medium text-foreground"
                    >
                      <IconCircleCheck
                        size={18}
                        className="mt-1 shrink-0 text-primary"
                        aria-hidden
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  <Button size="lg" className="min-h-11 font-medium" asChild>
                    <Link href="/teacher">Mở trang quản lý giáo viên</Link>
                  </Button>
                </div>
              </div>

              {/* Teacher Dashboard Mockup */}
              <div
                data-ui="teacher-dashboard-preview"
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="font-heading text-lg font-semibold text-foreground">
                      Thầy Nguyễn Mạnh Hùng
                    </h3>
                    <span className="text-[13px] text-muted-foreground">
                      5 Lớp học · 128 Học sinh
                    </span>
                  </div>
                  <Badge variant="secondary" className="text-[13px] font-medium">
                    18 bài Writing chờ chấm
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2.5 font-mono tabular-nums">
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block font-sans text-[13px] text-muted-foreground">
                      Học sinh
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-foreground">
                      128
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block font-sans text-[13px] text-muted-foreground">
                      Lớp học
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-foreground">
                      5
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <span className="block font-sans text-[13px] text-muted-foreground">
                      Band TB
                    </span>
                    <span className="mt-1 block text-lg font-semibold text-primary">
                      6.4
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-foreground">
                      IELTS Academic Mock Test 01
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      18/09/2026
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    Nguyễn Văn An · Đã nộp · L: 7.0, R: 6.5, Writing chờ chấm
                  </span>
                  <div className="flex justify-end pt-1">
                    <Button
                      size="lg"
                      variant="outline"
                      className="min-h-11 gap-1.5 font-medium"
                      asChild
                    >
                      <Link href="/teacher/submissions">
                        <span>Chấm bài ngay</span>
                        <IconChevronRight size={16} aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-border bg-background py-8">
        <div className="container mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <BrandLogo href="/" compact />
          <span className="text-sm font-medium text-foreground">IELTS LOVERs</span>
          <div className="flex items-center gap-5">
            <Link
              href="/student"
              className="inline-flex min-h-11 items-center text-foreground hover:text-primary transition-colors"
            >
              Học sinh
            </Link>
            <Link
              href="/teacher"
              className="inline-flex min-h-11 items-center text-foreground hover:text-primary transition-colors"
            >
              Giáo viên
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center text-foreground hover:text-primary transition-colors"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
