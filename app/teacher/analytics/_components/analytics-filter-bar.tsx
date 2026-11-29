"use client"

import Link from "next/link"
import { IconCalendar, IconExternalLink } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export type AnalyticsViewMode = "class" | "exam"

export interface AnalyticsFilterBarProps {
  view: AnalyticsViewMode
  onViewChange: (nextView: AnalyticsViewMode) => void
  selectValue: string
  onSelectChange: (nextId: string) => void
  classes: Array<{ id: string; name: string }>
  exams: Array<{ id: string; title: string }>
  selectedClassId: string
  selectedExamId: string
  examClassId?: string | null
  onExamClassChange?: (classId: string | null) => void
}

export function AnalyticsFilterBar({
  view,
  onViewChange,
  selectValue,
  onSelectChange,
  classes,
  exams,
  selectedClassId,
  selectedExamId,
  examClassId,
  onExamClassChange,
}: AnalyticsFilterBarProps) {
  const hasOptions = view === "class" ? classes.length > 0 : exams.length > 0

  return (
    <div
      data-slot="analytics-filter-bar"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={view}
          onValueChange={(val) => {
            if (val === "class" || val === "exam") {
              onViewChange(val)
            }
          }}
          aria-label="Chế độ xem phân tích"
        >
          <ToggleGroupItem value="class" className="text-xs font-medium">
            Theo lớp
          </ToggleGroupItem>
          <ToggleGroupItem value="exam" className="text-xs font-medium">
            Theo đề
          </ToggleGroupItem>
        </ToggleGroup>

        <Select
          value={selectValue}
          onValueChange={onSelectChange}
          disabled={!hasOptions}
        >
          <SelectTrigger
            size="sm"
            aria-label={view === "class" ? "Chọn lớp học" : "Chọn đề thi"}
            className={view === "exam" ? "w-full min-w-0 sm:w-96 lg:w-[30rem]" : "w-full min-w-0 sm:w-72"}
          >
            <SelectValue placeholder={view === "class" ? "Chọn lớp học" : "Chọn đề thi"} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {view === "class"
                ? classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))
                : exams.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title}
                    </SelectItem>
                  ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {view === "exam" && onExamClassChange && (
          <Select value={examClassId ?? "all"} onValueChange={(value) => onExamClassChange(value === "all" ? null : value)}>
            <SelectTrigger size="sm" aria-label="Phạm vi lớp" className="w-full sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả lớp</SelectItem>
              {classes.map((row) => <SelectItem value={row.id} key={row.id}>{row.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex items-center gap-2">
        {view === "class" && selectedClassId && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/teacher/classes/${selectedClassId}/reports`}>
              <IconCalendar data-icon="inline-start" aria-hidden />
              <span>Báo cáo tuần</span>
            </Link>
          </Button>
        )}
        {view === "exam" && selectedExamId && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/teacher/exams/${selectedExamId}`}>
              <IconExternalLink data-icon="inline-start" aria-hidden />
              <span>Xem đề thi</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
