"use client"

import { IconArrowRight, IconBulb, IconCheck, IconCloudOff, IconLoader2 } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { OutlineSaveStatus } from "@/features/exam-engine/hooks/use-writing-outline"
import type {
  WritingOutlineDto,
  WritingOutlineTask1,
  WritingOutlineTask2,
} from "@/lib/api/types"
import { OutlineTask1Form } from "./outline-task1-form"
import { OutlineTask2Form } from "./outline-task2-form"

export interface OutlineBuilderProps {
  task: 1 | 2
  questionId: string
  outline: WritingOutlineDto
  saveStatus: OutlineSaveStatus
  outlineTips?: string[]
  onChange: (patch: { task1?: WritingOutlineTask1; task2?: WritingOutlineTask2 }) => void
  onStartWriting: () => void
}

function SaveStatusChip({ status }: { status: OutlineSaveStatus }) {
  if (status === "saving") {
    return (
      <Badge variant="info" className="gap-1 text-[11px]">
        <IconLoader2 className="size-3 animate-spin" aria-hidden />
        <span>Đang lưu…</span>
      </Badge>
    )
  }
  if (status === "saved") {
    return (
      <Badge variant="success" className="gap-1 text-[11px]">
        <IconCheck className="size-3" aria-hidden />
        <span>Đã lưu</span>
      </Badge>
    )
  }
  if (status === "offline") {
    return (
      <Badge variant="warning" className="gap-1 text-[11px]">
        <IconCloudOff className="size-3" aria-hidden />
        <span>Lưu tạm ngoại tuyến</span>
      </Badge>
    )
  }
  if (status === "error") {
    return (
      <Badge variant="destructive" className="text-[11px]">
        Lỗi lưu dàn ý
      </Badge>
    )
  }
  return null
}

export function OutlineBuilder({
  task,
  outline,
  saveStatus,
  outlineTips,
  onChange,
  onStartWriting,
}: OutlineBuilderProps) {
  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2">
          <h3 className="font-heading text-sm font-bold text-foreground">
            Phân tích đề &amp; Lập dàn ý
          </h3>
          <SaveStatusChip status={saveStatus} />
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onStartWriting}
          className="h-8 gap-1.5 text-xs font-semibold"
        >
          <span>Bắt đầu viết</span>
          <IconArrowRight className="size-3.5" aria-hidden />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {outlineTips && outlineTips.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-border bg-primary-soft/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
              <IconBulb className="size-3.5" aria-hidden />
              <span>Gợi ý lập dàn ý từ giáo viên</span>
            </div>
            <ul className="list-disc space-y-1 pl-4 text-xs text-foreground">
              {outlineTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}

        {task === 1 ? (
          <OutlineTask1Form
            value={
              outline.task1 ?? {
                diagramAbout: "",
                overview: "",
                bodyGroups: [
                  { label: "Body 1", details: "" },
                  { label: "Body 2", details: "" },
                ],
              }
            }
            onChange={(task1) => onChange({ task1 })}
          />
        ) : (
          <OutlineTask2Form
            value={
              outline.task2 ?? {
                position: "",
                organisation: "parallel",
                paragraphs: [{}, {}],
              }
            }
            onChange={(task2) => onChange({ task2 })}
          />
        )}
      </div>
    </div>
  )
}
