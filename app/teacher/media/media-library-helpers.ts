import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { MediaListItem } from "@/lib/api/media"
import { detectMediaFile, formatSize } from "@/lib/media-file"

export const MEDIA_MAX_SIZE = 100 * 1024 * 1024 // 100MB
export const MEDIA_MAX_PARALLEL = 3
export const MEDIA_PAGE_SIZE = 20

export interface UploadingItem {
  localId: string
  mediaId?: string
  file: File
  progress: number
  status: "presigning" | "uploading" | "confirming" | "error"
  errorMessage?: string
}

export interface MediaPreviewItem {
  id: string
  url?: string
  originalName?: string
  mimeType?: string
  size?: number
  sizeLabel?: string
}

export interface MediaFileValidationError {
  filename: string
  reason: "unsupported" | "too_large"
}

export function partitionSelectedMediaFiles(files: readonly File[]): {
  valid: File[]
  errors: MediaFileValidationError[]
} {
  const valid: File[] = []
  const errors: MediaFileValidationError[] = []

  for (const file of files) {
    if (!detectMediaFile(file)) {
      errors.push({ filename: file.name, reason: "unsupported" })
      continue
    }
    if (file.size > MEDIA_MAX_SIZE) {
      errors.push({ filename: file.name, reason: "too_large" })
      continue
    }
    valid.push(file)
  }

  return { valid, errors }
}

export function filterMediaByQuery(
  items: readonly MediaListItem[],
  query: string
): MediaListItem[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return [...items]
  return items.filter((a) =>
    (a.originalName ?? "").toLowerCase().includes(normalized)
  )
}

export function formatDeleteMediaError(err: unknown): {
  title: string
  description?: string
} {
  if (err instanceof ApiError && err.code === "MEDIA_IN_USE") {
    return {
      title: "Đang được dùng trong câu hỏi/đề",
      description: "Hãy gỡ tệp khỏi các câu hỏi/đề trước khi xoá.",
    }
  }
  return {
    title: formatApiError(err, "Không thể xoá tệp. Vui lòng thử lại."),
  }
}

export function isMediaReady(asset: MediaListItem): boolean {
  return asset.status !== "pending"
}

export interface MediaRowMeta {
  isAudio: boolean
  isReady: boolean
  uploadedAt: string | undefined
  sizeLabel: string
  mimeLabel: string
}

export function getMediaRowMeta(asset: MediaListItem): MediaRowMeta {
  const isAudio = asset.type === "audio"
  return {
    isAudio,
    isReady: isMediaReady(asset),
    uploadedAt: asset.createdAt,
    sizeLabel: formatSize(asset.size),
    mimeLabel: asset.mimeType || (isAudio ? "audio/mpeg" : "image/jpeg"),
  }
}
