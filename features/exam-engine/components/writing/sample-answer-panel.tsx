"use client"

import { IconAlertTriangle, IconBook } from "@tabler/icons-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import type { RichDoc } from "@/lib/api/types"

export interface SampleAnswerPanelProps {
  sampleAnswer?: string | null
  sampleAnswerDoc?: RichDoc | null
  sampleAnswerImageUrl?: string | null
  richMedia?: Record<string, string>
}

export function SampleAnswerPanel({
  sampleAnswer,
  sampleAnswerDoc,
  sampleAnswerImageUrl,
  richMedia,
}: SampleAnswerPanelProps) {
  const hasDoc = Boolean(sampleAnswerDoc && sampleAnswerDoc.content?.length)
  const hasText = Boolean(sampleAnswer?.trim())

  return (
    <div className="space-y-3 rounded-lg border border-border bg-bg-subtle p-3.5">
      <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)] py-2">
        <IconAlertTriangle className="size-4 text-[var(--warning)]" aria-hidden />
        <AlertDescription className="text-xs text-foreground">
          Đọc bài mẫu trước khi viết sẽ giảm hiệu quả luyện tập
        </AlertDescription>
      </Alert>

      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <IconBook className="size-3.5 text-primary" aria-hidden />
        <span>Bài mẫu tham khảo</span>
      </div>

      {sampleAnswerImageUrl && (
        <div className="rounded-md border border-border bg-surface p-2">
          <ExamImage
            src={sampleAnswerImageUrl}
            alt="Ảnh minh hoạ bài mẫu"
            className="mx-auto max-h-56 w-auto rounded object-contain"
          />
        </div>
      )}

      {hasDoc ? (
        <div className="rounded-md border border-border bg-surface p-3 text-sm leading-relaxed text-foreground">
          <RichDocView doc={sampleAnswerDoc} richMedia={richMedia} />
        </div>
      ) : hasText ? (
        <div className="rounded-md border border-border bg-surface p-3 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
          <RichText text={sampleAnswer!} />
        </div>
      ) : null}
    </div>
  )
}
