"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  IconAlertCircle,
  IconBook,
  IconEdit,
  IconExternalLink,
  IconFile,
  IconMusic,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconUpload,
  IconVideo,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"
import { useConfirmMediaMutation, usePresignMediaMutation } from "@/hooks/use-media"
import { useUpdateExamResourcesMutation } from "@/hooks/use-practice"
import { formatApiError } from "@/lib/api/error-messages"
import type { PresignMediaMimeType } from "@/lib/api/media"
import type {
  IExamPostSubmissionResources,
  IExamVocabularyItem,
  MediaItem,
  RichDoc,
} from "@/lib/api/types"
import { VocabularyCardDialog, VOCABULARY_POS_LABELS } from "./vocabulary-card-dialog"

const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024 // 20MB
const PDF_MIME: PresignMediaMimeType = "application/pdf"
const DOCX_MIME: PresignMediaMimeType =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

function detectDocumentMime(file: File): PresignMediaMimeType | null {
  const mime = (file.type || "").toLowerCase()
  const name = (file.name || "").toLowerCase()
  if (mime === PDF_MIME || name.endsWith(".pdf")) return PDF_MIME
  if (mime === DOCX_MIME || name.endsWith(".docx")) return DOCX_MIME
  return null
}

function cloneVocabItems(items?: IExamVocabularyItem[]): IExamVocabularyItem[] {
  if (!items) return []
  return items.map((item) => ({
    ...item,
    examples: item.examples ? [...item.examples] : undefined,
    synonyms: item.synonyms ? [...item.synonyms] : undefined,
    antonyms: item.antonyms ? [...item.antonyms] : undefined,
  }))
}

function resolveInitialExternalDocUrl(resources?: IExamPostSubmissionResources): string {
  if (!resources?.solutionDocumentUrl) return ""
  if (
    resources.solutionDocumentMediaId &&
    resources.solutionDocumentMeta?.url &&
    resources.solutionDocumentUrl === resources.solutionDocumentMeta.url
  ) {
    return ""
  }
  return resources.solutionDocumentUrl
}

function richDocHasVisualNodes(doc: RichDoc | null | undefined): boolean {
  if (!doc?.content) return false
  return JSON.stringify(doc.content).includes('"type":"image"') ||
    JSON.stringify(doc.content).includes('"type":"table"')
}

interface ExamResourcesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  examId: string
  resources?: IExamPostSubmissionResources
  richMedia?: Record<string, string>
  onSuccess?: (resources: IExamPostSubmissionResources) => void
}

