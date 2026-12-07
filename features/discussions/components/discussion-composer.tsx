"use client"

import * as React from "react"
import { IconSend, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import type { RichDoc } from "@/lib/api/types"

const MAX_BODY_LENGTH = 2000

export interface DiscussionComposerSubmitData {
  body: string
  bodyDoc?: RichDoc | null
  questionNumber?: number | null
  isSpoiler?: boolean
}

export interface DiscussionComposerProps {
  mode?: "root" | "reply" | "edit"
  allowRichText?: boolean
  questionCount?: number
  initialBody?: string
  initialBodyDoc?: RichDoc | null
  initialQuestionNumber?: number | null
  initialIsSpoiler?: boolean
  replyToName?: string | null
  isPending?: boolean
  onSubmit: (data: DiscussionComposerSubmitData) => Promise<void> | void
  onCancel?: () => void
}

export function DiscussionComposer({
  mode = "root",
  allowRichText = false,
  questionCount = 0,
  initialBody = "",
  initialBodyDoc = null,
  initialQuestionNumber = null,
  initialIsSpoiler = false,
  replyToName,
  isPending = false,
  onSubmit,
  onCancel,
}: DiscussionComposerProps) {
  const [tab, setTab] = React.useState<"plain" | "rich">(
    allowRichText && initialBodyDoc ? "rich" : "plain"
  )
  const [body, setBody] = React.useState(initialBody)
  const [bodyDoc, setBodyDoc] = React.useState<RichDoc | null>(initialBodyDoc)
  const [questionNumber, setQuestionNumber] = React.useState<string>(
    initialQuestionNumber ? String(initialQuestionNumber) : "none"
  )
  const [isSpoiler, setIsSpoiler] = React.useState(initialIsSpoiler)
  const [editorKey, setEditorKey] = React.useState(0)

  const textareaId = React.useId()
  const spoilerId = React.useId()
  const questionSelectId = React.useId()

  const trimmedBody = body.trim()
  const charCount = body.length
  const isOverLimit = charCount > MAX_BODY_LENGTH
  const canSubmit = trimmedBody.length > 0 && !isOverLimit && !isPending

  const placeholder =
    mode === "reply"
      ? replyToName
        ? `Phản hồi @${replyToName}...`
        : "Viết phản hồi của bạn..."
      : mode === "edit"
        ? "Chỉnh sửa nội dung bình luận..."
        : "Đặt câu hỏi hoặc chia sẻ cách làm bài của bạn..."

  const submitLabel =
    mode === "reply"
      ? "Gửi phản hồi"
      : mode === "edit"
        ? "Lưu chỉnh sửa"
        : "Gửi thảo luận"

  const resetForm = () => {
    setBody("")
    setBodyDoc(null)
    setQuestionNumber("none")
    setIsSpoiler(false)
    setEditorKey((k) => k + 1)
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!canSubmit) return

    const parsedQuestionNumber =
      mode === "root" && questionNumber !== "none"
        ? Number(questionNumber)
        : null

    try {
      await onSubmit({
        body: trimmedBody,
        ...(allowRichText && tab === "rich" && bodyDoc ? { bodyDoc } : { bodyDoc: null }),
        ...(mode === "root" ? { questionNumber: parsedQuestionNumber, isSpoiler } : {}),
      })

      if (mode === "root") {
        resetForm()
      }
    } catch {
      // Error toast and state handling are managed by the mutation hook.
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      if (e.nativeEvent.isComposing || e.keyCode === 229) return
      void handleSubmit()
    }
  }

  const questionOptions = React.useMemo(() => {
    const count = Math.min(200, Math.max(0, questionCount))
    return Array.from({ length: count }, (_, idx) => idx + 1)
  }, [questionCount])

  const renderPlainTextarea = () => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={textareaId} className="sr-only">
        {placeholder}
      </Label>
      <Textarea
        id={textareaId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={MAX_BODY_LENGTH}
        rows={mode === "reply" ? 2 : 3}
        disabled={isPending}
        className="min-h-20 resize-y bg-surface text-sm"
      />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Hỗ trợ Ctrl + Enter để gửi nhanh</span>
        <span className="font-mono tabular-nums">
          {charCount}/{MAX_BODY_LENGTH}
        </span>
      </div>
    </div>
  )

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle/60 p-3.5"
    >
      {allowRichText ? (
        <Tabs
          value={tab}
          onValueChange={(next) => {
            if (next === "plain" || next === "rich") setTab(next)
          }}
          className="flex flex-col gap-2.5"
        >
          <TabsList className="w-fit">
            <TabsTrigger value="plain" className="text-xs">
              Văn bản
            </TabsTrigger>
            <TabsTrigger value="rich" className="text-xs">
              Định dạng nâng cao
            </TabsTrigger>
          </TabsList>

          <TabsContent value="plain" className="mt-0">
            {renderPlainTextarea()}
          </TabsContent>

          <TabsContent value="rich" className="mt-0">
            <div className="flex flex-col gap-1.5">
              <RichTextEditor
                key={editorKey}
                value={bodyDoc}
                legacyText={body}
                compact
                minHeight={110}
                placeholder="Soạn lời giải chi tiết cho học viên..."
                ariaLabel="Soạn lời giải định dạng nâng cao"
                onChange={(doc, plainText) => {
                  setBodyDoc(doc)
                  setBody(plainText.slice(0, MAX_BODY_LENGTH))
                }}
              />
              <div className="flex justify-end text-[11px] text-muted-foreground">
                <span className="font-mono tabular-nums">
                  {charCount}/{MAX_BODY_LENGTH}
                </span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      ) : (
        renderPlainTextarea()
      )}

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3">
          {mode === "root" && questionOptions.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Label htmlFor={questionSelectId} className="text-xs text-muted-foreground">
                Gắn câu:
              </Label>
              <Select
                value={questionNumber}
                onValueChange={setQuestionNumber}
                disabled={isPending}
              >
                <SelectTrigger id={questionSelectId} size="sm" className="w-32 text-xs">
                  <SelectValue placeholder="Gắn câu số…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không gắn câu</SelectItem>
                  {questionOptions.map((num) => (
                    <SelectItem key={num} value={String(num)}>
                      Câu {num}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {mode === "root" && (
            <div className="flex items-center gap-1.5">
              <Checkbox
                id={spoilerId}
                checked={isSpoiler}
                onCheckedChange={(checked) => setIsSpoiler(checked === true)}
                disabled={isPending}
              />
              <Label htmlFor={spoilerId} className="cursor-pointer text-xs text-muted-foreground">
                Chứa đáp án (Spoiler)
              </Label>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={isPending}
            >
              <IconX data-icon="inline-start" aria-hidden />
              <span>Hủy</span>
            </Button>
          )}
          <Button type="submit" size="sm" disabled={!canSubmit} isLoading={isPending}>
            <IconSend data-icon="inline-start" aria-hidden />
            <span>{submitLabel}</span>
          </Button>
        </div>
      </div>
    </form>
  )
}
