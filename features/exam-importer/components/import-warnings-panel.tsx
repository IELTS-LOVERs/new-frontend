"use client"

import * as React from "react"
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { ExamImportWarning } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import { getWarningCodeMeta, parseWarningPath } from "../lib/import-warnings"

export interface ImportWarningsPanelProps {
  warnings: readonly ExamImportWarning[]
  onSelectWarning: (warning: ExamImportWarning) => void
  className?: string
}

function formatWarningLocation(warning: ExamImportWarning): string {
  const target = parseWarningPath(warning.path)
  if (target.sectionIndex === undefined) {
    return warning.path === "source" ? "Tài liệu nguồn" : "Tổng quát"
  }
  const parts = [`Phần ${target.sectionIndex + 1}`]
  if (target.groupIndex !== undefined) {
    parts.push(`Nhóm ${target.groupIndex + 1}`)
  }
  if (target.questionIndex !== undefined) {
    parts.push(`Câu ${target.questionIndex + 1}`)
  }
  return parts.join(" · ")
}

export function ImportWarningsPanel({
  warnings,
  onSelectWarning,
  className,
}: ImportWarningsPanelProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-border bg-surface p-3",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <IconAlertTriangle size={14} className="text-[var(--warning)]" aria-hidden />
          <span>Cảnh báo kiểm tra</span>
        </div>
        <Badge
          variant={warnings.length > 0 ? "warning" : "success"}
          className="px-1.5 py-0 text-[11px] tabular-nums"
        >
          {warnings.length}
        </Badge>
      </div>

      {warnings.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
          <IconCheck size={14} className="shrink-0 text-[var(--success)]" aria-hidden />
          <span>Không có cảnh báo nào. Sẵn sàng tạo đề nháp.</span>
        </div>
      ) : (
        <ul className="flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-0.5">
          {warnings.map((warning, idx) => {
            const meta = getWarningCodeMeta(warning.code)
            return (
              <li key={`${warning.path}-${warning.code}-${idx}`}>
                <button
                  type="button"
                  onClick={() => onSelectWarning(warning)}
                  className="flex w-full flex-col items-start gap-1 rounded-lg border border-border/80 bg-subtle/40 px-2.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <Badge variant={meta.variant} className="px-1.5 py-0 text-[10px]">
                      {meta.label}
                    </Badge>
                    <span className="truncate text-[10px] font-medium text-muted-foreground">
                      {formatWarningLocation(warning)}
                    </span>
                  </div>
                  <span className="text-xs leading-snug text-foreground">
                    {warning.message}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
