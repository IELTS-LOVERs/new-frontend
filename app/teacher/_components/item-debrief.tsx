"use client"

import { useState } from "react"
import { IconChevronLeft, IconChevronRight, IconDeviceProjector } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RichDocView } from "@/features/rich-text/render"
import type { ExamItemAnalysisRow } from "@/lib/api/types/product-intelligence"
import { SKILL_LABEL } from "@/lib/format"

export function ItemDebrief({
  items,
  title = "Phân tích câu hỏi",
  initialQuestion,
}: {
  items: ExamItemAnalysisRow[]
  title?: string
  initialQuestion?: string | null
}) {
  const [selected, setSelected] = useState(() => items.findIndex((item) => item.questionId === initialQuestion))
  const row = items[selected]
  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold sm:text-base">{title}</h2>
        {items.length > 0 && <Button type="button" variant="outline" size="sm" onClick={() => setSelected(0)}><IconDeviceProjector aria-hidden /> Chế độ trình chiếu</Button>}
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Câu hỏi</TableHead>
              <TableHead>Kỹ năng</TableHead>
              <TableHead className="text-right">Sai</TableHead>
              <TableHead className="text-right">Bỏ trống</TableHead>
              <TableHead>Đáp án</TableHead>
              <TableHead>Nhiễu thường gặp</TableHead>
              <TableHead className="text-right"><abbr title="Chỉ số phân loại">D</abbr></TableHead>
              <TableHead className="sr-only">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length ? items.map((item, index) => (
              <TableRow key={item.questionId}>
                <TableCell className="w-full min-w-32 max-w-72 whitespace-normal break-words text-sm">{item.questionNumber ? `Câu ${item.questionNumber} · ` : ""}{item.prompt}</TableCell>
                <TableCell><Badge variant={item.skill === "reading" ? "categoryTeal" : item.skill === "listening" ? "categoryBlue" : "categoryOrange"}>{SKILL_LABEL[item.skill]}</Badge></TableCell>
                <TableCell className="text-right tabular-nums">{item.wrongRatePct == null ? "—" : `${item.wrongRatePct}%`}{item.totalSubmitted != null && <span className="block text-xs text-muted-foreground">{item.totalSubmitted} bài</span>}</TableCell>
                <TableCell className="text-right tabular-nums">{item.blankRatePct == null ? "—" : `${item.blankRatePct}%`}</TableCell>
                <TableCell className="max-w-40 whitespace-normal break-words">{item.acceptedAnswer || "—"}</TableCell>
                <TableCell className="max-w-40 whitespace-normal break-words">{item.topWrongAnswer ? `${item.topWrongAnswer.value} · ${item.topWrongAnswer.count} bài` : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.discriminationIndex == null ? "—" : item.discriminationIndex <= 0
                    ? <Badge variant="destructive" title="Kiểm tra lại đáp án và cách đặt câu hỏi">{item.discriminationIndex.toFixed(2)}</Badge>
                    : item.discriminationIndex.toFixed(2)}
                </TableCell>
                <TableCell><Button type="button" size="icon-sm" variant="ghost" aria-label={`Chiếu câu ${item.questionNumber ?? index + 1}`} onClick={() => setSelected(index)}><IconDeviceProjector aria-hidden /></Button></TableCell>
              </TableRow>
            )) : <TableRow><TableCell colSpan={8} className="py-7 text-center text-sm text-muted-foreground">Chưa có dữ liệu câu hỏi.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!row} onOpenChange={(open) => { if (!open) setSelected(-1) }}>
        {row && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-5xl">
            <DialogHeader>
              <DialogTitle>Câu {row.questionNumber ?? selected + 1} · {SKILL_LABEL[row.skill]}</DialogTitle>
              <DialogDescription>Phần {row.part} · {row.totalSubmitted ?? "—"} bài làm</DialogDescription>
            </DialogHeader>
            <div className="min-w-0 break-words py-4 text-xl font-medium sm:text-3xl">{row.promptDoc ? <RichDocView doc={row.promptDoc} /> : row.prompt}</div>
            <dl className="grid gap-2 sm:grid-cols-2">
              <div className="min-w-0 rounded-lg bg-status-success-muted p-4 text-status-success-foreground"><dt className="text-sm font-medium">Đáp án chấp nhận</dt><dd className="mt-1 break-words text-xl">{row.acceptedAnswer || "—"}</dd></div>
              <div className="min-w-0 rounded-lg bg-status-warning-muted p-4 text-status-warning-foreground"><dt className="text-sm font-medium">Nhiễu thường gặp</dt><dd className="mt-1 break-words text-xl">{row.topWrongAnswer ? `${row.topWrongAnswer.value} · ${row.topWrongAnswer.pct}%` : "—"}</dd></div>
            </dl>
            <div className="flex justify-between gap-2">
              <Button type="button" variant="outline" size="sm" disabled={selected <= 0} onClick={() => setSelected(selected - 1)}><IconChevronLeft aria-hidden /> Câu trước</Button>
              <Button type="button" variant="outline" size="sm" disabled={selected + 1 >= items.length} onClick={() => setSelected(selected + 1)}>Câu sau <IconChevronRight aria-hidden /></Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}
