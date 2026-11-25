"use client"

import Link from "next/link"
import { IconUserPlus } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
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
    <Card className="border-primary/30 bg-primary/5 shadow-xs">
      <CardContent className="flex flex-wrap items-center gap-3 p-3">
        <p className="text-xs font-medium text-foreground">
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
            {classes.map((cls) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="gap-1.5 font-semibold"
          disabled={!targetClassId || isPending}
          isLoading={isPending}
          onClick={onAddSelected}
        >
          <IconUserPlus size={14} /> Thêm vào lớp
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
      </CardContent>
    </Card>
  )
}
