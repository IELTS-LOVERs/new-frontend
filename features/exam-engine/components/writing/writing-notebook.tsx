"use client"

import * as React from "react"
import { get, set } from "idb-keyval"
import { IconNotes } from "@tabler/icons-react"
import { Textarea } from "@/components/ui/textarea"

const notesStorageKey = (attemptId: string) => `writing-notes:${attemptId}`

export interface WritingNotebookProps {
  attemptId: string | null
}

export function WritingNotebook({ attemptId }: WritingNotebookProps) {
  const [notes, setNotes] = React.useState("")
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    if (!attemptId) return
    let cancelled = false
    void get<string>(notesStorageKey(attemptId))
      .then((val) => {
        if (!cancelled && typeof val === "string") {
          setNotes(val)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [attemptId])

  const handleChange = (next: string) => {
    setNotes(next)
    if (!attemptId) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void set(notesStorageKey(attemptId), next).catch(() => {})
    }, 250)
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <IconNotes className="size-4 text-primary" aria-hidden />
        <span>Sổ tay nháp cá nhân</span>
      </div>
      <p className="text-[11px] leading-snug text-muted-foreground">
        Ghi chú nhanh từ vựng, cấu trúc câu hoặc ý tưởng. Chỉ lưu cục bộ trên trình duyệt của bạn, không gửi khi nộp bài.
      </p>
      <Textarea
        aria-label="Sổ tay ghi chú Writing"
        value={notes}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Ghi chú tự do tại đây..."
        className="min-h-[220px] flex-1 resize-y bg-surface text-xs leading-relaxed"
      />
    </div>
  )
}
