"use client"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { Issue } from "@/features/exams/lib/exam-issues"

export interface ExamValidationIssuesCardProps {
  issues: Issue[]
  errors: Issue[]
  warnings: Issue[]
  onSelectSection: (index: number) => void
}

export function ExamValidationIssuesCard({
  issues,
  errors,
  warnings,
  onSelectSection,
}: ExamValidationIssuesCardProps) {
  return (
    <Card className="border-border">
      <CardHeader className="items-center border-b border-border pb-3">
        <CardTitle className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Kiểm tra hợp lệ
        </CardTitle>
        <CardAction>
          <Badge
            variant={errors.length ? "destructive" : warnings.length ? "warning" : "success"}
            className="font-sans tabular-nums"
          >
            {errors.length
              ? `${errors.length} lỗi`
              : warnings.length
                ? `${warnings.length} cảnh báo`
                : "Hợp lệ"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {issues.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-2.5 text-xs font-medium text-primary">
            <IconCircleCheck size={15} className="shrink-0" />
            <span>Đề đã sẵn sàng xuất bản!</span>
          </div>
        ) : (
          issues.map((issue, i) => (
            <button
              key={i}
              type="button"
              onClick={() =>
                issue.sectionIndex !== undefined && onSelectSection(issue.sectionIndex)
              }
              className={cn(
                "flex w-full items-start gap-2 rounded-md px-3 py-2 text-left text-xs transition-colors",
                issue.level === "error"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-[var(--warning-bg)] text-[var(--warning)]"
              )}
            >
              <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
              <span>{issue.message}</span>
            </button>
          ))
        )}
      </CardContent>
    </Card>
  )
}
