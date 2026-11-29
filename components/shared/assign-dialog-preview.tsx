"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { ClassSummary, ExamListItem } from "@/lib/api/types"
import {
  IconAdjustments,
  IconCalendar,
  IconChecklist,
  IconFileText,
  IconUsers,
} from "@tabler/icons-react"

export interface AssignDialogPreviewProps {
  selectedExam?: ExamListItem
  target: "class" | "students"
  selectedClasses: ClassSummary[]
  rosterClass?: ClassSummary
  selectedStudentCount: number
  recipientCount: number
  unlimited: boolean
  deadline: string
  maxAttempts: string
  shuffle: boolean
  showScores: boolean
  progress: { done: number; total: number } | null
}

export function AssignDialogPreview({
  selectedExam,
  target,
  selectedClasses,
  rosterClass,
  selectedStudentCount,
  recipientCount,
  unlimited,
  deadline,
  maxAttempts,
  shuffle,
  showScores,
  progress,
}: AssignDialogPreviewProps) {
  const formattedDeadline = unlimited
    ? "Không giới hạn"
    : deadline
      ? deadline.replace("T", " ")
      : "Chưa chọn hạn nộp"

  return (
    <aside
      aria-label="Tóm tắt cấu hình giao bài"
      className="flex flex-col justify-between gap-4 border-t border-border bg-bg-subtle p-5 md:border-t-0 md:border-l md:pt-11"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconChecklist size={16} className="text-primary" aria-hidden />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tóm tắt giao bài
            </span>
          </div>
          {target === "class" && selectedClasses.length > 1 && (
            <Badge variant="info" className="tabular-nums">
              {selectedClasses.length} lớp
            </Badge>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3.5">
          <div className="flex items-start gap-2.5">
            <IconFileText size={15} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[11px] text-muted-foreground">Đề thi</span>
              <span className="truncate text-xs font-semibold text-foreground">
                {selectedExam?.title ?? "Chưa chọn đề thi"}
              </span>
              {selectedExam && (
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {selectedExam.durationMinutes} phút · {selectedExam.sectionsCount} phần
                </span>
              )}
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2.5">
            <IconUsers size={15} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">Đối tượng nhận</span>
                <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {recipientCount} học sinh
                </span>
              </div>

              {target === "class" ? (
                selectedClasses.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedClasses.map((cls) => (
                      <Badge key={cls.id} variant="secondary" className="max-w-full truncate">
                        {cls.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Chưa chọn lớp nào</span>
                )
              ) : (
                <span className="text-xs text-foreground">
                  {selectedStudentCount} học sinh
                  {rosterClass ? ` · lớp ${rosterClass.name}` : ""}
                </span>
              )}
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2.5">
            <IconCalendar size={15} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-muted-foreground">Hạn nộp</span>
              <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                {formattedDeadline}
              </span>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2.5">
            <IconAdjustments
              size={15}
              className="mt-0.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <div className="flex flex-1 flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Quy tắc làm bài</span>
              <div className="flex flex-col gap-1 text-xs text-foreground">
                <span className="font-mono tabular-nums">Tối đa {maxAttempts} lượt làm</span>
                <span className="text-muted-foreground">
                  {shuffle ? "Có trộn thứ tự câu hỏi" : "Giữ nguyên thứ tự câu hỏi"}
                </span>
                <span className="text-muted-foreground">
                  {showScores ? "Hiện điểm ngay khi nộp" : "Ẩn điểm cho tới khi giáo viên mở"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Giao <span className="font-semibold text-foreground">{selectedExam?.title ?? "—"}</span>{" "}
          cho <span className="font-semibold text-foreground">{recipientCount} học sinh</span>
          {target === "class" && selectedClasses.length === 1
            ? ` lớp ${selectedClasses[0].name}`
            : target === "class" && selectedClasses.length > 1
              ? ` thuộc ${selectedClasses.length} lớp`
              : ""}
          {" · "}
          {unlimited ? "không giới hạn thời gian" : `hạn ${formattedDeadline}`}.
        </p>

        {progress && (
          <p className="font-mono text-xs font-medium text-primary tabular-nums">
            Đang giao: {progress.done}/{progress.total} học sinh...
          </p>
        )}
      </div>
    </aside>
  )
}
