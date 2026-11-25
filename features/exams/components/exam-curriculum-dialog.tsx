"use client"

import * as React from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { useUpdateExamCurriculumMutation } from "@/hooks/use-practice"
import { useCollectionTreeQuery } from "@/hooks/use-collections"
import type { IExamCurriculum } from "@/lib/api/types"

interface ExamCurriculumDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  examId: string
  examTitle?: string
  curriculum?: IExamCurriculum
  onSuccess?: (curriculum: IExamCurriculum) => void
}

export function ExamCurriculumDialog({
  open,
  onOpenChange,
  examId,
  examTitle,
  curriculum,
  onSuccess,
}: ExamCurriculumDialogProps) {
  const initialCollectionName = (curriculum?.collectionName ?? "").trim()
    ? (curriculum?.collectionName ?? "")
    : ""

  const [collectionName, setCollectionName] = React.useState(
    initialCollectionName
  )
  const [hasEditedCollection, setHasEditedCollection] = React.useState(false)
  const [testNumber, setTestNumber] = React.useState<string>(
    curriculum?.testNumber ? String(curriculum.testNumber) : "1"
  )
  const [part, setPart] = React.useState<string>(
    curriculum?.part ? String(curriculum.part) : "1"
  )
  const [orderIndex, setOrderIndex] = React.useState<string>(
    curriculum?.orderIndex !== undefined ? String(curriculum.orderIndex) : "0"
  )

  const initKey = open
    ? `${examId}|${curriculum?.collectionName ?? ""}|${curriculum?.testNumber ?? ""}|${curriculum?.part ?? ""}|${curriculum?.orderIndex ?? ""}`
    : null
  const [prevInitKey, setPrevInitKey] = React.useState<string | null>(null)
  if (initKey !== prevInitKey) {
    setPrevInitKey(initKey)
    if (open) {
      setCollectionName(initialCollectionName)
      setHasEditedCollection(false)
      setTestNumber(curriculum?.testNumber ? String(curriculum.testNumber) : "1")
      setPart(curriculum?.part ? String(curriculum.part) : "1")
      setOrderIndex(
        curriculum?.orderIndex !== undefined ? String(curriculum.orderIndex) : "0"
      )
    }
  }

  // Fetch real collections tree from database
  const { data: tree = [] } = useCollectionTreeQuery(open)

  const { selectableCollectionMap, selectableExactValues } = React.useMemo(() => {
    const byNormalized = new Map<string, string>()
    const exactValues = new Set<string>()
    for (const root of tree) {
      const hasChildren = Boolean(root.children && root.children.length > 0)
      if (!hasChildren) {
        exactValues.add(root.name)
        const key = root.name.trim().toLowerCase()
        if (key && !byNormalized.has(key)) {
          byNormalized.set(key, root.name)
        }
        continue
      }
      for (const child of root.children ?? []) {
        exactValues.add(child.name)
        const key = child.name.trim().toLowerCase()
        if (key && !byNormalized.has(key)) {
          byNormalized.set(key, child.name)
        }
      }
    }
    return {
      selectableCollectionMap: byNormalized,
      selectableExactValues: exactValues,
    }
  }, [tree])

  const trimmedCollectionName = collectionName.trim()
  const canonicalMatch = trimmedCollectionName
    ? selectableCollectionMap.get(trimmedCollectionName.toLowerCase())
    : undefined

  if (
    open &&
    !hasEditedCollection &&
    canonicalMatch !== undefined &&
    canonicalMatch !== collectionName
  ) {
    setCollectionName(canonicalMatch)
  }

  const hasUnlistedCollectionName =
    trimmedCollectionName !== "" && !selectableExactValues.has(collectionName)

  const mutation = useUpdateExamCurriculumMutation()

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const payload: Partial<IExamCurriculum> = {
      collectionName: collectionName.trim() || null,
      testNumber: testNumber ? parseInt(testNumber, 10) : null,
      part: part ? parseInt(part, 10) : null,
      orderIndex: orderIndex ? parseInt(orderIndex, 10) : null,
    }

    try {
      await mutation.mutateAsync({
        examId,
        payload,
      })
      toast.success("Cập nhật thông tin bộ đề thành công!")
      onSuccess?.({
        collectionName: collectionName.trim() || undefined,
        testNumber: testNumber ? parseInt(testNumber, 10) : undefined,
        part: part ? parseInt(part, 10) : undefined,
        orderIndex: orderIndex ? parseInt(orderIndex, 10) : undefined,
      })
      onOpenChange(false)
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Không thể cập nhật bộ đề."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold">
              Xếp vị trí vào Bộ đề (Metadata)
            </DialogTitle>
            <DialogDescription className="text-xs">
              {examTitle
                ? `Gắn "${examTitle}" vào một bộ đề có sẵn và đặt số Test, Part/Passage. Để tạo hoặc sắp xếp cây thư mục bộ đề, hãy mở trang Quản lý cây bộ đề.`
                : "Gắn bài thi này vào một bộ đề có sẵn và đặt số Test, Part/Passage. Để tạo hoặc sắp xếp cây thư mục bộ đề, hãy mở trang Quản lý cây bộ đề."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-xs">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="curriculum-collection-select"
                  className="text-xs font-medium"
                >
                  Thuộc bộ đề thi nào
                </Label>
                <Link
                  href="/teacher/collections"
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Quản lý cây bộ đề
                </Link>
              </div>
              <select
                id="curriculum-collection-select"
                value={collectionName}
                onChange={(e) => {
                  setHasEditedCollection(true)
                  setCollectionName(e.target.value)
                }}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-none"
              >
                <option value="">-- Chưa phân nhóm bộ đề --</option>
                {hasUnlistedCollectionName && (
                  <option value={collectionName}>
                    {trimmedCollectionName} (Chưa có trong cây bộ đề)
                  </option>
                )}
                {tree.map((root) => {
                  const hasChildren = root.children && root.children.length > 0
                  if (!hasChildren) {
                    return (
                      <option key={root._id} value={root.name}>
                        {root.name}
                      </option>
                    )
                  }
                  return (
                    <optgroup key={root._id} label={root.name}>
                      {root.children.map((child) => (
                        <option key={child._id} value={child.name}>
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  )
                })}
              </select>
              {tree.length === 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Chưa có bộ đề nào trong cây thư mục. Tạo bộ đề mới tại{" "}
                  <Link
                    href="/teacher/collections"
                    className="font-medium text-primary hover:underline"
                  >
                    Quản lý cây bộ đề
                  </Link>
                  .
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="curriculum-test-number" className="text-xs font-medium">
                  Test số
                </Label>
                <Input
                  id="curriculum-test-number"
                  type="number"
                  min={1}
                  value={testNumber}
                  onChange={(e) => setTestNumber(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="curriculum-part" className="text-xs font-medium">
                  Part / Passage
                </Label>
                <Input
                  id="curriculum-part"
                  type="number"
                  min={1}
                  max={4}
                  value={part}
                  onChange={(e) => setPart(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="curriculum-order-index" className="text-xs font-medium">
                  Thứ tự hiển thị
                </Label>
                <Input
                  id="curriculum-order-index"
                  type="number"
                  min={0}
                  value={orderIndex}
                  onChange={(e) => setOrderIndex(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending}
              className="text-xs font-medium"
            >
              {mutation.isPending ? "Đang lưu..." : "Lưu cài đặt"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
