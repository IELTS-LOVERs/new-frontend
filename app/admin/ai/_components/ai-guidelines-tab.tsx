"use client"

import * as React from "react"
import { IconAlertTriangle, IconDeviceFloppy } from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import type { AiSettings, UpdateAiSettingsPayload } from "@/lib/api/types/ai"
import { formatVnDateTime } from "./ai-labels"

const MAX_GUIDELINE_LENGTH = 20_000
const numberFormatter = new Intl.NumberFormat("vi-VN")

export function AiGuidelinesTab({
  settings,
  isSaving,
  onSave,
}: {
  settings: AiSettings
  isSaving: boolean
  onSave: (payload: UpdateAiSettingsPayload) => void
}) {
  const initialWriting = settings.guidelines?.writing_feedback?.text ?? ""
  const initialSpeaking = settings.guidelines?.speaking_feedback?.text ?? ""

  const [writingText, setWritingText] = React.useState(initialWriting)
  const [speakingText, setSpeakingText] = React.useState(initialSpeaking)
  const [prevUpdatedAt, setPrevUpdatedAt] = React.useState(settings.updatedAt)

  if (prevUpdatedAt !== settings.updatedAt) {
    setPrevUpdatedAt(settings.updatedAt)
    setWritingText(settings.guidelines?.writing_feedback?.text ?? "")
    setSpeakingText(settings.guidelines?.speaking_feedback?.text ?? "")
  }

  const writingMeta = settings.guidelines?.writing_feedback
  const speakingMeta = settings.guidelines?.speaking_feedback

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      guidelines: {
        writing_feedback: { text: writingText },
        speaking_feedback: { text: speakingText },
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Alert>
        <IconAlertTriangle aria-hidden />
        <AlertTitle>Lưu ý về hiệu lực thay đổi</AlertTitle>
        <AlertDescription>
          Thay đổi chỉ áp dụng cho lượt chấm mới. Kết quả AI của các bài đã chấm trước đó vẫn được giữ nguyên để đảm bảo tính nhất quán.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Tiêu chí chấm Writing riêng</CardTitle>
              <Badge variant="neutral" className="tabular-nums">
                Phiên bản {writingMeta?.version ?? 1}
              </Badge>
            </div>
            <CardDescription>
              Chèn trực tiếp vào prompt hệ thống khi chấm IELTS Writing Task 1 & Task 2.
              {writingMeta?.updatedAt
                ? ` · Cập nhật: ${formatVnDateTime(writingMeta.updatedAt)}`
                : ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="guideline-writing" className="sr-only">
                  Tiêu chí chấm Writing riêng
                </FieldLabel>
                <Textarea
                  id="guideline-writing"
                  rows={10}
                  maxLength={MAX_GUIDELINE_LENGTH}
                  placeholder="Ví dụ: Luôn giải thích chi tiết lỗi chia thì, lỗi lặp từ vựng và gợi ý câu viết lại ở band 7.5+..."
                  value={writingText}
                  onChange={(e) => setWritingText(e.target.value)}
                  className="min-h-56 resize-y leading-relaxed"
                />
                <FieldDescription className="text-right tabular-nums">
                  {numberFormatter.format(writingText.length)} /{" "}
                  {numberFormatter.format(MAX_GUIDELINE_LENGTH)} ký tự
                </FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Tiêu chí chấm Speaking riêng</CardTitle>
              <Badge variant="neutral" className="tabular-nums">
                Phiên bản {speakingMeta?.version ?? 1}
              </Badge>
            </div>
            <CardDescription>
              Chèn vào prompt khi phân tích ngữ điệu, phát âm và chấm sâu Speaking.
              {speakingMeta?.updatedAt
                ? ` · Cập nhật: ${formatVnDateTime(speakingMeta.updatedAt)}`
                : ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="guideline-speaking" className="sr-only">
                  Tiêu chí chấm Speaking riêng
                </FieldLabel>
                <Textarea
                  id="guideline-speaking"
                  rows={10}
                  maxLength={MAX_GUIDELINE_LENGTH}
                  placeholder="Ví dụ: Chỉ rõ các âm cuối bị nuốt, trọng âm từ đa âm tiết và cách mở rộng ý Part 3..."
                  value={speakingText}
                  onChange={(e) => setSpeakingText(e.target.value)}
                  className="min-h-56 resize-y leading-relaxed"
                />
                <FieldDescription className="text-right tabular-nums">
                  {numberFormatter.format(speakingText.length)} /{" "}
                  {numberFormatter.format(MAX_GUIDELINE_LENGTH)} ký tự
                </FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              variant="default"
              isLoading={isSaving}
              className="font-semibold"
            >
              <IconDeviceFloppy data-icon="inline-start" aria-hidden />
              Lưu tiêu chí
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  )
}
