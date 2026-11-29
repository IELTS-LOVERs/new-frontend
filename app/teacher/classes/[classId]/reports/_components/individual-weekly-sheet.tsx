"use client"

import { createPortal } from "react-dom"
import { IconCopy, IconPrinter } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QueryError } from "@/components/shared/query-states"
import { useIndividualWeeklyReportQuery } from "@/hooks/use-practice"
import type { IndividualWeeklyReport, QuestionGroupType } from "@/lib/api/types"
import { formatBand, formatDayMonth, QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"

function Summary({ report }: { report: IndividualWeeklyReport }) {
  const skills = report.rollingSkills
  const skillsText = skills ? [
    ["Listening", skills.listening], ["Reading", skills.reading], ["Writing", skills.writing], ["Speaking", skills.speaking],
  ].flatMap(([label, band]) => typeof band === "number" ? [`${label} ${formatBand(band)}`] : []).join(" · ") : ""
  const group = report.weakestGroupType
  return (
    <div className="space-y-3 text-sm">
      <p>{report.class.name} · {formatDayMonth(report.week.from)} – {formatDayMonth(report.week.to)}</p>
      {report.teacherName && <p>Giáo viên {report.teacherName}</p>}
      <dl className="grid grid-cols-2 gap-3 border-y py-3 sm:grid-cols-3">
        <div><dt>Bài đã nộp</dt><dd className="text-lg font-semibold tracking-[-0.03em] tabular-nums">{report.assignmentsCompleted}/{report.assignmentsDue}</dd></div>
        <div><dt>Lượt Practice</dt><dd className="text-lg font-semibold tracking-[-0.03em] tabular-nums">{report.practiceAttempts}</dd></div>
        <div><dt>Độ chính xác</dt><dd className="text-lg font-semibold tracking-[-0.03em] tabular-nums">{report.practiceAccuracy == null ? "—" : `${report.practiceAccuracy}%`}</dd></div>
      </dl>
      {skillsText && <p><strong>Phong độ gần đây</strong><br />{skillsText}</p>}
      {group && <p><strong>Dạng cần luyện</strong><br />{QUESTION_GROUP_TYPE_LABEL[group.groupType as QuestionGroupType] ?? group.groupType} · {group.accuracyPct}% đúng trên {group.totalQuestions} câu</p>}
      {report.recentWritingFeedback && <p className="whitespace-pre-wrap"><strong>Nhận xét Writing</strong><br />{report.recentWritingFeedback}</p>}
      {report.speakingEvaluation && <p className="whitespace-pre-wrap"><strong>Speaking Band {formatBand(report.speakingEvaluation.overallBand)}</strong><br />{report.speakingEvaluation.nextFocus || report.speakingEvaluation.notes}</p>}
    </div>
  )
}

export function IndividualWeeklySheet({ classId, studentId, weekStart, onClose }: { classId: string; studentId: string; weekStart: string; onClose: () => void }) {
  const query = useIndividualWeeklyReportQuery(classId, studentId, { weekStart })
  const report = query.data
  async function copySummary() {
    if (!report) return
    const text = report.zaloPlainTextSummary || [
      `Báo cáo tuần · ${report.student.fullName}`,
      `${report.class.name} · ${formatDayMonth(report.week.from)} – ${formatDayMonth(report.week.to)}`,
      `Đã nộp ${report.assignmentsCompleted}/${report.assignmentsDue} bài · Luyện tập ${report.practiceAttempts} lượt`,
      report.recentWritingFeedback && `Writing: ${report.recentWritingFeedback}`,
      report.speakingEvaluation?.nextFocus && `Speaking: ${report.speakingEvaluation.nextFocus}`,
    ].filter(Boolean).join("\n")
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Đã sao chép tóm tắt báo cáo")
    } catch {
      toast.error("Không thể sao chép tóm tắt.")
    }
  }
  return (
    <>
      <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Phiếu tuần cá nhân</DialogTitle>
            <DialogDescription>{report?.student.fullName ?? "Tiến độ và nhận xét trong tuần"}</DialogDescription>
          </DialogHeader>
          {query.isError ? <QueryError error={query.error} onRetry={() => query.refetch()} />
            : report ? <Summary report={report} /> : <p role="status" className="py-4 text-sm text-muted-foreground">Đang tải báo cáo…</p>}
          {report && <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void copySummary()}><IconCopy aria-hidden />Sao chép tóm tắt Zalo</Button>
            <Button type="button" onClick={() => window.print()}><IconPrinter aria-hidden />In / Lưu PDF</Button>
          </DialogFooter>}
        </DialogContent>
      </Dialog>
      {report && typeof document !== "undefined" && createPortal(
        <article className="individual-weekly-print hidden print:block">
          <style>{`@media print {
            body > :not(.individual-weekly-print) { display: none !important }
            body > .individual-weekly-print { display: block !important; color: #111; background: #fff; padding: 1cm }
          }`}</style>
          <h1 className="mb-1 text-2xl font-semibold">Báo cáo tuần</h1>
          <h2 className="mb-3 text-lg font-semibold">{report.student.fullName}</h2>
          <Summary report={report} />
        </article>, document.body)}
    </>
  )
}
