"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { DoDontPair } from "./ds-helpers"
import { DS_PALETTE_QUESTIONS } from "./ds-data"

type PreviewPaperMode = "light" | "cream" | "dark"

export function DsRecipesSurfaces() {
  const [paperMode, setPaperMode] = React.useState<PreviewPaperMode>("cream")
  const [activeQuestion, setActiveQuestion] = React.useState<number>(3)
  const [answerChoice, setAnswerChoice] = React.useState<"TRUE" | "FALSE" | "NOT GIVEN">("NOT GIVEN")

  return (
    <>
      <section id="recipes" className="section ds-section">
        <div className="wrap ds-stack-lg">
          <div className="ds-section-head max-w-3xl">
            <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              03 · Quy chuẩn Do / Don&apos;t
            </span>
            <h2 className="ds-h2 text-foreground">
              Kỷ luật Bố cục & Ngôn ngữ Thị giác
            </h2>
            <p className="ds-body text-text-secondary">
              Mỗi quy tắc dưới đây được khóa bằng token và component để tránh lỗi lặp KPI, lồng padding kép hoặc bo tròn pill tràn lan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DoDontPair
              rule="Một nút Primary cho mỗi nhóm hành động; nút phụ dùng variant outline hoặc secondary."
              doContent={
                <>
                  <Button variant="default" size="sm">Bắt đầu làm bài</Button>
                  <Button variant="outline" size="sm">Xem hướng dẫn</Button>
                </>
              }
              dontContent={
                <>
                  <Button variant="default" size="sm">Bắt đầu làm bài</Button>
                  <Button variant="default" size="sm">Xem hướng dẫn</Button>
                </>
              }
            />

            <DoDontPair
              rule="Dùng đường kẻ hairline 1px hoặc Badge rounded-md gọn thay cho huy hiệu bo tròn lớn và chữ viết tắt tối nghĩa."
              doContent={
                <>
                  <Badge variant="success" withDot>Đạt tiến độ</Badge>
                  <span className="font-mono text-xs text-foreground tabular-nums">Band trung bình: 6.4</span>
                </>
              }
              dontContent={
                <>
                  <span className="rounded-full bg-[var(--success-bg)] px-4 py-1.5 text-xs text-[var(--success)]">
                    Đạt tiến độ
                  </span>
                  <span className="text-xs text-muted-foreground">Band TB: 6.4</span>
                </>
              }
            />
          </div>
        </div>
      </section>

      <section id="surfaces" className="section ds-section">
        <div className="wrap ds-stack">
          <div className="ds-section-head max-w-3xl">
            <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              04 · Bề mặt Phòng thi Hai cột
            </span>
            <h2 className="ds-h2 text-foreground">
              Phòng thi Đọc hiểu với 3 Chế độ Sáng · Giấy Cream · Tối
            </h2>
            <p className="ds-body text-text-secondary">
              Ngữ liệu sử dụng Newsreader tiếng Anh/Việt, hỗ trợ chuyển nhanh giữa 3 bề mặt đọc và bảng câu hỏi cố định không dùng CSS zoom.
            </p>
          </div>

          <div
            data-ui="exam-engine-specimen"
            className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle px-4 py-3">
              <span className="font-mono text-xs font-semibold text-foreground">
                PHÒNG THI · HAI CỘT SONG SONG
              </span>
              <div role="tablist" aria-label="Chế độ nền phòng thi" className="flex items-center gap-4">
                {(
                  [
                    { id: "light", label: "Sáng" },
                    { id: "cream", label: "Giấy Cream" },
                    { id: "dark", label: "Tối" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    role="tab"
                    aria-selected={paperMode === mode.id}
                    onClick={() => setPaperMode(mode.id)}
                    className={cn(
                      "cursor-pointer border-0 border-b-2 bg-transparent pb-1 text-xs font-medium transition-colors",
                      paperMode === mode.id
                        ? "border-primary font-semibold text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={cn(
                "grid flex-1 grid-cols-1 bg-background text-foreground sm:grid-cols-12",
                paperMode === "cream" && "exam-theme-cream",
                paperMode === "light" && "force-light",
                paperMode === "dark" && "exam-theme-dark"
              )}
            >
              <div className="flex flex-col gap-3 border-b border-border p-4 sm:col-span-7 sm:border-r sm:border-b-0 sm:p-6">
                <span className="block font-mono text-xs font-medium text-muted-foreground">
                  BÀI ĐỌC 1 · NEWSREADER
                </span>
                <h3 className="font-serif text-xl font-medium text-foreground">
                  Urban Canopy and Microclimate Regulation
                </h3>
                <p className="exam-prose max-w-[54ch] text-base leading-[1.75] text-foreground">
                  Thermal readings across four coastal districts showed that{" "}
                  <mark>continuous broadleaf shade</mark>{" "}
                  reduced afternoon surface heat compared with open stone plazas.
                </p>
              </div>

              <div className="flex flex-col justify-between gap-4 bg-surface p-4 text-foreground sm:col-span-5 sm:p-6">
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    Câu hỏi {activeQuestion}
                  </span>
                  <p className="text-sm leading-snug text-foreground">
                    Broadleaf trees lowered surface heat only during night-time.
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="Đáp án câu hỏi"
                    className="grid grid-cols-3 gap-2 pt-1 sm:flex sm:flex-col"
                  >
                    {(["TRUE", "FALSE", "NOT GIVEN"] as const).map((choice) => (
                      <label
                        key={choice}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-center rounded-md border px-3 py-2 text-xs font-medium transition-colors sm:justify-between",
                          answerChoice === choice
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border-strong bg-surface text-foreground hover:bg-item-hover"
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
                        <span className="hidden font-mono text-xs sm:inline">
                          {answerChoice === choice ? "Đã chọn" : "Chọn"}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="hidden border-t border-border pt-3 sm:block">
                  <span className="mb-2 block text-xs font-medium text-muted-foreground">
                    Bảng định vị câu hỏi:
                  </span>
                  <div
                    role="tablist"
                    aria-label="Chọn câu hỏi"
                    className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums"
                  >
                    {DS_PALETTE_QUESTIONS.map((q) => (
                      <button
                        key={q.num}
                        type="button"
                        role="tab"
                        aria-selected={activeQuestion === q.num}
                        onClick={() => setActiveQuestion(q.num)}
                        className={cn(
                          "flex size-8 cursor-pointer items-center justify-center rounded-md border font-semibold transition-colors",
                          activeQuestion === q.num
                            ? "border-primary bg-primary text-primary-foreground"
                            : q.flagged
                              ? "border-[var(--pending-border)] bg-[var(--pending-bg)] text-[var(--pending)]"
                              : q.answered
                                ? "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success)]"
                                : "border-border-strong bg-surface text-muted-foreground"
                        )}
                      >
                        {q.num}
                      </button>
                    ))}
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

export function DsFooter() {
  return (
      <footer className="closing ds-closing border-t border-border">
        <div className="wrap">
          <div className="ds-grid-12 items-start">
            <div className="ds-section-head min-w-0 gap-4 lg:col-span-6">
              <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
                05 · Tổng kết Hệ thống
              </span>
              <h2 className="ds-h2 text-foreground">
                Ứng dụng Hệ thống IELTS LOVERs vào Sản phẩm
              </h2>
              <p className="ds-body max-w-[48ch] text-text-secondary">
                Bộ token Sáng, Tối, Giấy Cream và Phòng thi Tối trong tệp CSS gốc phục vụ đồng thời trang giới thiệu và phòng thi máy tính chuyên sâu.
              </p>
              <div className="btn-row flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" variant="default" asChild>
                  <Link href="/student">Vào học thử</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/">Mở trang chủ</Link>
                </Button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div
                data-ui="verification-checklist"
                className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5 shadow-[var(--elevation-card)]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <Image
                      src="/logo.png"
                      alt="Logo IELTS LOVERs"
                      width={28}
                      height={17}
                      className="h-[17px] w-auto"
                    />
                    <span className="font-heading text-sm font-semibold text-foreground">
                      Tóm tắt Kiến trúc Token
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-primary">
                    Proposal C Refined
                  </span>
                </div>
                <ul className="divide-y divide-border font-mono text-xs text-foreground">
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Tương phản thân chữ</span>
                    <span>17.8 : 1 (AAA)</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Họ chữ tiếng Việt</span>
                    <span>Google Sans · Code · Newsreader</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Chế độ phòng thi</span>
                    <span>Sáng · Giấy Cream · Tối</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="text-muted-foreground">Bo góc thống nhất</span>
                    <span>4px / 6px / 8px / 10–12px</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="ds-closing-links grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <h3 className="ds-h3 text-foreground">Phân mục Hệ thống</h3>
              <ul className="flex flex-col gap-1 text-sm text-foreground">
                <li>
                  <a href="#foundations" className="hover:text-primary transition-colors">
                    Nền tảng & Độ tương phản
                  </a>
                </li>
                <li>
                  <a href="#components" className="hover:text-primary transition-colors">
                    Thành phần & Biểu đồ
                  </a>
                </li>
                <li>
                  <a href="#surfaces" className="hover:text-primary transition-colors">
                    Phòng thi Hai cột
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="ds-h3 text-foreground">Cổng Ứng dụng</h3>
              <ul className="flex flex-col gap-1 text-sm text-foreground">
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
              <h3 className="ds-h3 text-foreground">Quy chuẩn Kiểm định</h3>
              <p className="ds-body text-text-secondary">
                Sapphire Studio & Warm Ivory · Chuẩn hóa IELTS LOVERs.
              </p>
              <span className="block font-mono text-xs text-muted-foreground">
                Đặc tả Design System v2.0
              </span>
            </div>
          </div>
        </div>
      </footer>
  )
}
