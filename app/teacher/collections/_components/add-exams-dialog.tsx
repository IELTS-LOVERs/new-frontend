"use client"

import * as React from "react"
import { IconSearch } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useExamsQuery } from "@/hooks/use-exams"
import type { CollectionDetailExam, ExamKind, SkillType } from "@/lib/api/types"
import { AddExamsList } from "./add-exams-list"

export interface AddExamsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeCollectionName: string | undefined
  existingExams: CollectionDetailExam[]
  isPending: boolean
  onSubmit: (payload: {
    examIds: string[]
    testNumber: number
    part: number
  }) => Promise<boolean>
}

export function AddExamsDialog({
  open,
  onOpenChange,
  activeCollectionName,
  existingExams,
  isPending,
  onSubmit,
}: AddExamsDialogProps) {
  const [examSearch, setExamSearch] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [examKindFilter, setExamKindFilter] = React.useState<"all" | ExamKind>(
    "all"
  )
  const [examSkillFilter, setExamSkillFilter] = React.useState<string>("all")
  const [showUnassignedOnly, setShowUnassignedOnly] = React.useState(false)
  const [selectedExamIds, setSelectedExamIds] = React.useState<string[]>([])
  const [targetTestNumber, setTargetTestNumber] = React.useState("1")
  const [targetPart, setTargetPart] = React.useState("1")

  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setExamSearch("")
      setDebouncedSearch("")
      setExamKindFilter("all")
      setExamSkillFilter("all")
      setShowUnassignedOnly(false)
      setSelectedExamIds([])
      setTargetTestNumber("1")
      setTargetPart("1")
    }
  }

  React.useEffect(() => {
    if (!open) return
    const trimmed = examSearch.trim().slice(0, 200)
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed)
    }, 300)
    return () => clearTimeout(timer)
  }, [examSearch, open])

  const availableExamsQuery = useExamsQuery(
    {
      limit: 100,
      kind: examKindFilter !== "all" ? examKindFilter : undefined,
      search: debouncedSearch || undefined,
      skill:
        examSkillFilter !== "all" ? (examSkillFilter as SkillType) : undefined,
      hasCollection: showUnassignedOnly ? "false" : undefined,
    },
    open
  )

  const toggleExamId = (examId: string) => {
    setSelectedExamIds((prev) =>
      prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [...prev, examId]
    )
  }

  const handleConfirm = async () => {
    if (selectedExamIds.length === 0) return
    const ok = await onSubmit({
      examIds: selectedExamIds,
      testNumber: parseInt(targetTestNumber, 10) || 1,
      part: parseInt(targetPart, 10) || 1,
    })
    if (ok) {
      setSelectedExamIds([])
      onOpenChange(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="flex max-h-[85vh] max-w-2xl flex-col"
        showCloseButton={!isPending}
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>
            Thêm đề thi vào &quot;{activeCollectionName}&quot;
          </DialogTitle>
          <DialogDescription>
            Chọn các bài thi từ kho đề để gắn vào bộ đề này và thiết lập Đề số
            / Phần.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3 text-xs">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Gán vào Đề số</Label>
            <Input
              type="number"
              min="1"
              value={targetTestNumber}
              onChange={(e) => setTargetTestNumber(e.target.value)}
              disabled={isPending}
              className="h-8"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Gán vào Phần (Part / Passage)</Label>
            <Input
              type="number"
              min="1"
              max="4"
              value={targetPart}
              onChange={(e) => setTargetPart(e.target.value)}
              disabled={isPending}
              className="h-8"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 py-1">
          <div className="relative min-w-44 flex-1">
            <IconSearch className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={examSearch}
              onChange={(e) => setExamSearch(e.target.value)}
              placeholder="Tìm đề trong kho..."
              maxLength={200}
              disabled={isPending}
              className="h-8 pl-9 text-xs"
            />
          </div>
          <Select
            value={examKindFilter}
            onValueChange={(value) =>
              setExamKindFilter(value as "all" | ExamKind)
            }
            disabled={isPending}
          >
            <SelectTrigger
              size="sm"
              aria-label="Lọc loại học liệu"
              className="text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Tất cả loại</SelectItem>
                <SelectItem value="mock">Đề thi thử</SelectItem>
                <SelectItem value="practice">Bài luyện tập</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={examSkillFilter}
            onValueChange={setExamSkillFilter}
            disabled={isPending}
          >
            <SelectTrigger
              size="sm"
              aria-label="Lọc kỹ năng"
              className="text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Tất cả kỹ năng</SelectItem>
                <SelectItem value="reading">Reading</SelectItem>
                <SelectItem value="listening">Listening</SelectItem>
                <SelectItem value="writing">Writing</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="add-exams-unassigned-only"
            checked={showUnassignedOnly}
            disabled={isPending}
            onCheckedChange={(checked) => setShowUnassignedOnly(checked === true)}
          />
          <Label
            htmlFor="add-exams-unassigned-only"
            className="cursor-pointer text-xs font-normal text-muted-foreground"
          >
            Chỉ hiện đề chưa xếp vào bộ đề nào
          </Label>
        </div>

        <AddExamsList
          isLoading={availableExamsQuery.isLoading}
          isError={availableExamsQuery.isError}
          error={availableExamsQuery.error}
          items={availableExamsQuery.data?.items}
          selectedExamIds={selectedExamIds}
          existingExams={existingExams}
          onRetry={() => availableExamsQuery.refetch()}
          onToggleExamId={toggleExamId}
        />

        <DialogFooter className="mt-2 flex items-center justify-between sm:justify-between">
          <span className="text-xs text-muted-foreground">
            Đã chọn: <strong>{selectedExamIds.length}</strong> đề thi
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirm}
              disabled={selectedExamIds.length === 0 || isPending}
            >
              {isPending ? "Đang thêm..." : "Thêm vào bộ đề"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
