import { compressImageFile } from "@/features/media/lib/compress-image"
import { confirmMediaApi, presignMediaApi } from "@/lib/api/media"

export type EditorImageMime = "image/png" | "image/jpeg" | "image/webp"

export const MAX_EDITOR_IMAGE_BYTES = 10 * 1024 * 1024

export interface UploadedEditorImage {
  mediaId: string
  previewUrl: string
}

export function detectEditorImageMime(file: File): EditorImageMime | null {
  const mime = (file.type || "").toLowerCase()
  const name = (file.name || "").toLowerCase()

  if (mime === "image/png" || name.endsWith(".png")) return "image/png"
  if (mime === "image/jpeg" || mime === "image/jpg" || /\.(?:jpe?g)$/i.test(name)) {
    return "image/jpeg"
  }
  if (mime === "image/webp" || name.endsWith(".webp")) return "image/webp"
  return null
}

/**
 * Compress (when applicable), presign, PUT to SeaweedFS/S3, and confirm an
 * editor image upload. Returns `{ mediaId, previewUrl }`.
 */
export async function uploadEditorImage(file: File): Promise<UploadedEditorImage> {
  const initialMime = detectEditorImageMime(file)
  if (!initialMime) {
    throw new Error("Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WebP.")
  }
  if (file.size > MAX_EDITOR_IMAGE_BYTES) {
    throw new Error("Ảnh vượt quá giới hạn tối đa 10MB.")
  }

  const processed = await compressImageFile(file, { maxEdge: 2048, quality: 0.82 })
  const mimeType = detectEditorImageMime(processed) ?? initialMime
  if (processed.size > MAX_EDITOR_IMAGE_BYTES) {
    throw new Error("Ảnh sau khi nén vẫn vượt quá giới hạn 10MB.")
  }

  const ext =
    mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg"
  const filename = processed.name || `editor-image.${ext}`

  const presign = await presignMediaApi({
    filename,
    mimeType,
    type: "image",
    size: processed.size,
  })

  const putRes = await fetch(presign.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: processed,
  })

  if (!putRes.ok) {
    throw new Error(`Tải ảnh lên thất bại (HTTP ${putRes.status}).`)
  }

  const confirmed = await confirmMediaApi(presign.mediaId)
  return {
    mediaId: presign.mediaId,
    previewUrl: confirmed.previewUrl ?? presign.previewUrl ?? presign.publicUrl,
  }
}
