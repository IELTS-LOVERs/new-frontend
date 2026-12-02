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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { formatApiError } from "@/lib/api/error-messages"
import { createCollectionApi } from "@/lib/api/collections"
import { useUpdateExamCurriculumMutation } from "@/hooks/use-practice"
import { useCollectionTreeQuery } from "@/hooks/use-collections"
import type { IExamCurriculum, SkillType } from "@/lib/api/types"

const NONE_COLLECTION_VALUE = "__none__"

interface ExamCurriculumDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  examId: string
  examTitle?: string
  examSkills?: SkillType[]
  curriculum?: IExamCurriculum
  onSuccess?: (curriculum: IExamCurriculum) => void
}

export function ExamCurriculumDialog({
  open,
  onOpenChange,
  examId,
  examTitle,
  examSkills,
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
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false)
  const [quickColName, setQuickColName] = React.useState("")
  const [quickCreating, setQuickCreating] = React.useState(false)
  const [extraCollections, setExtraCollections] = React.useState<string[]>([])
  const [testNumber, setTestNumber] = React.useState<string>(
    curriculum?.testNumber ? String(curriculum.testNumber) : "1"
  )
  const [part, setPart] = React.useState<string>(
    curriculum?.part ? String(curriculum.part) : "1"
  )
  const [orderIndex, setOrderIndex] = React.useState<string>(
    curriculum?.orderIndex !== undefined ? String(curriculum.orderIndex) : "0"
  )

  const [selectGeneration, setSelectGeneration] = React.useState(0)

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
  const treeQuery = useCollectionTreeQuery(open)
  const treeData = treeQuery.data
  const isTreeLoaded = treeData !== undefined
  const rawTree = React.useMemo(() => treeData ?? [], [treeData])

  const tree = React.useMemo(() => {
    if (!examSkills || examSkills.length === 0) return rawTree
    const matchesSkill = (nodeSkills?: SkillType[]) =>
      !nodeSkills ||
      nodeSkills.length === 0 ||
      nodeSkills.some((sk) => examSkills.includes(sk))

    return rawTree
      .map((root) => {
        const filteredChildren = (root.children ?? []).filter((c) => matchesSkill(c.skills))
        if ((root.children?.length ?? 0) > 0) {
          if (filteredChildren.length === 0 && !matchesSkill(root.skills)) return null
          return { ...root, children: filteredChildren }
        }
        return matchesSkill(root.skills) ? root : null
      })
      .filter((node): node is NonNullable<typeof node> => node !== null)
  }, [rawTree, examSkills])

  const { selectableCollectionMap, selectableExactValues } = React.useMemo(() => {
    const byNormalized = new Map<string, string>()
    const exactValues = new Set<string>()
    for (const extra of extraCollections) {
      exactValues.add(extra)
      const key = extra.trim().toLowerCase()
      if (key && !byNormalized.has(key)) byNormalized.set(key, extra)
    }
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
  }, [tree, extraCollections])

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
    setSelectGeneration((g) => g + 1)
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
      toast.error(formatApiError(err, "Không thể cập nhật bộ đề."))
    }
  }

  const handleQuickCreateCollection = async () => {
    const trimmed = quickColName.trim()
    if (!trimmed) {
      toast.error("Vui lòng nhập tên bộ đề mới")
      return
    }
    setQuickCreating(true)
    try {
      const scopedSkills =
        examSkills && examSkills.length === 1 ? examSkills : undefined
      const created = await createCollectionApi({
        name: trimmed,
        ...(scopedSkills ? { skills: scopedSkills } : {}),
      })
      setExtraCollections((prev) =>
        prev.includes(created.name) ? prev : [...prev, created.name]
      )
      setHasEditedCollection(true)
      setCollectionName(created.name)
      setSelectGeneration((g) => g + 1)
      setQuickColName("")
      setQuickCreateOpen(false)
      void treeQuery?.refetch?.()
      toast.success(`Đã tạo bộ đề "${created.name}"`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo bộ đề mới."))
    } finally {
      setQuickCreating(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !mutation.isPending) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!mutation.isPending}
        onEscapeKeyDown={(e) => {
          if (mutation.isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (mutation.isPending) e.preventDefault()
        }}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold">
              Xếp vị trí vào Bộ đề (Metadata)
            </DialogTitle>
            <DialogDescription className="text-xs">
              {examTitle
                ? `Gắn "${examTitle}" vào một bộ đề có sẵn và đặt Đề số, Phần (Part / Passage). Để tạo hoặc sắp xếp cây thư mục bộ đề, hãy mở trang Quản lý cây bộ đề.`
                : "Gắn bài thi này vào một bộ đề có sẵn và đặt Đề số, Phần (Part / Passage). Để tạo hoặc sắp xếp cây thư mục bộ đề, hãy mở trang Quản lý cây bộ đề."}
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
                  href="/teacher/materials/exams?tab=collections"
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Quản lý cây bộ đề
                </Link>
              </div>
              <Select
                key={`${isTreeLoaded ? "tree-ready" : "tree-loading"}-${selectGeneration}`}
                value={collectionName === "" ? NONE_COLLECTION_VALUE : collectionName}
                onValueChange={(nextValue) => {
                  setHasEditedCollection(true)
                  setCollectionName(
                    nextValue === NONE_COLLECTION_VALUE ? "" : nextValue
                  )
                }}
                disabled={mutation.isPending}
              >
                <SelectTrigger
                  id="curriculum-collection-select"
                  className="w-full text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={NONE_COLLECTION_VALUE}>
                      -- Chưa phân nhóm bộ đề --
                    </SelectItem>
                    {hasUnlistedCollectionName && (
                      <SelectItem value={collectionName}>
                        {trimmedCollectionName} (Chưa có trong cây bộ đề)
                      </SelectItem>
                    )}
                    {extraCollections
                      .filter(
                        (name) =>
                          !tree.some(
                            (r) =>
                              r.name === name ||
                              r.children?.some((c) => c.name === name)
                          )
                      )
                      .map((name) => (
                        <SelectItem key={`extra-${name}`} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    {tree
                      .filter((root) => !root.children || root.children.length === 0)
                      .map((root) => (
                        <SelectItem key={root._id} value={root.name}>
                          {root.name}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                  {tree
                    .filter((root) => root.children && root.children.length > 0)
                    .map((root) => (
                      <SelectGroup key={root._id}>
                        <SelectLabel>{root.name}</SelectLabel>
                        {root.children.map((child) => (
                          <SelectItem key={child._id} value={child.name}>
                            {child.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                </SelectContent>
              </Select>
              {tree.length === 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Chưa có bộ đề nào trong cây thư mục. Tạo bộ đề mới tại{" "}
                  <Link
                    href="/teacher/materials/exams?tab=collections"
                    className="font-medium text-primary hover:underline"
                  >
                    Quản lý cây bộ đề
                  </Link>
                  .
                </p>
              )}

              <div className="pt-0.5">
                {quickCreateOpen ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={quickColName}
                      onChange={(e) => setQuickColName(e.target.value)}
                      placeholder={
                        examSkills?.includes("writing") && examSkills.length === 1
                          ? "VD: Bộ đề Writing Forecast..."
                          : "Tên bộ đề mới..."
                      }
                      disabled={quickCreating}
                      className="h-8 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={quickCreating}
                      className="h-8 px-2.5 text-xs"
                      onClick={() => void handleQuickCreateCollection()}
                    >
                      {quickCreating ? "Đang tạo..." : "Tạo"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={quickCreating}
                      className="h-8 px-2 text-xs"
                      onClick={() => setQuickCreateOpen(false)}
                    >
                      Huỷ
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuickCreateOpen(true)}
                    className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                  >
                    + Tạo nhanh bộ đề mới
                    {examSkills?.includes("writing") && examSkills.length === 1
                      ? " (riêng cho Writing)"
                      : ""}
                  </button>
                )}
              </div>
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
                  disabled={mutation.isPending}
                  className="h-9 font-mono text-xs tabular-nums"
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
                  disabled={mutation.isPending}
                  className="h-9 font-mono text-xs tabular-nums"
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
                  disabled={mutation.isPending}
                  className="h-9 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={mutation.isPending}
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
