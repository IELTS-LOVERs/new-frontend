"use client"

import * as React from "react"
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
import { Textarea } from "@/components/ui/textarea"
import type { CollectionTreeNode, SkillType } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { SKILL_LABEL } from "@/lib/format"

export interface EditingCollectionNode {
  id?: string
  name: string
  parentId?: string | null
  description?: string
  isPremium?: boolean
  skills?: SkillType[]
}

export interface CollectionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingNode: EditingCollectionNode | null
  tree: CollectionTreeNode[]
  name: string
  onNameChange: (value: string) => void
  parentId: string
  onParentIdChange: (value: string) => void
  description: string
  onDescriptionChange: (value: string) => void
  isPremium: boolean
  onIsPremiumChange: (value: boolean) => void
  skills?: SkillType[]
  onSkillsChange?: (skills: SkillType[]) => void
  isPending: boolean
  onSubmit: (e: React.FormEvent) => void
}

const COLLECTION_SKILL_OPTIONS: SkillType[] = ["listening", "reading", "writing", "speaking"]

export function CollectionFormDialog({
  open,
  onOpenChange,
  editingNode,
  tree,
  name,
  onNameChange,
  parentId,
  onParentIdChange,
  description,
  onDescriptionChange,
  isPremium,
  onIsPremiumChange,
  skills = [],
  onSkillsChange,
  isPending,
  onSubmit,
}: CollectionFormDialogProps) {
  const toggleSkill = (skill: SkillType) => {
    if (!onSkillsChange) return
    if (skills.includes(skill)) {
      onSkillsChange(skills.filter((s) => s !== skill))
    } else {
      onSkillsChange([...skills, skill])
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
        className="max-w-md"
        showCloseButton={!isPending}
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {editingNode?.id ? "Sửa thông tin bộ đề" : "Tạo bộ đề mới"}
            </DialogTitle>
            <DialogDescription>
              {editingNode?.id
                ? "Cập nhật tên hoặc bộ đề cha."
                : "Thêm bộ đề mới vào cây thư viện giáo trình."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label htmlFor="col-name" className="text-xs">
                Tên bộ đề *
              </Label>
              <Input
                id="col-name"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="Ví dụ: Cambridge, Cam 8, Vol 6..."
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="col-parent" className="text-xs">
                Thuộc bộ đề cha
              </Label>
              <Select
                value={parentId}
                onValueChange={onParentIdChange}
                disabled={isPending}
              >
                <SelectTrigger id="col-parent" className="w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="root">
                      Không (Đây là bộ đề gốc)
                    </SelectItem>
                    {tree
                      .filter((r) => r._id !== editingNode?.id)
                      .map((r) => (
                        <SelectItem key={r._id} value={r._id}>
                          {r.name}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                Hệ thống hỗ trợ 2 cấp: Gốc (vd: Cambridge) → Quyển con (vd: Cam
                8).
              </p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="col-desc" className="text-xs">
                Mô tả (tuỳ chọn)
              </Label>
              <Textarea
                id="col-desc"
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Mô tả bộ đề..."
                disabled={isPending}
                rows={2}
              />
            </div>

            {onSkillsChange && (
              <div className="space-y-1.5">
                <Label className="text-xs">Phạm vi kỹ năng (Bộ đề riêng)</Label>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={skills.length === 0 ? "default" : "outline"}
                    disabled={isPending}
                    className="h-7 px-2.5 text-[11px]"
                    onClick={() => onSkillsChange([])}
                  >
                    Tất cả kỹ năng
                  </Button>
                  {COLLECTION_SKILL_OPTIONS.map((skill) => {
                    const active = skills.includes(skill)
                    return (
                      <Button
                        key={skill}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        disabled={isPending}
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() => toggleSkill(skill)}
                      >
                        {SKILL_LABEL[skill]}
                      </Button>
                    )
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Chọn riêng <span className="font-medium">Writing</span> để tách bộ đề Writing khỏi Reading / Listening khi chọn ở trang Luyện tập &amp; Trình soạn đề.
                </p>
              </div>
            )}

            {ENABLE_PREMIUM_TIERS && (
              <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                <Checkbox
                  id="col-is-premium"
                  checked={isPremium}
                  disabled={isPending}
                  onCheckedChange={(checked) =>
                    onIsPremiumChange(checked === true)
                  }
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="col-is-premium"
                    className="cursor-pointer text-xs font-semibold"
                  >
                    Bộ đề Nâng cao (chỉ tài khoản Nâng cao)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Nếu bật, toàn bộ đề thi trong bộ đề (hoặc quyển con của nó)
                    chỉ học viên tài khoản Nâng cao mới có thể tự luyện tập.
                  </p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending
                ? "Đang lưu..."
                : editingNode?.id
                  ? "Cập nhật"
                  : "Tạo mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
