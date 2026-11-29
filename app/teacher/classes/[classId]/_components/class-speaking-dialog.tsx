"use client"

import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useBatchCreateSpeakingEvaluationsMutation, useCreateSpeakingEvaluationMutation } from "@/hooks/use-speaking"
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassDetail } from "@/lib/api/types"
import type { SpeakingEvaluationInput } from "@/lib/api/speaking"

const criteria = ["fc", "lr", "gra", "p"] as const

export function ClassSpeakingDialog({ klass, onClose }: { klass: ClassDetail; onClose: () => void }) {
  const [batch, setBatch] = useState(false)
  const create = useCreateSpeakingEvaluationMutation()
  const createBatch = useBatchCreateSpeakingEvaluationsMutation()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "").trim()
    const studentIds = batch ? klass.students.map((row) => row.id) : [value("student")]
    const items: SpeakingEvaluationInput[] = []
    for (const studentId of studentIds) {
      const row = criteria.map((key) => value(`${batch ? studentId : "single"}-${key}`))
      if (row.every((entry) => !entry)) continue
      if (row.some((entry) => !entry)) {
        toast.error("Nhập đủ bốn tiêu chí cho mỗi học viên đã chọn.")
        return
      }
      const [fc, lr, gra, p] = row.map(Number)
      items.push({ studentId, criteria: { fc, lr, gra, p }, topic: value("topic") || undefined,
        notes: batch ? undefined : value("notes") || undefined,
        nextFocus: batch ? undefined : value("nextFocus") || undefined })
    }
    if (!items.length) {
      toast.error("Nhập điểm cho ít nhất một học viên.")
      return
    }
    const sessionLabel = value("session") || undefined
    try {
      if (batch) await createBatch.mutateAsync({ classId: klass.id, sessionLabel, items })
      else await create.mutateAsync({ ...items[0], classId: klass.id, sessionLabel })
      toast.success(`Đã lưu điểm Speaking cho ${items.length} học viên`)
      onClose()
    } catch (error) {
      toast.error(formatApiError(error, "Không thể lưu điểm Speaking."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Ghi nhận điểm Speaking</DialogTitle><DialogDescription>{klass.name} · Nhập theo bước 0.5</DialogDescription></DialogHeader>
        <div className="flex gap-1">
          <Button type="button" size="sm" variant={!batch ? "secondary" : "ghost"} aria-pressed={!batch} onClick={() => setBatch(false)}>Một học viên</Button>
          <Button type="button" size="sm" variant={batch ? "secondary" : "ghost"} aria-pressed={batch} onClick={() => setBatch(true)}>Nhập theo lớp</Button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {!batch && <label className="block space-y-1 text-sm">Học viên
            <select name="student" required className="block h-9 w-full rounded-md border bg-background px-2">
              {klass.students.map((student) => <option key={student.id} value={student.id}>{student.fullName}</option>)}
            </select>
          </label>}
          <div className="divide-y border-y">
            {(batch ? klass.students : [{ id: "single", fullName: "" }]).map((student) => (
              <fieldset key={student.id} className="grid grid-cols-4 items-end gap-2 py-2.5">
                {batch && <legend className="px-1 text-xs font-medium">{student.fullName}</legend>}
                {criteria.map((key) => (
                  <label key={key} className="min-w-0 space-y-1 text-xs font-medium">{key.toUpperCase()}
                    <Input name={`${student.id}-${key}`} aria-label={batch ? `${student.fullName} · ${key.toUpperCase()}` : key.toUpperCase()} type="number" inputMode="decimal" min={0} max={9} step={0.5} required={!batch} className="w-full tabular-nums" />
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-sm">Buổi học<Input name="session" maxLength={120} /></label>
            <label className="space-y-1 text-sm">Chủ đề<Input name="topic" maxLength={200} /></label>
            {!batch && <>
              <label className="space-y-1 text-sm">Ghi chú<Input name="notes" maxLength={2000} /></label>
              <label className="space-y-1 text-sm">Trọng tâm lần tới<Input name="nextFocus" maxLength={500} /></label>
            </>}
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Hủy</Button><Button type="submit" disabled={create.isPending || createBatch.isPending || !klass.students.length}>Lưu điểm Speaking</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
