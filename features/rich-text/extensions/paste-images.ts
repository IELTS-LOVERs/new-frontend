import type { Editor } from "@tiptap/react"
import type { Node as ProseMirrorNode } from "@tiptap/pm/model"
import { toast } from "sonner"

import { deleteMediaApi } from "@/lib/api/media"
import { uploadEditorImage, type UploadedEditorImage } from "../upload-editor-image"

export const MAX_PASTED_IMAGES = 15
export const UPLOAD_CONCURRENCY = 3

const ACCEPTED_PASTE_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
])

let uploadSeq = 0

export function createUploadId(prefix = "up"): string {
  uploadSeq += 1
  return `${prefix}-${Date.now().toString(36)}-${uploadSeq}`
}

/** Run async tasks with bounded concurrency (`<= concurrency`). */
export async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  concurrency = UPLOAD_CONCURRENCY
): Promise<PromiseSettledResult<T>[]> {
  const limit = Math.max(1, Math.floor(concurrency))
  const results: PromiseSettledResult<T>[] = new Array(tasks.length)
  let nextIndex = 0

  const worker = async () => {
    while (nextIndex < tasks.length) {
      const current = nextIndex
      nextIndex += 1
      try {
        const value = await tasks[current]()
        results[current] = { status: "fulfilled", value }
      } catch (reason) {
        results[current] = { status: "rejected", reason }
      }
    }
  }

  const workerCount = Math.min(limit, tasks.length)
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
  return results
}

/** Convert a `data:image/...;base64,...` URI into a `File`. */
export function dataUrlToFile(
  dataUrl: string,
  filenameBase = "pasted-image"
): File | null {
  const match =
    /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
      dataUrl.trim()
    )
  if (!match) return null
  const rawMime = match[1].toLowerCase()
  const mime = rawMime === "image/jpg" ? "image/jpeg" : rawMime
  const b64 = match[2].replace(/\s+/g, "")

  try {
    const binary = atob(b64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const ext =
      mime === "image/png"
        ? "png"
        : mime === "image/webp"
          ? "webp"
          : mime === "image/gif"
            ? "gif"
            : "jpg"
    return new File([bytes], `${filenameBase}.${ext}`, { type: mime })
  } catch {
    return null
  }
}

export async function blobUrlToFile(
  blobUrl: string,
  filenameBase = "pasted-image"
): Promise<File | null> {
  try {
    const response = await fetch(blobUrl)
    if (!response.ok) return null
    const blob = await response.blob()
    const mime = blob.type || "image/png"
    const ext =
      mime === "image/png"
        ? "png"
        : mime === "image/webp"
          ? "webp"
          : "jpg"
    return new File([blob], `${filenameBase}.${ext}`, { type: mime })
  } catch {
    return null
  }
}

export interface ExtractedHtmlImage {
  uploadId: string
  src: string
  alt: string | null
  isBlob: boolean
}

export interface ExtractPastedImagesResult {
  html: string
  images: ExtractedHtmlImage[]
  truncatedCount: number
}

/**
 * Scan sanitized clipboard HTML for `data:image/*` and `blob:` images,
 * tag up to `maxImages` (default 15) with `data-upload-id` + `data-uploading="true"`,
 * and drop any excess images beyond the limit.
 */
export function extractPastedImagesFromHtml(
  html: string,
  maxImages = MAX_PASTED_IMAGES
): ExtractPastedImagesResult {
  if (!html || typeof window === "undefined" || typeof DOMParser === "undefined") {
    return { html, images: [], truncatedCount: 0 }
  }

  const doc = new DOMParser().parseFromString(html, "text/html")
  const imgs = Array.from(doc.querySelectorAll("img"))
  const images: ExtractedHtmlImage[] = []
  let truncatedCount = 0

  for (const img of imgs) {
    const src = (img.getAttribute("src") ?? "").trim()
    const isData = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(src)
    const isBlob = /^blob:/i.test(src)
    if (!isData && !isBlob) {
      img.remove()
      continue
    }

    if (images.length >= maxImages) {
      img.remove()
      truncatedCount += 1
      continue
    }

    const uploadId = createUploadId("paste")
    img.setAttribute("data-upload-id", uploadId)
    img.setAttribute("data-uploading", "true")
    images.push({
      uploadId,
      src,
      alt: img.getAttribute("alt"),
      isBlob,
    })
  }

  return {
    html: doc.body.innerHTML,
    images,
    truncatedCount,
  }
}

/**
 * Upload an array of `File`s with bounded concurrency (default 3) and max
 * image cap (default 15).
 */
