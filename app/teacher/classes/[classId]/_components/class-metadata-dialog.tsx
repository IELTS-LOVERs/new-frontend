"use client"

import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useUpdateClassMutation } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassDetail } from "@/lib/api/types"

const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]

export function ClassMetadataDialog({ klass, onClose }: { klass: ClassDetail; onClose: () => void }) {
  const update = useUpdateClassMutation(klass.id)
  const [days, setDays] = useState(klass.schedule?.daysOfWeek ?? [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "").trim()
    const startTime = value("startTime")
    const endTime = value("endTime")
    if (startTime && endTime && startTime >= endTime) {
      toast.error("Giờ kết thúc phải sau giờ bắt đầu.")
      return
    }
    try {
      await update.mutateAsync({
        targetBand: value("targetBand") ? Number(value("targetBand")) : null,
        level: value("level") || null,
        status: value("status") === "archived" ? "archived" : "active",
        schedule: days.length || startTime || endTime ? {
          daysOfWeek: [...days].sort((a, b) => a - b),
          startTime: startTime || undefined,
          endTime: endTime || undefined,
          timezone: klass.schedule?.timezone ?? "Asia/Ho_Chi_Minh",
          nextSessionAt: klass.schedule?.nextSessionAt,
        } : null,
      })
      toast.success("Đã lưu thông tin lớp")
      onClose()
    } catch (error) {
      toast.error(formatApiError(error, "Không thể cập nhật lớp học."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Cài đặt lớp</DialogTitle><DialogDescription>{klass.name}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">Mục tiêu Band<Input name="targetBand" type="number" min={0} max={9} step={0.5} defaultValue={klass.targetBand ?? undefined} /></label>
          <label className="space-y-1 text-sm">Trình độ<Input name="level" maxLength={60} defaultValue={klass.level ?? ""} /></label>
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="text-sm">Lịch học trong tuần</legend>
            <div className="flex flex-wrap gap-1.5">{weekdays.map((label, day) => (
              <Button key={day} type="button" size="sm" variant={days.includes(day) ? "secondary" : "outline"}
                aria-pressed={days.includes(day)} onClick={() => setDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day])}>{label}</Button>
            ))}</div>
          </fieldset>
          <label className="space-y-1 text-sm">Bắt đầu<Input name="startTime" type="time" defaultValue={klass.schedule?.startTime} /></label>
          <label className="space-y-1 text-sm">Kết thúc<Input name="endTime" type="time" defaultValue={klass.schedule?.endTime} /></label>
          <label className="space-y-1 text-sm sm:col-span-2">Trạng thái
            <select name="status" defaultValue={klass.status ?? "active"} className="block h-9 w-full rounded-md border bg-background px-2">
              <option value="active">Đang hoạt động</option><option value="archived">Đã lưu trữ</option>
            </select>
          </label>
          <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" onClick={onClose}>Hủy</Button><Button type="submit" disabled={update.isPending}>Lưu cài đặt</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
