"use client"

import { useState, type FormEvent } from "react"
import { IconCopy, IconX } from "@tabler/icons-react"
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
import { useUpdateClassMutation } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassDetail, ClassMetadata } from "@/lib/api/types"

const WEEKDAYS = [
  { value: 1, label: "T2" },
  { value: 2, label: "T3" },
  { value: 3, label: "T4" },
  { value: 4, label: "T5" },
  { value: 5, label: "T6" },
  { value: 6, label: "T7" },
  { value: 0, label: "CN" },
] as const

const WEEKDAY_LABEL_BY_VALUE: Record<number, string> = {
  0: "CN",
  1: "T2",
  2: "T3",
  3: "T4",
  4: "T5",
  5: "T6",
  6: "T7",
}

const WEEKDAY_SORT_ORDER: Record<number, number> = {
  1: 0,
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  0: 6,
}

interface SessionDraft {
  dayOfWeek: number
  startTime: string
  endTime: string
}

function sortSessions(items: SessionDraft[]): SessionDraft[] {
  return [...items].sort(
    (a, b) =>
      (WEEKDAY_SORT_ORDER[a.dayOfWeek] ?? a.dayOfWeek) -
      (WEEKDAY_SORT_ORDER[b.dayOfWeek] ?? b.dayOfWeek)
  )
}

function initSessionsFromSchedule(schedule?: ClassMetadata["schedule"]): SessionDraft[] {
  if (!schedule) return []
  if (schedule.sessions?.length) {
    return sortSessions(
      schedule.sessions.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime ?? schedule.startTime ?? "",
        endTime: s.endTime ?? schedule.endTime ?? "",
      }))
    )
  }
  if (schedule.daysOfWeek?.length) {
    return sortSessions(
      Array.from(new Set(schedule.daysOfWeek)).map((dayOfWeek) => ({
        dayOfWeek,
        startTime: schedule.startTime ?? "",
        endTime: schedule.endTime ?? "",
      }))
    )
  }
  return []
}

export function formatClassScheduleSummary(
  schedule?: ClassMetadata["schedule"]
): string | null {
  const sessions = initSessionsFromSchedule(schedule)
  if (!sessions.length) {
    if (schedule?.startTime && schedule?.endTime) {
      return `${schedule.startTime}–${schedule.endTime}`
    }
    return null
  }

  const timeKey = (s: SessionDraft) =>
    s.startTime && s.endTime
      ? `${s.startTime}–${s.endTime}`
      : s.startTime || s.endTime || ""

  const uniqueTimes = new Set(sessions.map(timeKey))
  if (uniqueTimes.size === 1) {
    const sharedTime = timeKey(sessions[0])
    const dayText = sessions
      .map((s) => WEEKDAY_LABEL_BY_VALUE[s.dayOfWeek] ?? `T${s.dayOfWeek + 1}`)
      .join(", ")
    return sharedTime ? `${dayText} · ${sharedTime}` : dayText
  }

  return sessions
    .map((s) => {
      const dayLabel = WEEKDAY_LABEL_BY_VALUE[s.dayOfWeek] ?? `T${s.dayOfWeek + 1}`
      const t = timeKey(s)
      return t ? `${dayLabel} (${t})` : dayLabel
    })
    .join(", ")
}