export async function uploadPastedImagesWithLimit(
  files: File[],
  uploader: (file: File) => Promise<UploadedEditorImage> = uploadEditorImage,
  options: { concurrency?: number; maxImages?: number } = {}
): Promise<PromiseSettledResult<UploadedEditorImage>[]> {
  const maxImages = options.maxImages ?? MAX_PASTED_IMAGES
  const concurrency = options.concurrency ?? UPLOAD_CONCURRENCY
  const capped = files.slice(0, maxImages)
  return runWithConcurrency(
    capped.map((file) => () => uploader(file)),
    concurrency
  )
}

function findNodePosByUploadId(
  doc: ProseMirrorNode,
  uploadId: string
): { pos: number; node: ProseMirrorNode } | null {
  let found: { pos: number; node: ProseMirrorNode } | null = null
  doc.descendants((node, pos) => {
    if (found) return false
    if (node.type.name === "image" && node.attrs?.uploadId === uploadId) {
      found = { pos, node }
      return false
    }
    return true
  })
  return found
}

export function updateImageNodeByUploadId(
  editor: Editor,
  uploadId: string,
  attrs: Record<string, unknown>
): boolean {
  if (editor.isDestroyed) return false
  const found = findNodePosByUploadId(editor.state.doc, uploadId)
  if (!found) return false
  const tr = editor.state.tr.setNodeMarkup(found.pos, undefined, {
    ...found.node.attrs,
    ...attrs,
  })
  editor.view.dispatch(tr)
  return true
}

export interface PendingUploadEntry {
  uploadId: string
  file: File
  objectUrlToRevoke?: string
}

export async function runEditorImageUploadBatch(
  editor: Editor,
  entries: PendingUploadEntry[],
  retryStore: Map<string, File>,
  uploader: (file: File) => Promise<UploadedEditorImage> = uploadEditorImage
): Promise<void> {
  if (entries.length === 0) return

  await runWithConcurrency(
    entries.map((entry) => async () => {
      try {
        const result = await uploader(entry.file)
        retryStore.delete(entry.uploadId)
        const attached = updateImageNodeByUploadId(editor, entry.uploadId, {
          mediaId: result.mediaId,
          src: result.previewUrl,
          uploading: false,
          error: null,
          uploadId: null,
        })
        if (!attached) await deleteMediaApi(result.mediaId).catch(() => {})
      } catch {
        const attached = updateImageNodeByUploadId(editor, entry.uploadId, {
          uploading: false,
          error: "Tải ảnh thất bại — bấm để thử lại",
        })
        if (attached) retryStore.set(entry.uploadId, entry.file)
      } finally {
        if (entry.objectUrlToRevoke) URL.revokeObjectURL(entry.objectUrlToRevoke)
      }
    }),
    UPLOAD_CONCURRENCY
  )
}

export function getClipboardImageFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return []
  const files: File[] = []
  const items = Array.from(clipboardData.items ?? [])
  for (const item of items) {
    if (item.kind === "file" && ACCEPTED_PASTE_IMAGE_TYPES.has(item.type.toLowerCase())) {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  if (files.length > 0) return files
  return Array.from(clipboardData.files ?? []).filter((file) =>
    ACCEPTED_PASTE_IMAGE_TYPES.has(file.type.toLowerCase())
  )
}

export function handleEditorImageFilesPaste(
  editor: Editor,
  rawFiles: File[],
  retryStore: Map<string, File>,
  uploader: (file: File) => Promise<UploadedEditorImage> = uploadEditorImage
): boolean {
  if (rawFiles.length === 0) return false

  const capped = rawFiles.slice(0, MAX_PASTED_IMAGES)
  if (rawFiles.length > MAX_PASTED_IMAGES) {
    toast.warning(`Chỉ hỗ trợ dán tối đa ${MAX_PASTED_IMAGES} ảnh mỗi lần.`)
  }

  const entries: PendingUploadEntry[] = []
  for (const file of capped) {
    const uploadId = createUploadId("clip")
    const blobUrl =
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(file)
        : ""
    entries.push({
      uploadId,
      file,
      objectUrlToRevoke: blobUrl || undefined,
    })
    editor
      .chain()
      .focus()
      .setRichImage({
        uploadId,
        mediaId: null,
        src: blobUrl || null,
        alt: file.name || "Hình ảnh minh hoạ",
        widthPct: 100,
        uploading: true,
        error: null,
      })
      .run()
  }

  void runEditorImageUploadBatch(editor, entries, retryStore, uploader)
  return true
}
