import { apiClient } from "./client"
import { confirmMediaApi, presignMediaApi, type PresignMediaMimeType } from "./media"
import { uploadWithProgress } from "@/lib/media-file"
import type {
  CommitExamImportResponse,
  CreateExamImportPayload,
  CreateExamImportResponse,
  ExamImportDetail,
  ExamImportDraft,
  ListExamImportsParams,
  ListExamImportsResponse,
  PatchExamImportDraftResponse,
  RetryExamImportResponse,
} from "./types/exam-import"

export const MAX_IMPORT_DOCUMENT_BYTES = 20 * 1024 * 1024 // 20MB
export const MAX_IMPORT_IMAGE_BYTES = 10 * 1024 * 1024 // 10MB
export const MAX_IMPORT_IMAGES_COUNT = 10
export const MAX_IMPORT_RAW_TEXT_CHARS = 30_000

export type SupportedImportDocumentMime =
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

export type SupportedImportImageMime = "image/png" | "image/jpeg" | "image/webp"

export function detectImportDocumentFile(file: File): {
  sourceType: "pdf" | "docx"
  mimeType: SupportedImportDocumentMime
} | null {
  const name = file.name.toLowerCase()
  const mime = (file.type || "").toLowerCase()

  if (name.endsWith(".pdf") || mime === "application/pdf") {
    return { sourceType: "pdf", mimeType: "application/pdf" }
  }

  if (
    name.endsWith(".docx") ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return {
      sourceType: "docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
  }

  return null
}

export function detectImportImageFile(file: File): SupportedImportImageMime | null {
  const name = file.name.toLowerCase()
  const mime = (file.type || "").toLowerCase()

  if (name.endsWith(".png") || mime === "image/png") return "image/png"
  if (name.endsWith(".jpg") || name.endsWith(".jpeg") || mime === "image/jpeg" || mime === "image/jpg") {
    return "image/jpeg"
  }
  if (name.endsWith(".webp") || mime === "image/webp") return "image/webp"

  return null
}

export async function uploadImportDocumentFile(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{
  mediaId: string
  sourceType: "pdf" | "docx"
}> {
  const detected = detectImportDocumentFile(file)
  if (!detected) {
    throw new Error("Chỉ hỗ trợ tệp định dạng .pdf hoặc .docx.")
  }
  if (file.size <= 0 || file.size > MAX_IMPORT_DOCUMENT_BYTES) {
    throw new Error("Dung lượng tài liệu vượt quá giới hạn tối đa 20MB.")
  }

  const presign = await presignMediaApi({
    filename: file.name,
    mimeType: detected.mimeType as PresignMediaMimeType,
    type: "document",
    size: file.size,
  })

  await uploadWithProgress(presign.uploadUrl, file, detected.mimeType, (pct) => {
    onProgress?.(pct)
  })

  await confirmMediaApi(presign.mediaId)

  return {
    mediaId: presign.mediaId,
    sourceType: detected.sourceType,
  }
}

export async function uploadImportImageFile(
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const mimeType = detectImportImageFile(file)
  if (!mimeType) {
    throw new Error("Chỉ hỗ trợ hình ảnh định dạng PNG, JPG hoặc WebP.")
  }
  if (file.size <= 0 || file.size > MAX_IMPORT_IMAGE_BYTES) {
    throw new Error("Mỗi hình ảnh không được vượt quá 10MB.")
  }

  const presign = await presignMediaApi({
    filename: file.name,
    mimeType,
    type: "image",
    size: file.size,
  })

  await uploadWithProgress(presign.uploadUrl, file, mimeType, (pct) => {
    onProgress?.(pct)
  })

  await confirmMediaApi(presign.mediaId)
  return presign.mediaId
}

export async function createExamImportApi(
  payload: CreateExamImportPayload
): Promise<CreateExamImportResponse> {
  const { data } = await apiClient<CreateExamImportResponse>("/api/exam-imports", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function listExamImportsApi(
  params: ListExamImportsParams = {}
): Promise<ListExamImportsResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.status) search.set("status", params.status)
  const qs = search.toString()
  const { data } = await apiClient<ListExamImportsResponse>(
    `/api/exam-imports${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getExamImportApi(id: string): Promise<ExamImportDetail> {
  const { data } = await apiClient<ExamImportDetail>(`/api/exam-imports/${id}`)
  return data
}

export async function patchExamImportDraftApi(
  id: string,
  draft: ExamImportDraft
): Promise<PatchExamImportDraftResponse> {
  const { data } = await apiClient<PatchExamImportDraftResponse>(
    `/api/exam-imports/${id}/draft`,
    {
      method: "PATCH",
      body: JSON.stringify({ draft }),
    }
  )
  return data
}

export async function commitExamImportApi(
  id: string,
  title?: string
): Promise<CommitExamImportResponse> {
  const body = title?.trim() ? { title: title.trim() } : {}
  const { data } = await apiClient<CommitExamImportResponse>(
    `/api/exam-imports/${id}/commit`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  )
  return data
}

export async function retryExamImportApi(
  id: string
): Promise<RetryExamImportResponse> {
  const { data } = await apiClient<RetryExamImportResponse>(
    `/api/exam-imports/${id}/retry`,
    {
      method: "POST",
    }
  )
  return data
}

export async function deleteExamImportApi(id: string): Promise<{ deleted: true }> {
  const { data } = await apiClient<{ deleted: true }>(`/api/exam-imports/${id}`, {
    method: "DELETE",
  })
  return data
}
