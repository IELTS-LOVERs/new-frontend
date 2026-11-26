"use client"

import * as React from "react"
import { IconRefresh, IconSearch } from "@tabler/icons-react"
import { SkillBadges } from "@/components/shared/skill-badges"
import { Badge } from "@/components/ui/badge"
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
import { Skeleton } from "@/components/ui/skeleton"
import { useExamsQuery } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import type { CollectionDetailExam, ExamKind, SkillType } from "@/lib/api/types"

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
  const [examKindFilter, setExamKindFilter] = React.useState<"all" | ExamKind>("all")
  const [examSkillFilter, setExamSkillFilter] = React.useState<string>("all")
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

  const items = availableExamsQuery.data?.items

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="max-w-2xl max-h-[85vh] flex flex-col"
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

        <div className="grid grid-cols-2 gap-3 border rounded-lg p-3 bg-muted/20 text-xs">
          <div className="space-y-1">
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
          <div className="space-y-1">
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
          <div className="relative flex-1 min-w-44">
            <IconSearch className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={examSearch}
              onChange={(e) => setExamSearch(e.target.value)}
              placeholder="Tìm đề trong kho..."
              maxLength={200}
              disabled={isPending}
              className="pl-9 h-8 text-xs"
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

        <div className="flex-1 overflow-y-auto border rounded-md divide-y max-h-[300px]">
          {availableExamsQuery.isLoading ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-full" />
            </div>
          ) : availableExamsQuery.isError ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-xs font-medium text-destructive">
                Không tải được danh sách đề thi
              </p>
              <p className="text-[11px] text-muted-foreground">
                {formatApiError(
                  availableExamsQuery.error,
                  "Vui lòng thử lại."
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => availableExamsQuery.refetch()}
              >
                <IconRefresh className="size-3" />
                Thử lại
              </Button>
            </div>
          ) : !items || items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Không tìm thấy bài thi phù hợp.
            </div>
          ) : (
            items.map((ex) => {
              const isSelected = selectedExamIds.includes(ex.id)
              const isAlreadyInCollection = existingExams.some(
                (e) => e._id === ex.id
              )
              const skills = ex.skills || []

              return (
                <div
                  key={ex.id}
                  onClick={() => toggleExamId(ex.id)}
                  className={`flex items-center gap-3 p-2.5 text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-primary/5 border-l-4 border-l-primary"
                      : "hover:bg-muted/40"
                  }`}
                >
                  <Checkbox
                    checked={isSelected}
                    onClick={(e) => e.stopPropagation()}
                    onCheckedChange={() => toggleExamId(ex.id)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <Badge
                        variant={ex.kind === "practice" ? "secondary" : "outline"}
                        className="text-[10px] py-0"
                      >
                        {ex.kind === "practice" ? "Luyện tập" : "Đề thi"}
                      </Badge>
                      <SkillBadges skills={skills} />
                      {isAlreadyInCollection && (
                        <Badge variant="secondary" className="text-[10px] py-0">
                          Đang trong bộ này
                        </Badge>
                      )}
                      {ex.curriculum?.collectionName &&
                        !isAlreadyInCollection && (
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 text-muted-foreground"
                          >
                            {ex.curriculum.collectionName}
                          </Badge>
                        )}
                    </div>
                    <div className="font-medium text-foreground truncate">
                      {ex.title}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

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
