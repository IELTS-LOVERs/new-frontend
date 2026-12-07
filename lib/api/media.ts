import { apiClient } from "./client"
import { compressImageFile } from "@/features/media/lib/compress-image"
import type { PaginatedMeta } from "./assignments"
import type { MediaItem, MediaType } from "./types"

export interface ListMediaParams {
  type?: MediaType
  page?: number
  limit?: number
}

export interface MediaListItem extends MediaItem {
  bucket?: string
  key?: string
  mimeType?: string
  size?: number
  status?: "pending" | "confirmed"
  uploadedBy?: string
  createdAt?: string
  updatedAt?: string
}

export interface ListMediaResult {
  items: MediaListItem[]
  meta?: PaginatedMeta
}

export async function getMediaApi(params: ListMediaParams = {}): Promise<ListMediaResult> {
  const search = new URLSearchParams()
  if (params.type) search.set("type", params.type)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data, meta } = await apiClient<MediaListItem[]>(`/api/media${qs ? `?${qs}` : ""}`)
  return { items: data, meta: meta as PaginatedMeta | undefined }
}

export type PresignMediaMimeType =
  | "audio/mpeg"
  | "audio/wav"
  | "audio/webm"
  | "audio/ogg"
  | "audio/mp4"
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

export interface PresignMediaPayload {
  filename: string
  mimeType: PresignMediaMimeType
  type: MediaType
  size: number
}

export interface PresignMediaResponse {
  mediaId: string
  uploadUrl: string
  publicUrl: string
  previewUrl?: string
  expiresInSeconds: number
}

export async function presignMediaApi(payload: PresignMediaPayload): Promise<PresignMediaResponse> {
  const { data } = await apiClient<PresignMediaResponse>("/api/media/presign", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function confirmMediaApi(
  id: string
): Promise<{ id: string; status: string; previewUrl?: string }> {
  const { data } = await apiClient<{ id: string; status: string; previewUrl?: string }>(
    `/api/media/${id}/confirm`,
    {
      method: "POST",
    }
  )
  return data
}

export async function deleteMediaApi(id: string): Promise<string> {
  const { data } = await apiClient<{ message: string }>(`/api/media/${id}`, { method: "DELETE" })
  return data.message
}

const ALLOWED_AVATAR_MIMES = new Set(["image/jpeg", "image/png", "image/webp"])
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export interface PresignAvatarPayload {
  filename: string
  mimeType: "image/jpeg" | "image/png" | "image/webp"
  size: number
}

export async function presignAvatarApi(
  payload: PresignAvatarPayload
): Promise<PresignMediaResponse> {
  const { data } = await apiClient<PresignMediaResponse>("/api/media/avatar/presign", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function uploadAvatarFile(file: File): Promise<{
  mediaId: string
  publicUrl: string
  previewUrl: string
}> {
  if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
    throw new Error("Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.")
  }

  const processed = await compressImageFile(file, { maxEdge: 512, quality: 0.85 })
  if (processed.size > MAX_AVATAR_BYTES) {
    throw new Error("Ảnh đại diện vượt quá giới hạn tối đa 2MB.")
  }

  const mimeType = ALLOWED_AVATAR_MIMES.has(processed.type)
    ? (processed.type as PresignAvatarPayload["mimeType"])
    : (file.type as PresignAvatarPayload["mimeType"])

  const presign = await presignAvatarApi({
    filename: processed.name || "avatar.jpg",
    mimeType,
    size: processed.size,
  })

  const uploadRes = await fetch(presign.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: processed,
  })

  if (!uploadRes.ok) {
    throw new Error("Không thể tải ảnh đại diện lên máy chủ lưu trữ.")
  }

  const confirmed = await confirmMediaApi(presign.mediaId)
  return {
    mediaId: presign.mediaId,
    publicUrl: presign.publicUrl,
    previewUrl: confirmed.previewUrl ?? presign.previewUrl ?? presign.publicUrl,
  }
}
