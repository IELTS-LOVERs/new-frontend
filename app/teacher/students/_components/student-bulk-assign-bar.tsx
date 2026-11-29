"use client"

import Link from "next/link"
import { IconUserPlus } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ClassSummary } from "@/lib/api/types"

export interface StudentBulkAssignBarProps {
  selectedCount: number
  classes: ClassSummary[]
  targetClassId: string
  onTargetClassChange: (classId: string) => void
  isPending: boolean
  onAddSelected: () => void
  onClearSelection: () => void
}

export function StudentBulkAssignBar({
  selectedCount,
  classes,
  targetClassId,
  onTargetClassChange,
  isPending,
  onAddSelected,
  onClearSelection,
}: StudentBulkAssignBarProps) {
  if (selectedCount <= 0) return null

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary-soft/50 px-4 py-2.5">
      <p className="text-xs font-medium text-foreground tabular-nums">
        Đã chọn{" "}
        <span className="font-mono font-semibold text-primary">
          {selectedCount}
        </span>{" "}
        học sinh
      </p>
      <Select value={targetClassId} onValueChange={onTargetClassChange}>
        <SelectTrigger size="sm" className="w-full sm:w-56">
          <SelectValue placeholder="Chọn lớp để thêm" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {classes.map((cls) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button
        variant="default"
        size="sm"
        className="font-semibold"
        disabled={!targetClassId || isPending}
        isLoading={isPending}
        onClick={onAddSelected}
      >
        <IconUserPlus data-icon="inline-start" aria-hidden />
        <span>Thêm vào lớp</span>
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onClearSelection}
        disabled={isPending}
      >
        Bỏ chọn
      </Button>
      {classes.length === 0 && (
        <span className="text-[11px] text-muted-foreground">
          Bạn chưa có lớp nào —{" "}
          <Link
            href="/teacher/classes"
            className="text-primary underline-offset-2 hover:underline"
          >
            tạo lớp trước
          </Link>
          .
        </span>
      )}
    </div>
  )
}
