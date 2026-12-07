"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  IconFileText,
  IconPhoto,
  IconSparkles,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { AiQuotaChip } from "@/features/ai-feedback/ai-quota-chip"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  MAX_IMPORT_DOCUMENT_BYTES,
  MAX_IMPORT_IMAGES_COUNT,
  MAX_IMPORT_IMAGE_BYTES,
  MAX_IMPORT_RAW_TEXT_CHARS,
  createExamImportApi,
  detectImportDocumentFile,
  detectImportImageFile,
  uploadImportDocumentFile,
  uploadImportImageFile,
} from "@/lib/api/exam-imports"
import { formatApiError } from "@/lib/api/error-messages"
import type { ExamKind, SkillType } from "@/lib/api/types"
import { formatSize } from "@/lib/media-file"
import { cn } from "@/lib/utils"

type InputMode = "file" | "text" | "images"

export interface ImportDropzoneProps {
  onCreated?: (jobId: string) => void
}

export function ImportDropzone({ onCreated }: ImportDropzoneProps) {
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)
  const imagesInputRef = React.useRef<HTMLInputElement | null>(null)

  const [mode, setMode] = React.useState<InputMode>("file")
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null)
  const [rawText, setRawText] = React.useState("")
  const [selectedImages, setSelectedImages] = React.useState<File[]>([])
  const [isDragging, setIsDragging] = React.useState(false)

  const [kind, setKind] = React.useState<ExamKind>("practice")
  const [skillHint, setSkillHint] = React.useState<"auto" | SkillType>("auto")
  const [titleHint, setTitleHint] = React.useState("")

  const [uploadProgress, setUploadProgress] = React.useState<number | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [stageMessage, setStageMessage] = React.useState<string | null>(null)

  const validateAndSetDocument = (file: File | undefined) => {
    if (!file) return
    const detected = detectImportDocumentFile(file)
    if (!detected) {
      toast.error("Chỉ hỗ trợ tệp định dạng .pdf hoặc .docx.")
      return
    }
    if (file.size <= 0 || file.size > MAX_IMPORT_DOCUMENT_BYTES) {
      toast.error("Dung lượng tệp vượt quá giới hạn tối đa 20MB.")
      return
    }
    setSelectedFile(file)
  }

  const appendImages = (files: FileList | File[]) => {
    const incoming = Array.from(files)
    const valid: File[] = []
    for (const file of incoming) {
      if (!detectImportImageFile(file)) {
        toast.error(`Tệp "${file.name}" không phải ảnh PNG, JPG hoặc WebP.`)
        continue
      }
      if (file.size <= 0 || file.size > MAX_IMPORT_IMAGE_BYTES) {
        toast.error(`Ảnh "${file.name}" vượt quá giới hạn 10MB.`)
        continue
      }
      valid.push(file)
    }
    setSelectedImages((prev) => {
      const merged = [...prev, ...valid]
      if (merged.length > MAX_IMPORT_IMAGES_COUNT) {
        toast.error(`Tối đa ${MAX_IMPORT_IMAGES_COUNT} ảnh mỗi lần nhập đề.`)
        return merged.slice(0, MAX_IMPORT_IMAGES_COUNT)
      }
      return merged
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    const hints = {
      kind,
      ...(skillHint !== "auto" ? { skill: skillHint } : {}),
      ...(titleHint.trim() ? { title: titleHint.trim() } : {}),
    }

    if (mode === "file") {
      if (!selectedFile) {
        toast.error("Vui lòng chọn tệp .pdf hoặc .docx để tải lên.")
        return
      }
      setSubmitting(true)
      setUploadProgress(0)
      setStageMessage("Đang tải tài liệu lên máy chủ lưu trữ...")
      try {
        const uploaded = await uploadImportDocumentFile(selectedFile, (pct) => {
          setUploadProgress(pct)
        })
        setStageMessage("Đang khởi tạo tác vụ AI phân tích đề...")
        const created = await createExamImportApi({
          mediaId: uploaded.mediaId,
          sourceType: uploaded.sourceType,
          hints,
        })
        toast.success("Đã gửi tài liệu để AI phân tích")
        onCreated?.(created.id)
        router.push(`/teacher/materials/import/${created.id}`)
      } catch (err) {
        toast.error(formatApiError(err, "Không thể nhập đề từ tệp này."))
      } finally {
        setSubmitting(false)
        setUploadProgress(null)
        setStageMessage(null)
      }
      return
    }

    if (mode === "text") {
      const trimmed = rawText.trim()
      if (!trimmed) {
        toast.error("Vui lòng dán nội dung đề thi cần phân tích.")
        return
      }
      if (trimmed.length > MAX_IMPORT_RAW_TEXT_CHARS) {
        toast.error(
          `Nội dung văn bản tối đa ${MAX_IMPORT_RAW_TEXT_CHARS.toLocaleString("vi-VN")} ký tự.`
        )
        return
      }
      setSubmitting(true)
      setStageMessage("Đang khởi tạo tác vụ AI phân tích văn bản...")
      try {
        const created = await createExamImportApi({
          sourceType: "text",
          rawText: trimmed,
          hints,
        })
        toast.success("Đã gửi văn bản để AI phân tích")
        onCreated?.(created.id)
        router.push(`/teacher/materials/import/${created.id}`)
      } catch (err) {
        toast.error(formatApiError(err, "Không thể phân tích văn bản đã nhập."))
      } finally {
        setSubmitting(false)
        setStageMessage(null)
      }
      return
    }

    // images mode
    if (selectedImages.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 ảnh chụp trang đề.")
      return
    }
    setSubmitting(true)
    setUploadProgress(0)
    try {
      const mediaIds: string[] = []
      for (let i = 0; i < selectedImages.length; i += 1) {
        setStageMessage(
          `Đang tải ảnh ${i + 1}/${selectedImages.length}...`
        )
        const mediaId = await uploadImportImageFile(selectedImages[i], (pct) => {
          const overall = Math.round(
            ((i + pct / 100) / selectedImages.length) * 100
          )
          setUploadProgress(overall)
        })
        mediaIds.push(mediaId)
      }
      setStageMessage("Đang khởi tạo tác vụ AI đọc ảnh đề thi...")
      const created = await createExamImportApi({
        sourceType: "images",
        mediaIds,
        hints,
      })
      toast.success("Đã gửi ảnh trang đề để AI phân tích")
      onCreated?.(created.id)
      router.push(`/teacher/materials/import/${created.id}`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể nhập đề từ ảnh chụp."))
    } finally {
      setSubmitting(false)
      setUploadProgress(null)
      setStageMessage(null)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5 shadow-[var(--elevation-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Tạo lượt nhập đề mới bằng AI
          </h2>
          <p className="text-xs text-muted-foreground">
            Hỗ trợ tệp PDF (text hoặc scan), DOCX, dán văn bản hoặc ảnh chụp trang đề.
          </p>
        </div>
        <AiQuotaChip feature="exam_import" />
      </div>

      <Tabs
        value={mode}
        onValueChange={(next) => setMode(next as InputMode)}
        className="flex flex-col gap-4"
      >
        <TabsList className="w-full justify-start sm:w-fit">
          <TabsTrigger value="file" className="text-xs">
            <IconUpload data-icon="inline-start" aria-hidden />
            <span>Tải file (.pdf / .docx)</span>
          </TabsTrigger>
          <TabsTrigger value="text" className="text-xs">
            <IconFileText data-icon="inline-start" aria-hidden />
            <span>Dán văn bản</span>
          </TabsTrigger>
          <TabsTrigger value="images" className="text-xs">
            <IconPhoto data-icon="inline-start" aria-hidden />
            <span>Ảnh chụp trang đề</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="file" className="mt-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            aria-label="Chọn tệp đề thi PDF hoặc DOCX"
            onChange={(e) => {
              validateAndSetDocument(e.target.files?.[0])
              if (e.target) e.target.value = ""
            }}
          />
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              validateAndSetDocument(e.dataTransfer.files?.[0])
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              isDragging
                ? "border-primary bg-primary-soft/60"
                : "border-border-strong/50 bg-subtle/50 hover:border-primary/60 hover:bg-primary-soft/20"
            )}
          >
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <IconUpload size={20} aria-hidden />
            </span>
            {selectedFile ? (
              <div className="flex flex-col items-center gap-1">
                <p className="text-sm font-semibold text-foreground">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatSize(selectedFile.size)} · Bấm để chọn tệp khác
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1">
                <p className="text-sm font-medium text-foreground">
                  Kéo thả tệp .pdf hoặc .docx vào đây, hoặc bấm để chọn tệp
                </p>
                <p className="text-xs text-muted-foreground">
                  Dung lượng tối đa 20MB · Tự động nhận diện trang PDF scan
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="text" className="mt-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="import-raw-text" className="text-xs font-medium">
              Nội dung đề thi
            </Label>
            <span
              className={cn(
                "text-[11px] tabular-nums",
                rawText.length > MAX_IMPORT_RAW_TEXT_CHARS
                  ? "font-semibold text-[var(--danger)]"
                  : "text-muted-foreground"
              )}
            >
              {rawText.length.toLocaleString("vi-VN")} /{" "}
              {MAX_IMPORT_RAW_TEXT_CHARS.toLocaleString("vi-VN")} ký tự
            </span>
          </div>
          <Textarea
            id="import-raw-text"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={7}
            placeholder="Dán đoạn văn bản bài đọc, câu hỏi và đáp án (nếu có) tại đây..."
            className="resize-y text-xs leading-relaxed"
          />
        </TabsContent>

        <TabsContent value="images" className="mt-0 flex flex-col gap-3">
          <input
            ref={imagesInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Chọn ảnh chụp trang đề"
            onChange={(e) => {
              if (e.target.files) appendImages(e.target.files)
              if (e.target) e.target.value = ""
            }}
          />
          <button
            type="button"
            onClick={() => imagesInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong/50 bg-subtle/50 px-6 py-6 text-center transition-colors hover:border-primary/60 hover:bg-primary-soft/20"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <IconPhoto size={18} aria-hidden />
            </span>
            <span className="text-xs font-medium text-foreground">
              Chọn tối đa {MAX_IMPORT_IMAGES_COUNT} ảnh chụp trang đề (PNG, JPG, WebP · ≤ 10MB/ảnh)
            </span>
          </button>

          {selectedImages.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {selectedImages.map((img, idx) => (
                <li
                  key={`${img.name}-${idx}`}
                  className="flex items-center gap-2 rounded-lg border border-border bg-subtle px-2.5 py-1.5 text-xs"
                >
                  <span className="max-w-44 truncate font-medium text-foreground">
                    {idx + 1}. {img.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {formatSize(img.size)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Xóa ảnh ${img.name}`}
                    onClick={() =>
                      setSelectedImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash size={13} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      {/* Hints row */}
      <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="import-hint-kind" className="text-xs font-medium">
            Loại đề thi
          </Label>
          <Select value={kind} onValueChange={(v) => setKind(v as ExamKind)}>
            <SelectTrigger id="import-hint-kind" className="text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="practice">Bài luyện tập (Practice)</SelectItem>
                <SelectItem value="mock">Đề thi thử (Mock)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="import-hint-skill" className="text-xs font-medium">
            Kỹ năng gợi ý
          </Label>
          <Select
            value={skillHint}
            onValueChange={(v) => setSkillHint(v as "auto" | SkillType)}
          >
            <SelectTrigger id="import-hint-skill" className="text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="auto">Tự động nhận diện</SelectItem>
                <SelectItem value="listening">Listening</SelectItem>
                <SelectItem value="reading">Reading</SelectItem>
                <SelectItem value="writing">Writing</SelectItem>
                <SelectItem value="speaking">Speaking</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="import-hint-title" className="text-xs font-medium">
            Tiêu đề gợi ý (tùy chọn)
          </Label>
          <Input
            id="import-hint-title"
            value={titleHint}
            onChange={(e) => setTitleHint(e.target.value)}
            maxLength={200}
            placeholder="VD: Cambridge 18 — Test 1"
            className="text-xs"
          />
        </div>
      </div>

      {/* Upload progress & submit */}
      {uploadProgress !== null && (
        <div className="flex flex-col gap-1.5" aria-live="polite">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{stageMessage ?? "Đang tải lên..."}</span>
            <span className="tabular-nums">{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} aria-label="Tiến trình tải tệp lên" />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {uploadProgress === null && stageMessage ? stageMessage : ""}
        </span>
        <Button type="submit" disabled={submitting}>
          <IconSparkles data-icon="inline-start" aria-hidden />
          <span>{submitting ? "Đang xử lý..." : "Phân tích đề thi bằng AI"}</span>
        </Button>
      </div>
    </form>
  )
}
