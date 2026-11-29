"use client"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ClassSummary } from "@/lib/api/types"

const STATUS_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang mở" },
  { value: "archived", label: "Lưu trữ" },
] as const

export interface AssignmentFilterBarProps {
  classes: ClassSummary[]
  effectiveClassId: string | undefined
  status: string
  total?: number
  onClassChange: (classId: string | null) => void
  onStatusChange: (status: string | null) => void
}

export function AssignmentFilterBar({
  classes,
  effectiveClassId,
  status,
  total,
  onClassChange,
  onStatusChange,
}: AssignmentFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={effectiveClassId ?? "all"}
          onValueChange={(v) => onClassChange(v === "all" ? null : v)}
        >
          <SelectTrigger size="sm" className="w-52">
            <SelectValue placeholder="Lớp" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Tất cả lớp</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={status}
          onValueChange={(val) => {
            if (!val) return
            onStatusChange(val === "all" ? null : val)
          }}
          aria-label="Lọc trạng thái đợt giao"
        >
          {STATUS_OPTIONS.map((opt, idx) => (
            <ToggleGroupItem
              key={opt.value}
              value={opt.value}
              className={
                idx === 0
                  ? "rounded-l-md px-3 text-xs font-medium"
                  : idx === STATUS_OPTIONS.length - 1
                    ? "rounded-r-md px-3 text-xs font-medium"
                    : "px-3 text-xs font-medium"
              }
            >
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {total !== undefined && (
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">{total}</span> đợt giao bài
        </p>
      )}
    </div>
  )
}
