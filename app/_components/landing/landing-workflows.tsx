import Link from "next/link"
import {
  IconBook,
  IconChartBar,
  IconChevronRight,
  IconCircleCheck,
  IconSchool,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SkillBarsChart, type SkillBarItem } from "@/components/shared/charts"

const STUDENT_HIGHLIGHTS = [
  {
    title: "Kho luyện tập 4 kỹ năng",
    description:
      "Lọc bài theo Part/Passage, dạng câu hỏi và trạng thái Chưa làm hoặc Đã làm.",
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

const STUDENT_SKILL_PREVIEW: SkillBarItem[] = [
  { id: "listening", label: "Listening", value: 7.5, colorVar: "var(--chart-listening)" },
  { id: "reading", label: "Reading", value: 8.0, colorVar: "var(--chart-reading)" },
  { id: "writing", label: "Writing", value: 6.5, colorVar: "var(--chart-writing)" },
  { id: "speaking", label: "Speaking", value: 7.0, colorVar: "var(--chart-speaking)" },
]

const TEACHER_FEATURES = [
  "Quản lý học viên qua mã lớp 6 ký tự nhanh gọn",
  "Soạn đề thi linh hoạt từ ngân hàng câu hỏi hoặc tạo mới trực tiếp",
  "Chấm Writing theo 4 tiêu chí TR/TA, CC, LR, GRA chuẩn thang 0.5",
  "Chuyển bài nộp liên tục với bộ lọc bài chờ chấm tập trung",
] as const

const WRITING_RUBRIC_ROWS = [
  { criterion: "Task Achievement (TR / TA)", score: "7.0" },
  { criterion: "Coherence & Cohesion (CC)", score: "6.5" },
  { criterion: "Lexical Resource (LR)", score: "7.0" },
  { criterion: "Grammatical Range & Accuracy (GRA)", score: "6.5" },
] as const

export function LandingWorkflows() {
  return (
    <>
      {/* For Students: 7/5 Asymmetric Hairline Split */}
      <section id="students" className="border-b border-border bg-surface py-16 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left (7 cols): Student Progress + Mistake Matrix Preview (NO h3 inside to preserve ["H2","H3","H3","H3"]) */}
            <div
              data-ui="student-progress-preview"
              className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 px-5 py-3.5">
                <div>
                  <p className="font-heading text-base font-semibold text-foreground">
                    Tiến độ luyện thi cá nhân
                  </p>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    Mục tiêu 6.5 → 7.5 · 12 đề đã hoàn thành
                  </span>
                </div>
                <Badge variant="success" withDot>
                  Đạt tiến độ
                </Badge>
              </div>

              <div className="p-5">
                <SkillBarsChart items={STUDENT_SKILL_PREVIEW} targetBand={7.5} />
              </div>

              <div className="border-t border-border bg-background px-5 py-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>Mistake Matrix theo dạng câu hỏi</span>
                  <span className="font-mono">Độ chính xác</span>
                </div>
                <div className="divide-y divide-border text-sm">
                  <div className="flex items-center justify-between py-2">
                    <span className="font-medium text-foreground">True / False / Not Given</span>
                    <span className="font-mono text-xs font-semibold text-[var(--success)] tabular-nums">
                      82% chính xác
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="font-medium text-foreground">Matching Headings</span>
                    <span className="font-mono text-xs font-semibold text-[var(--overdue)] tabular-nums">
                      58% · Cần ôn
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right (5 cols): Student Copy & 3 Feature Links */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
                Dành cho Học sinh
              </span>
              <h2 className="font-serif text-3xl font-medium leading-snug tracking-tight text-foreground sm:text-4xl">
                Lộ trình luyện đề và theo dõi tiến độ cho Học sinh
              </h2>
              <p className="text-base leading-relaxed text-text-secondary">
                Luyện tập từng Part riêng lẻ hoặc làm trọn bộ đề thi thử, nhận bài tập từ giáo viên qua mã lớp và theo dõi biến động band điểm từng ngày.
              </p>

              <div className="divide-y divide-border border-y border-border">
                {STUDENT_HIGHLIGHTS.map((item) => (
                  <div key={item.href} className="flex items-start gap-3 py-3.5">
                    <item.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <div className="flex flex-col gap-1">
                      <h3 className="font-heading text-sm font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-text-secondary">
                        {item.description}
                      </p>
                      <Link
                        href={item.href}
                        className="inline-flex w-fit items-center gap-1 pt-0.5 text-xs font-medium text-primary hover:underline"
                      >
                        <span>{item.linkLabel}</span>
                        <IconChevronRight className="size-3.5" aria-hidden />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" variant="default" asChild>
                  <Link href="/student">
                    <span>Bắt đầu luyện đề</span>
                    <IconChevronRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/student/practice">Khám phá kho luyện tập</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* For Teachers: 7/5 Asymmetric Hairline Split */}
      <section id="teachers" className="border-b border-border bg-background py-16 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left (5 cols) */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
                Dành cho Giáo viên & Trung tâm
              </span>
              <h2 className="font-serif text-3xl font-medium leading-snug tracking-tight text-foreground sm:text-4xl">
                Quản lý lớp học, giao đề và chấm Writing tập trung
              </h2>
              <p className="text-base leading-relaxed text-text-secondary">
                Tối ưu quy trình giảng dạy: soạn đề chuẩn cấu trúc IELTS, giao bài đa lớp với một thao tác và chấm Writing liên tục không gián đoạn.
              </p>

              <ul className="flex flex-col gap-3">
                {TEACHER_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm font-medium text-foreground"
                  >
                    <IconCircleCheck
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <Button size="lg" variant="default" asChild>
                  <Link href="/teacher">Mở trang quản lý giáo viên</Link>
                </Button>
              </div>
            </div>

            {/* Right (7 cols): Continuous Writing Rubric Preview */}
            <div
              data-ui="teacher-dashboard-preview"
              className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 px-5 py-3.5">
                <div>
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    Thầy Nguyễn Mạnh Hùng · Chấm Writing liên tục
                  </h3>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    5 Lớp học · 128 Học sinh · Band trung bình: 6.4
                  </span>
                </div>
                <Badge variant="pending" withDot>
                  18 bài Writing chờ chấm
                </Badge>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-12 sm:divide-x sm:divide-y-0">
                <div className="flex flex-col gap-2.5 p-5 sm:col-span-6">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">Nguyễn Văn An</span>
                    <span className="font-mono text-muted-foreground tabular-nums">Bài 1 / 18</span>
                  </div>
                  <p className="font-serif text-sm leading-relaxed text-text-secondary">
                    “While vocational curricula equip learners with immediate workplace competencies, university-level inquiry fosters critical reasoning that remains durable across career shifts.”
                  </p>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    IELTS Academic Mock Test 01 · 274 từ
                  </span>
                </div>

                <div className="flex flex-col justify-between gap-4 bg-background p-5 sm:col-span-6">
                  <div className="divide-y divide-border text-xs">
                    {WRITING_RUBRIC_ROWS.map((row) => (
                      <div key={row.criterion} className="flex items-center justify-between py-2">
                        <span className="text-text-secondary">{row.criterion}</span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {row.score}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                      Writing: 6.5
                    </span>
                    <Button size="sm" variant="outline" asChild>
                      <Link href="/teacher/submissions">
                        <span>Lưu & Chuyển bài kế</span>
                        <IconChevronRight data-icon="inline-end" aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