export function ClassMetadataDialog({
  klass,
  onClose,
}: {
  klass: ClassDetail
  onClose: () => void
}) {
  const update = useUpdateClassMutation(klass.id)
  const [sessions, setSessions] = useState<SessionDraft[]>(() =>
    initSessionsFromSchedule(klass.schedule)
  )

  const selectedDays = new Set(sessions.map((s) => s.dayOfWeek))

  function toggleDay(dayOfWeek: number) {
    setSessions((current) => {
      if (current.some((s) => s.dayOfWeek === dayOfWeek)) {
        return current.filter((s) => s.dayOfWeek !== dayOfWeek)
      }
      const fallback = current[current.length - 1]
      return sortSessions([
        ...current,
        {
          dayOfWeek,
          startTime: fallback?.startTime ?? klass.schedule?.startTime ?? "",
          endTime: fallback?.endTime ?? klass.schedule?.endTime ?? "",
        },
      ])
    })
  }

  function updateSessionTime(
    dayOfWeek: number,
    field: "startTime" | "endTime",
    value: string
  ) {
    setSessions((current) =>
      current.map((s) =>
        s.dayOfWeek === dayOfWeek ? { ...s, [field]: value } : s
      )
    )
  }

  function applyFirstSessionToAll() {
    if (sessions.length < 2) return
    const first = sessions[0]
    setSessions((current) =>
      current.map((s) => ({
        ...s,
        startTime: first.startTime,
        endTime: first.endTime,
      }))
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "").trim()

    for (const session of sessions) {
      if (session.startTime && session.endTime && session.startTime >= session.endTime) {
        const dayLabel = WEEKDAY_LABEL_BY_VALUE[session.dayOfWeek] ?? ""
        toast.error(`Giờ kết thúc của ${dayLabel} phải sau giờ bắt đầu.`)
        return
      }
    }

    const normalizedSessions = sessions.map((s) => ({
      dayOfWeek: s.dayOfWeek,
      ...(s.startTime ? { startTime: s.startTime } : {}),
      ...(s.endTime ? { endTime: s.endTime } : {}),
    }))

    const firstWithStart = normalizedSessions.find((s) => s.startTime)?.startTime
    const firstWithEnd = normalizedSessions.find((s) => s.endTime)?.endTime

    try {
      await update.mutateAsync({
        targetBand: value("targetBand") ? Number(value("targetBand")) : null,
        level: value("level") || null,
        status: value("status") === "archived" ? "archived" : "active",
        schedule: normalizedSessions.length
          ? {
              daysOfWeek: normalizedSessions
                .map((s) => s.dayOfWeek)
                .sort((a, b) => a - b),
              startTime: firstWithStart,
              endTime: firstWithEnd,
              sessions: normalizedSessions,
              timezone: klass.schedule?.timezone ?? "Asia/Ho_Chi_Minh",
              nextSessionAt: klass.schedule?.nextSessionAt,
            }
          : null,
      })
      toast.success("Đã lưu thông tin lớp")
      onClose()
    } catch (error) {
      toast.error(formatApiError(error, "Không thể cập nhật lớp học."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cài đặt lớp</DialogTitle>
          <DialogDescription>{klass.name}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            Mục tiêu Band
            <Input
              name="targetBand"
              type="number"
              min={0}
              max={9}
              step={0.5}
              defaultValue={klass.targetBand ?? undefined}
            />
          </label>
          <label className="space-y-1 text-sm">
            Trình độ
            <Input name="level" maxLength={60} defaultValue={klass.level ?? ""} />
          </label>

          <fieldset className="space-y-2.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <legend className="text-sm font-medium">Lịch học trong tuần</legend>
              {sessions.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={applyFirstSessionToAll}
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <IconCopy size={13} aria-hidden />
                  Đồng bộ giờ theo {WEEKDAY_LABEL_BY_VALUE[sessions[0].dayOfWeek]}
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map(({ value: day, label }) => {
                const active = selectedDays.has(day)
                return (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant={active ? "secondary" : "outline"}
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className="min-w-10"
                  >
                    {label}
                  </Button>
                )
              })}
            </div>

            {sessions.length > 0 && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-2.5">
                {sessions.map((session) => {
                  const dayLabel = WEEKDAY_LABEL_BY_VALUE[session.dayOfWeek] ?? ""
                  return (
                    <div
                      key={session.dayOfWeek}
                      className="grid grid-cols-[44px_1fr_auto_1fr_auto] items-center gap-2"
                    >
                      <span className="inline-flex h-8 items-center justify-center rounded-md border border-border bg-surface text-xs font-semibold text-foreground">
                        {dayLabel}
                      </span>
                      <Input
                        type="time"
                        aria-label={`Giờ bắt đầu ${dayLabel}`}
                        value={session.startTime}
                        onChange={(e) =>
                          updateSessionTime(session.dayOfWeek, "startTime", e.target.value)
                        }
                        className="h-8 bg-surface text-xs tabular-nums"
                      />
                      <span className="text-xs text-muted-foreground" aria-hidden>
                        –
                      </span>
                      <Input
                        type="time"
                        aria-label={`Giờ kết thúc ${dayLabel}`}
                        value={session.endTime}
                        onChange={(e) =>
                          updateSessionTime(session.dayOfWeek, "endTime", e.target.value)
                        }
                        className="h-8 bg-surface text-xs tabular-nums"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Xóa buổi ${dayLabel}`}
                        onClick={() => toggleDay(session.dayOfWeek)}
                        className="size-8 text-muted-foreground hover:text-destructive"
                      >
                        <IconX size={14} aria-hidden />
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </fieldset>

          <label className="space-y-1 text-sm sm:col-span-2">
            Trạng thái
            <select
              name="status"
              defaultValue={klass.status ?? "active"}
              className="block h-9 w-full rounded-md border bg-background px-2"
            >
              <option value="active">Đang hoạt động</option>
              <option value="archived">Đã lưu trữ</option>
            </select>
          </label>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={update.isPending}>
              Lưu cài đặt
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
