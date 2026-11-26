"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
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
import { formatApiError } from "@/lib/api/error-messages"
import { useCreateClassMutation } from "@/hooks/use-classes"

export interface CreateClassDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function CreateClassForm({
  createMutation,
  onClose,
}: {
  createMutation: ReturnType<typeof useCreateClassMutation>
  onClose: () => void
}) {
  const router = useRouter()
  const [name, setName] = React.useState("")
  const [desc, setDesc] = React.useState("")

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || createMutation.isPending) return

    try {
      const created = await createMutation.mutateAsync({
        name: name.trim(),
        description: desc.trim() || undefined,
      })
      toast.success("Tạo lớp học mới thành công!", {
        description: `Mã mời tham gia: ${created.code}`,
      })
      onClose()
      router.push(`/teacher/classes/${created.id}`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo lớp học. Vui lòng thử lại."))
    }
  }

  return (
    <form onSubmit={handleCreate}>
      <DialogHeader>
        <DialogTitle className="font-heading text-lg font-bold">
          Tạo lớp học mới
        </DialogTitle>
        <DialogDescription className="text-xs">
          Thiết lập thông tin lớp. Mã mời 6 ký tự sẽ được hệ thống tự sinh.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="space-y-1.5">
          <Label htmlFor="c-name" className="text-xs font-medium">
            Tên lớp học <span className="text-destructive">*</span>
          </Label>
          <Input
            id="c-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: IELTS Intensive 6.5+ (K24)"
            disabled={createMutation.isPending}
            required
            className="h-10 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="c-desc" className="text-xs font-medium">
            Mô tả / Mục tiêu lớp học
          </Label>
          <Input
            id="c-desc"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="VD: Mục tiêu band 6.5, học tối Thứ 2 - 4 - 6"
            disabled={createMutation.isPending}
            className="h-10 text-sm"
          />
        </div>
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={createMutation.isPending}
          onClick={onClose}
        >
          Hủy
        </Button>
        <Button type="submit" size="sm" className="font-bold" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Đang tạo..." : "Tạo lớp"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CreateClassDialog({ open, onOpenChange }: CreateClassDialogProps) {
  const createMutation = useCreateClassMutation()

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !createMutation.isPending) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!createMutation.isPending}
        onEscapeKeyDown={(e) => {
          if (createMutation.isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (createMutation.isPending) e.preventDefault()
        }}
      >
        {open && (
          <CreateClassForm
            createMutation={createMutation}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