export function ExamResourcesDialog({
  open,
  onOpenChange,
  examId,
  resources,
  richMedia,
  onSuccess,
}: ExamResourcesDialogProps) {
  const [videoUrl, setVideoUrl] = React.useState(resources?.solutionVideoUrl ?? "")
  const [docUrl, setDocUrl] = React.useState(() =>
    resolveInitialExternalDocUrl(resources)
  )
  const [documentMediaId, setDocumentMediaId] = React.useState<string | null>(
    resources?.solutionDocumentMediaId ?? null
  )
  const [documentMeta, setDocumentMeta] = React.useState<MediaItem | null>(
    resources?.solutionDocumentMeta ?? null
  )
  const [notes, setNotes] = React.useState(resources?.solutionNotes ?? "")
  const [notesDoc, setNotesDoc] = React.useState<RichDoc | null>(
    resources?.solutionNotesDoc ?? null
  )
  const [notesTouchedInFallback, setNotesTouchedInFallback] = React.useState(false)
  const [vocabList, setVocabList] = React.useState<IExamVocabularyItem[]>(() =>
    cloneVocabItems(resources?.vocabularyItems)
  )
  const [editingVocabIndex, setEditingVocabIndex] = React.useState<number | null>(null)
  const [isUploadingDoc, setIsUploadingDoc] = React.useState(false)
  const [docUploadError, setDocUploadError] = React.useState<string | null>(null)
  const docFileInputRef = React.useRef<HTMLInputElement | null>(null)

  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setVideoUrl(resources?.solutionVideoUrl ?? "")
      setDocUrl(resolveInitialExternalDocUrl(resources))
      setDocumentMediaId(resources?.solutionDocumentMediaId ?? null)
      setDocumentMeta(resources?.solutionDocumentMeta ?? null)
      setNotes(resources?.solutionNotes ?? "")
      setNotesDoc(resources?.solutionNotesDoc ?? null)
      setNotesTouchedInFallback(false)
      setVocabList(cloneVocabItems(resources?.vocabularyItems))
      setEditingVocabIndex(null)
      setDocUploadError(null)
    }
  }

  const mutation = useUpdateExamResourcesMutation()
  const presignMutation = usePresignMediaMutation()
  const confirmMutation = useConfirmMediaMutation()

  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"
  const isBusy = mutation.isPending || isUploadingDoc

  const handleUploadDocument = async (file: File) => {
    setDocUploadError(null)
    const mimeType = detectDocumentMime(file)
    if (!mimeType) {
      const msg = "Chỉ hỗ trợ tệp tài liệu định dạng PDF (.pdf) hoặc Word (.docx)."
      setDocUploadError(msg)
      toast.error(msg)
      return
    }
    if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
      const msg = "Dung lượng tài liệu vượt quá giới hạn tối đa 20MB."
      setDocUploadError(msg)
      toast.error(msg)
      return
    }

    setIsUploadingDoc(true)
    try {
      const presign = await presignMutation.mutateAsync({
        filename: file.name,
        mimeType,
        type: "document",
        size: file.size,
      })

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": mimeType },
        body: file,
      })

      if (!putRes.ok) {
        throw new Error(`Tải tài liệu lên thất bại (HTTP ${putRes.status}).`)
      }

      const confirmed = await confirmMutation.mutateAsync(presign.mediaId)
      const resolvedUrl =
        confirmed.previewUrl ?? presign.previewUrl ?? presign.publicUrl

      setDocumentMediaId(presign.mediaId)
      setDocumentMeta({
        id: presign.mediaId,
        url: resolvedUrl,
        type: "document",
        originalName: file.name,
        mimeType,
        size: file.size,
      })
      toast.success(`Đã tải lên tài liệu: ${file.name}`)
    } catch (err) {
      const msg = formatApiError(err, "Không thể tải tài liệu lên máy chủ.")
      setDocUploadError(msg)
      toast.error(msg)
    } finally {
      setIsUploadingDoc(false)
      if (docFileInputRef.current) docFileInputRef.current.value = ""
    }
  }

  const handleClearDocument = () => {
    setDocumentMediaId(null)
    setDocumentMeta(null)
    setDocUploadError(null)
  }

  const handleAddVocab = () => {
    setVocabList((prev) => [
      ...prev,
      { word: "", phonetic: "", meaning: "", contextSentence: "" },
    ])
  }

  const handleUpdateVocab = (
    index: number,
    field: keyof IExamVocabularyItem,
    value: string
  ) => {
    setVocabList((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    )
  }

  const handleRemoveVocab = (index: number) => {
    setVocabList((prev) => prev.filter((_, idx) => idx !== index))
    if (editingVocabIndex === index) {
      setEditingVocabIndex(null)
    } else if (editingVocabIndex !== null && editingVocabIndex > index) {
      setEditingVocabIndex(editingVocabIndex - 1)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (videoUrl && !/^https?:\/\//i.test(videoUrl.trim())) {
      toast.error("Link video phải bắt đầu bằng http:// hoặc https://")
      return
    }
    if (docUrl && !/^https?:\/\//i.test(docUrl.trim())) {
      toast.error("Link tài liệu phải bắt đầu bằng http:// hoặc https://")
      return
    }

    const halfFilledIdx = vocabList.findIndex((item) => {
      const hasWord = Boolean(item.word.trim())
      const hasMeaning = Boolean(item.meaning.trim())
      return hasWord !== hasMeaning
    })
    if (halfFilledIdx !== -1) {
      toast.error(
        `Từ vựng #${halfFilledIdx + 1} cần có đủ cả Từ vựng và Nghĩa tiếng Việt.`
      )
      return
    }

    const validVocabEntries = vocabList
      .map((item) => {
        const examples = item.examples?.map((s) => s.trim()).filter(Boolean)
        const synonyms = item.synonyms?.map((s) => s.trim()).filter(Boolean)
        const antonyms = item.antonyms?.map((s) => s.trim()).filter(Boolean)
        const payloadItem: IExamVocabularyItem = {
          ...(item._id ? { _id: item._id } : {}),
          word: item.word.trim(),
          phonetic: item.phonetic?.trim() || undefined,
          ...(item.partOfSpeech ? { partOfSpeech: item.partOfSpeech } : {}),
          meaning: item.meaning.trim(),
          ...(item.meaningEn?.trim() ? { meaningEn: item.meaningEn.trim() } : {}),
          contextSentence: item.contextSentence?.trim() || undefined,
          ...(examples && examples.length > 0 ? { examples } : {}),
          ...(synonyms && synonyms.length > 0 ? { synonyms } : {}),
          ...(antonyms && antonyms.length > 0 ? { antonyms } : {}),
          ...(item.audioMediaId ? { audioMediaId: item.audioMediaId } : {}),
          ...(item.imageMediaId ? { imageMediaId: item.imageMediaId } : {}),
        }
        return {
          payloadItem,
          audioUrl: item.audioUrl,
          imageUrl: item.imageUrl,
        }
      })
      .filter((entry) => entry.payloadItem.word && entry.payloadItem.meaning)

    const validVocab: IExamVocabularyItem[] = validVocabEntries.map(
      (entry) => entry.payloadItem
    )

    const trimmedNotes = notes.trim()
    const hasRichNotes =
      Boolean(notesDoc) && (!isRichDocEmpty(notesDoc) || richDocHasVisualNodes(notesDoc))
    const nextNotesDoc = richEditorEnabled
      ? hasRichNotes
        ? notesDoc
        : null
      : notesTouchedInFallback
        ? null
        : (notesDoc ?? null)

    const payload: Partial<IExamPostSubmissionResources> = {
      solutionVideoUrl: videoUrl.trim() || null,
      solutionDocumentUrl: docUrl.trim() || null,
      solutionDocumentMediaId: documentMediaId ?? null,
      solutionNotes: trimmedNotes || null,
      solutionNotesDoc: nextNotesDoc,
      vocabularyItems: validVocab,
    }

    try {
      await mutation.mutateAsync({
        examId,
        payload,
      })
      toast.success("Cập nhật học liệu sau nộp thành công!")
      onSuccess?.({
        solutionVideoUrl: videoUrl.trim() || undefined,
        solutionDocumentUrl: docUrl.trim() || documentMeta?.url || undefined,
        solutionDocumentMediaId: documentMediaId ?? undefined,
        solutionDocumentMeta: documentMeta ?? undefined,
        solutionNotes: trimmedNotes || undefined,
        solutionNotesDoc: nextNotesDoc ?? undefined,
        vocabularyItems: validVocabEntries.map((entry) => ({
          ...entry.payloadItem,
          ...(entry.audioUrl ? { audioUrl: entry.audioUrl } : {}),
          ...(entry.imageUrl ? { imageUrl: entry.imageUrl } : {}),
        })),
      })
      onOpenChange(false)
    } catch (err) {
      toast.error(
        formatApiError(err, "Không thể cập nhật học liệu sau nộp.")
      )
    }
  }

  const editingCard =
    editingVocabIndex !== null ? vocabList[editingVocabIndex] ?? null : null

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) onOpenChange(false)
        else if (nextOpen) onOpenChange(true)
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-3xl"
        showCloseButton={!isBusy}
        onEscapeKeyDown={(e) => {
          if (isBusy) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isBusy) e.preventDefault()
        }}
      >
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold">
              Học liệu sau nộp bài
            </DialogTitle>
            <DialogDescription className="text-xs">
              Học sinh sẽ được mở khóa video chữa bài, tài liệu giải thích, ghi chú và danh sách từ vựng trọng tâm ngay sau khi nộp bài.
            </DialogDescription>
          </DialogHeader>

          {/* Links, Document Upload & Video */}
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${examId}-video-url`} className="flex items-center gap-1.5 text-xs font-medium">
                <IconVideo size={14} className="text-primary" aria-hidden />
                <span>Link Video giải chi tiết (YouTube / Vimeo)</span>
              </Label>
              <Input
                id={`${examId}-video-url`}
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="h-9 text-xs"
              />
            </div>

            {/* Uploaded PDF/DOCX Document */}
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <IconFile size={14} className="text-primary" aria-hidden />
                  <span className="text-xs font-medium text-foreground">
                    Tài liệu đính kèm (PDF / DOCX, tối đa 20MB)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={docFileInputRef}
                    type="file"
                    aria-label="Tải tài liệu PDF hoặc DOCX"
                    accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,.docx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void handleUploadDocument(file)
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    isLoading={isUploadingDoc}
                    onClick={() => docFileInputRef.current?.click()}
                    className="h-8 text-xs"
                  >
                    <IconUpload data-icon="inline-start" aria-hidden />
                    <span>{isUploadingDoc ? "Đang tải lên..." : "Tải lên PDF / DOCX"}</span>
                  </Button>
                </div>
              </div>

              {docUploadError && (
                <Alert variant="destructive">
                  <IconAlertCircle aria-hidden />
                  <AlertDescription className="text-xs">{docUploadError}</AlertDescription>
                </Alert>
              )}

              {documentMediaId ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <Badge variant="info" className="shrink-0">
                      Tài liệu
                    </Badge>
                    <span className="truncate font-medium text-foreground">
                      {documentMeta?.originalName ?? `Tệp đính kèm (${documentMediaId.slice(-6)})`}
                    </span>
                    {documentMeta?.url && (
                      <a
                        href={documentMeta.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline"
                      >
                        <span>Xem</span>
                        <IconExternalLink size={12} aria-hidden />
                      </a>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isBusy}
                    aria-label="Xóa tài liệu đính kèm"
                    onClick={handleClearDocument}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash />
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Chưa có tệp PDF hoặc DOCX đính kèm. Bạn cũng có thể dán liên kết tài liệu ngoài ở bên dưới.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${examId}-doc-url`} className="flex items-center gap-1.5 text-xs font-medium">
                <IconExternalLink size={14} className="text-primary" aria-hidden />
                <span>Link Tài liệu ngoài (Google Drive / PDF URL — tùy chọn)</span>
              </Label>
              <Input
                id={`${examId}-doc-url`}
                type="url"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor={richEditorEnabled ? undefined : `${examId}-notes-fallback`}
                className="text-xs font-medium"
              >
                Ghi chú &amp; Lời giải thích tổng quát
              </Label>
              {richEditorEnabled ? (
                <RichTextEditor
                  key={`${examId}-solution-notes`}
                  value={notesDoc}
                  legacyText={notes}
                  richMedia={richMedia}
                  disabled={isBusy}
                  compact
                  minHeight={120}
                  placeholder="Nhập lưu ý các bẫy thường gặp hoặc phân tích bài đọc..."
                  ariaLabel="Ghi chú & Lời giải thích tổng quát"
                  onChange={(doc, plainText) => {
                    setNotesDoc(doc)
                    setNotes(plainText)
                  }}
                />
              ) : (
                <Textarea
                  id={`${examId}-notes-fallback`}
                  aria-label="Ghi chú & Lời giải thích tổng quát"
                  rows={4}
                  value={notes}
                  disabled={isBusy}
                  onChange={(e) => {
                    setNotes(e.target.value)
                    setNotesTouchedInFallback(true)
                  }}
                  placeholder="Nhập lưu ý các bẫy thường gặp hoặc phân tích bài đọc..."
                  className="resize-y text-xs"
                />
              )}
            </div>
          </div>

          <Separator />

          {/* Vocabulary items editor */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IconBook size={16} className="text-primary" aria-hidden />
                <h3 className="text-xs font-semibold text-foreground">
                  Danh sách từ vựng trọng tâm (
                  <span className="font-mono tabular-nums">{vocabList.length}</span>)
                </h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={handleAddVocab}
                className="h-8 text-xs"
              >
                <IconPlus data-icon="inline-start" aria-hidden />
                <span>Thêm từ</span>
              </Button>
            </div>

            {vocabList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-bg-subtle px-4 py-5 text-center text-xs text-muted-foreground">
                Chưa có từ vựng nào. Bấm &quot;Thêm từ&quot; để tạo danh sách từ mới cho bài này.
              </div>
            ) : (
              <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto pr-1">
                {vocabList.map((item, idx) => (
                  <div
                    key={item._id ?? `new-${idx}`}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="font-mono tabular-nums">
                          #{idx + 1}
                        </Badge>
                        {item.partOfSpeech && (
                          <Badge variant="categoryBlue">
                            {VOCABULARY_POS_LABELS[item.partOfSpeech] ?? item.partOfSpeech}
                          </Badge>
                        )}
                        {item.audioMediaId && (
                          <Badge variant="info">
                            <IconMusic size={12} aria-hidden />
                            <span>Audio</span>
                          </Badge>
                        )}
                        {item.imageMediaId && (
                          <Badge variant="categoryTeal">
                            <IconPhoto size={12} aria-hidden />
                            <span>Ảnh</span>
                          </Badge>
                        )}
                        {(item.examples?.length ?? 0) > 0 && (
                          <Badge variant="neutral">
                            {item.examples!.length} ví dụ
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Chi tiết thẻ từ vựng ${idx + 1}`}
                          onClick={() => setEditingVocabIndex(idx)}
                          className="h-7 text-xs"
                        >
                          <IconEdit data-icon="inline-start" aria-hidden />
                          <span>Chi tiết thẻ</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isBusy}
                          onClick={() => handleRemoveVocab(idx)}
                          aria-label={`Xóa từ vựng ${idx + 1}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Input
                        value={item.word}
                        onChange={(e) => handleUpdateVocab(idx, "word", e.target.value)}
                        placeholder="Từ vựng (ví dụ: mitigate)"
                        aria-label={`Từ vựng ${idx + 1}`}
                        className="h-8 text-xs font-medium"
                        required
                      />
                      <Input
                        value={item.phonetic ?? ""}
                        onChange={(e) => handleUpdateVocab(idx, "phonetic", e.target.value)}
                        placeholder="Phiên âm (ví dụ: /ˈmɪtɪɡeɪt/)"
                        aria-label={`Phiên âm ${idx + 1}`}
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Input
                        value={item.meaning}
                        onChange={(e) => handleUpdateVocab(idx, "meaning", e.target.value)}
                        placeholder="Nghĩa tiếng Việt"
                        aria-label={`Nghĩa tiếng Việt ${idx + 1}`}
                        className="h-8 text-xs"
                        required
                      />
                      <Input
                        value={item.contextSentence ?? ""}
                        onChange={(e) =>
                          handleUpdateVocab(idx, "contextSentence", e.target.value)
                        }
                        placeholder="Câu ví dụ trong bài"
                        aria-label={`Câu ngữ cảnh ${idx + 1}`}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={isBusy}
              isLoading={mutation.isPending}
              className="text-xs font-medium"
            >
              {mutation.isPending ? "Đang lưu..." : "Lưu học liệu"}
            </Button>
          </DialogFooter>
        </form>

        <VocabularyCardDialog
          open={editingVocabIndex !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setEditingVocabIndex(null)
          }}
          card={editingCard}
          onSave={(updatedCard) => {
            if (editingVocabIndex === null) return
            setVocabList((prev) =>
              prev.map((item, idx) =>
                idx === editingVocabIndex ? updatedCard : item
              )
            )
            setEditingVocabIndex(null)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
