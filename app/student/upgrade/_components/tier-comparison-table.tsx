"use client"

import { IconCheck, IconCrown, IconMinus } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface ComparisonRow {
  feature: string
  free: string | boolean
  pro: string | boolean
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    feature: "Kho đề tự luyện Listening, Reading, Writing",
    free: "Các đề cơ bản",
    pro: "Toàn bộ kho đề PRO",
  },
  {
    feature: "Quy trình luyện đề 4–5 bước (Từ vựng, Dictation, Vận dụng)",
    free: false,
    pro: true,
  },
  {
    feature: "Video chữa bài, PDF giải chi tiết & Bài mẫu",
    free: false,
    pro: true,
  },
  {
    feature: "Tra từ điển inline & Dịch ngữ cảnh AI",
    free: false,
    pro: true,
  },
  {
    feature: "Sổ từ vựng cá nhân & Ôn tập Flashcard SM-2",
    free: "Chỉ xem lại từ đã lưu",
    pro: "Lưu & ôn tập không giới hạn",
  },
  {
    feature: "Chấm điểm & sửa lỗi AI Writing / Speaking",
    free: "Giới hạn theo ngày",
    pro: "Hạn mức gói PRO nâng cao",
  },
  {
    feature: "Khóa học video & Lộ trình chuyên sâu (thuộc gói PRO)",
    free: "Học thử bài miễn phí",
    pro: true,
  },
]

function CellValue({ value, isPro }: { value: string | boolean; isPro?: boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1 font-medium text-[var(--success)]">
        <IconCheck size={15} aria-hidden />
        <span>Mở toàn bộ</span>
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <IconMinus size={14} aria-hidden />
        <span>Không hỗ trợ</span>
      </span>
    )
  }
  return (
    <span className={isPro ? "font-medium text-foreground" : "text-muted-foreground"}>
      {value}
    </span>
  )
}

export function TierComparisonTable() {
  return (
    <Card>
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
          <IconCrown size={18} className="text-[var(--brand-brass)]" aria-hidden />
          <span>So sánh quyền lợi FREE &amp; PRO</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng so sánh gói FREE và PRO"
          className="overflow-x-auto"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[220px]">Tính năng</TableHead>
                <TableHead className="min-w-[140px]">
                  <Badge variant="neutral">FREE</Badge>
                </TableHead>
                <TableHead className="min-w-[160px]">
                  <Badge variant="pending">PRO</Badge>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPARISON_ROWS.map((row) => (
                <TableRow key={row.feature}>
                  <TableCell className="font-medium whitespace-normal text-foreground">
                    {row.feature}
                  </TableCell>
                  <TableCell className="text-xs whitespace-normal">
                    <CellValue value={row.free} />
                  </TableCell>
                  <TableCell className="text-xs whitespace-normal">
                    <CellValue value={row.pro} isPro />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
