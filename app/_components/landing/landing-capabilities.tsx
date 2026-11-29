import { IconCircleCheck, IconPlayerPlay } from "@tabler/icons-react"

export function LandingCapabilities() {
  return (
    <section id="features" className="border-b border-border bg-background py-16 md:py-20">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 flex max-w-2xl flex-col gap-2.5">
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
            Môi trường làm bài
          </span>
          <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            Trải nghiệm thi máy tính toàn diện
          </h2>
          <p className="text-base leading-relaxed text-text-secondary">
            Thiết kế theo tiêu chuẩn thi IELTS trên máy tính quốc tế, tối ưu tập trung đọc hiểu và lưu bài tức thì.
          </p>
        </div>

        {/* 12-col Attio Hairline Strip with Real Micro-UI Artifacts */}
        <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {/* 1. Audio Timeline */}
          <div className="flex flex-col justify-between gap-5 p-5 sm:max-lg:border-r sm:max-lg:border-b">
            <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-3">
              <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <IconPlayerPlay className="size-3.5 text-primary" aria-hidden />
                  08:14 / 32:00
                </span>
                <span className="rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                  1.0x
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-bg-subtle">
                <div className="h-full w-1/3 rounded-sm bg-primary" />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
                <span>-5s</span>
                <span>Part 1–4</span>
                <span>+5s</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Trải nghiệm phòng nghe
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                Thanh phát âm thanh cố định luôn hiển thị; chế độ Luyện tập cho phép tua 5s và chỉnh tốc độ 0.8x–1.4x.
              </p>
            </div>
          </div>

          {/* 2. Reading Highlight */}
          <div className="flex flex-col justify-between gap-5 p-5 sm:max-lg:border-b">
            <div className="exam-theme-cream flex flex-col gap-2 rounded-md border border-border bg-background p-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                <span>PASSAGE 1</span>
                <span>S / M / L</span>
              </div>
              <p className="exam-prose text-xs leading-relaxed text-foreground">
                ...archival ledgers confirm{" "}
                <mark>monsoon trade routes</mark>{" "}
                remained active across coastal ports...
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Đọc hiểu chia đôi màn hình
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                Hai vùng cuộn độc lập giữa bài đọc và câu hỏi, giữ chính xác vị trí tô sáng và ghi chú văn bản.
              </p>
            </div>
          </div>

          {/* 3. Writing Counter */}
          <div className="flex flex-col justify-between gap-5 p-5 sm:max-lg:border-r">
            <div className="flex flex-col gap-2.5 rounded-md border border-border bg-background p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-muted-foreground">
                  Task 1
                </span>
                <span className="rounded-sm border border-[var(--success-border)] bg-[var(--success-bg)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--success)] tabular-nums">
                  168 / 150 từ
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <span className="rounded-sm border border-border bg-surface px-1.5 py-0.5 text-foreground">
                  Viết tự do
                </span>
                <span>|</span>
                <span>Khung 4 đoạn</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Không gian viết bài
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                Tách biệt Task 1 và Task 2, đếm từ chính xác theo thời gian thực và gợi ý cấu trúc luyện tập an toàn.
              </p>
            </div>
          </div>

          {/* 4. 0ms Local Save */}
          <div className="flex flex-col justify-between gap-5 p-5">
            <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--success)]">
                  <IconCircleCheck className="size-3.5 shrink-0" aria-hidden />
                  Đã lưu cục bộ 0ms
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>IndexedDB</span>
                <span>Đồng bộ máy chủ 2s</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Đồng bộ & Tự động lưu
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                Lưu tức thì vào trình duyệt sau mỗi thao tác và tự động khôi phục phiên thi khi mất kết nối.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
