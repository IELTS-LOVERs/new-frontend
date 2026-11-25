import { afterEach, describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { confirmMediaApi, presignMediaApi, uploadAvatarFile } from "./media"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

vi.mock("@/features/media/lib/compress-image", () => ({
  compressImageFile: vi.fn(async (file: File) => file),
}))

const mockClient = vi.mocked(apiClient)

describe("media API & previewUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("presignMediaApi và confirmMediaApi bảo toàn previewUrl cho private bucket", async () => {
    mockClient
      .mockResolvedValueOnce({
        data: {
          mediaId: "m1",
          uploadUrl: "https://s3.local/put",
          publicUrl: "https://s3.local/public.png",
          previewUrl: "https://s3.local/signed-get-1",
          expiresInSeconds: 600,
        },
      })
      .mockResolvedValueOnce({
        data: {
          id: "m1",
          status: "confirmed",
          previewUrl: "https://s3.local/signed-get-2",
        },
      })

    const presign = await presignMediaApi({
      filename: "chart.png",
      mimeType: "image/png",
      type: "image",
      size: 1234,
    })
    expect(presign.previewUrl).toBe("https://s3.local/signed-get-1")

    const confirm = await confirmMediaApi("m1")
    expect(confirm.previewUrl).toBe("https://s3.local/signed-get-2")
  })

  it("uploadAvatarFile ưu tiên previewUrl từ confirmMediaApi", async () => {
    mockClient
      .mockResolvedValueOnce({
        data: {
          mediaId: "m-avatar",
          uploadUrl: "https://s3.local/put-avatar",
          publicUrl: "https://s3.local/public-avatar.png",
          previewUrl: "https://s3.local/presign-preview.png",
          expiresInSeconds: 600,
        },
      })
      .mockResolvedValueOnce({
        data: {
          id: "m-avatar",
          status: "confirmed",
          previewUrl: "https://s3.local/confirm-preview.png",
        },
      })

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(null, { status: 200 })))

    const file = new File(["avatar"], "avatar.png", { type: "image/png" })
    const result = await uploadAvatarFile(file)

    expect(result).toEqual({
      mediaId: "m-avatar",
      publicUrl: "https://s3.local/public-avatar.png",
      previewUrl: "https://s3.local/confirm-preview.png",
    })
  })
})
