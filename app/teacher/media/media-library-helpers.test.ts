import { describe, expect, it } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { MediaListItem } from "@/lib/api/media"
import {
  MEDIA_MAX_SIZE,
  filterMediaByQuery,
  formatDeleteMediaError,
  getMediaRowMeta,
  isMediaReady,
  partitionSelectedMediaFiles,
} from "./media-library-helpers"

const makeFile = (name: string, type: string, size = 1024): File => {
  const file = new File(["x"], name, { type })
  Object.defineProperty(file, "size", { value: size })
  return file
}

const makeMedia = (overrides: Partial<MediaListItem> = {}): MediaListItem => ({
  id: "m1",
  url: "https://cdn.example.com/audio.mp3",
  type: "audio",
  originalName: "listening-part-1.mp3",
  mimeType: "audio/mpeg",
  size: 2048,
  status: "confirmed",
  createdAt: "2026-01-15T10:00:00Z",
  ...overrides,
})

describe("partitionSelectedMediaFiles", () => {
  it("accepts valid MP3/WAV/PNG/JPG files within 100MB and rejects unsupported or oversized files", () => {
    const validAudio = makeFile("track.mp3", "audio/mpeg", 5000)
    const validImage = makeFile("diagram.png", "image/png", 5000)
    const unsupported = makeFile("doc.pdf", "application/pdf", 5000)
    const oversized = makeFile("huge.wav", "audio/wav", MEDIA_MAX_SIZE + 1)

    const result = partitionSelectedMediaFiles([
      validAudio,
      unsupported,
      oversized,
      validImage,
    ])

    expect(result.valid).toEqual([validAudio, validImage])
    expect(result.errors).toEqual([
      { filename: "doc.pdf", reason: "unsupported" },
      { filename: "huge.wav", reason: "too_large" },
    ])
  })
})

describe("filterMediaByQuery", () => {
  it("filters items case-insensitively by originalName and handles blank query", () => {
    const items = [
      makeMedia({ id: "1", originalName: "Cam18-Track1.mp3" }),
      makeMedia({ id: "2", originalName: "Diagram-Map.png", type: "image" }),
      makeMedia({ id: "3", originalName: undefined }),
    ]

    expect(filterMediaByQuery(items, "   ")).toHaveLength(3)
    expect(filterMediaByQuery(items, "cam18").map((i) => i.id)).toEqual(["1"])
    expect(filterMediaByQuery(items, "MAP").map((i) => i.id)).toEqual(["2"])
  })
})

describe("formatDeleteMediaError", () => {
  it("formats MEDIA_IN_USE ApiError with helpful description", () => {
    const err = new ApiError(409, "MEDIA_IN_USE", "Media in use")
    expect(formatDeleteMediaError(err)).toEqual({
      title: "Đang được dùng trong câu hỏi/đề",
      description: "Hãy gỡ tệp khỏi các câu hỏi/đề trước khi xoá.",
    })
  })

  it("formats generic ApiError and unknown errors", () => {
    expect(
      formatDeleteMediaError(new ApiError(500, "SERVER_ERROR", "Lỗi máy chủ"))
    ).toEqual({
      title: "Lỗi máy chủ",
    })
    expect(formatDeleteMediaError(new Error("boom"))).toEqual({
      title: "Không thể xoá tệp. Vui lòng thử lại.",
    })
  })
})

describe("isMediaReady & getMediaRowMeta", () => {
  it("identifies pending vs confirmed media and extracts typed row metadata", () => {
    const readyAudio = makeMedia({ status: "confirmed", size: 2048 })
    const pendingImage = makeMedia({
      id: "m2",
      type: "image",
      status: "pending",
      mimeType: undefined,
      size: undefined,
      createdAt: undefined,
    })

    expect(isMediaReady(readyAudio)).toBe(true)
    expect(isMediaReady(pendingImage)).toBe(false)

    expect(getMediaRowMeta(readyAudio)).toEqual({
      isAudio: true,
      isReady: true,
      uploadedAt: "2026-01-15T10:00:00Z",
      sizeLabel: "2.0 KB",
      mimeLabel: "audio/mpeg",
    })
    expect(getMediaRowMeta(pendingImage)).toEqual({
      isAudio: false,
      isReady: false,
      uploadedAt: undefined,
      sizeLabel: "—",
      mimeLabel: "image/jpeg",
    })
  })
})
