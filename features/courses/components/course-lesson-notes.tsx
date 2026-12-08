"use client"

import * as React from "react"
import { IconClock, IconDeviceFloppy, IconNotes } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { RichDocView } from "@/features/rich-text/render"
import { formatApiError } from "@/lib/api/error-messages"
import type { RichDoc } from "@/lib/api/types/common"
import { formatVideoTimestamp } from "@/lib/video-embed"

export interface CourseLessonNotesProps {
  summaryDoc: RichDoc | null
  summaryText: string | null
  initialNote: string
  getCurrentVideoSec: () => number
  onSaveNote: (personalNote: string) => Promise<unknown>
  isSaving?: boolean
  canSaveNote?: boolean
}

export function CourseLessonNotes({
  summaryDoc,
  summaryText,
  initialNote,
  getCurrentVideoSec,
  onSaveNote,
  isSaving = false,
  canSaveNote = true,
}: CourseLessonNotesProps) {
  const [note, setNote] = React.useState(initialNote)
  const [syncedInitial, setSyncedInitial] = React.useState(initialNote)

  if (initialNote !== syncedInitial) {
    setSyncedInitial(initialNote)
    setNote(initialNote)
  }

  const hasRichSummary = Boolean(
    summaryDoc && Array.isArray(summaryDoc.content) && summaryDoc.content.length > 0
  )
  const hasSummary = hasRichSummary || Boolean(summaryText?.trim())

  const handleInsertTimestamp = () => {
    const sec = getCurrentVideoSec()
    const stamp = `[${formatVideoTimestamp(sec)}] `
    setNote((prev) => {
      if (!prev.trim()) return stamp
      return prev.endsWith("\n") || prev.endsWith(" ")
        ? `${prev}${stamp}`
        : `${prev}\n${stamp}`
    })
  }

  const handleSave = async () => {
    try {
      await onSaveNote(note)
      toast.success("Đã lưu ghi chú cá nhân")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu ghi chú cá nhân."))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 font-heading text-sm font-semibold sm:text-base">
            <IconNotes size={17} className="text-primary" aria-hidden />
            <span>Tóm tắt bài giảng từ Giáo viên</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {hasRichSummary ? (
            <div className="text-sm leading-relaxed text-foreground">
              <RichDocView doc={summaryDoc} />
            </div>
          ) : hasSummary ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
              {summaryText}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Giáo viên chưa thêm nội dung tóm tắt cho bài học này.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <CardTitle className="font-heading text-sm font-semibold sm:text-base">
            Ghi chú cá nhân của bạn
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canSaveNote}
            onClick={handleInsertTimestamp}
            className="h-7 gap-1 px-2.5 text-xs"
          >
            <IconClock size={14} aria-hidden />
            <span>Chèn mốc video</span>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={5000}
            rows={5}
            disabled={!canSaveNote}
            placeholder={
              canSaveNote
                ? "Ghi lại ý chính, cấu trúc câu hay hoặc điểm cần lưu ý trong bài..."
                : "Đăng nhập để lưu ghi chú cá nhân cho bài học này."
            }
            aria-label="Ghi chú cá nhân"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {note.length} / 5000 ký tự
            </span>
            {canSaveNote && (
              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={() => void handleSave()}
              >
                <IconDeviceFloppy data-icon="inline-start" aria-hidden />
                <span>{isSaving ? "Đang lưu..." : "Lưu ghi chú"}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
