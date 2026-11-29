import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MediaPicker } from "./media-picker"
import { useMediaQuery } from "@/hooks/use-media"
import { ApiError } from "@/lib/api/client"
import { ERROR_CODE_VI_MAP } from "@/lib/api/error-messages"
import { toast } from "sonner"

const mockPresignMutateAsync = vi.fn()
const mockConfirmMutateAsync = vi.fn()
const mockUploadWithProgress = vi.fn()

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-media", () => ({
  useMediaQuery: vi.fn(),
  usePresignMediaMutation: () => ({
    mutateAsync: mockPresignMutateAsync,
  }),
  useConfirmMediaMutation: () => ({
    mutateAsync: mockConfirmMutateAsync,
  }),
}))

vi.mock("@/features/media/lib/compress-image", () => ({
  compressImageFile: async (file: File) => file,
}))

vi.mock("@/lib/media-file", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/media-file")>()
  return {
    ...actual,
    formatSize: (bytes: number) => `${bytes} B`,
    uploadWithProgress: (...args: unknown[]) => mockUploadWithProgress(...args),
    UploadError: class UploadError extends Error {
      retryable = false
    },
  }
})

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

function renderPicker(props: Partial<React.ComponentProps<typeof MediaPicker>> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MediaPicker open onOpenChange={vi.fn()} type="image" {...props} />
    </QueryClientProvider>
  )
}

describe("MediaPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useMediaQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMediaQuery>)
    mockUploadWithProgress.mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
  })

  it("ưu tiên dùng confirm.previewUrl cho thumbnail và onSelect sau khi upload ảnh trên private bucket", async () => {
    mockPresignMutateAsync.mockResolvedValueOnce({
      mediaId: "m-new",
      uploadUrl: "https://s3/put",
      publicUrl: "https://s3/pub.png",
      previewUrl: "https://s3/presign-get",
      expiresInSeconds: 300,
    })
    mockConfirmMutateAsync.mockResolvedValueOnce({
      id: "m-new",
      status: "confirmed",
      previewUrl: "https://s3/confirm-get",
    })

    const onSelect = vi.fn()
    const { container } = renderPicker({ onSelect })

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(["pngdata"], "chart.png", { type: "image/png" })
    fireEvent.change(fileInput, { target: { files: [file] } })

    const img = (await waitFor(() => screen.getByAltText("chart.png"))) as HTMLImageElement
    expect(img.src).toBe("https://s3/confirm-get")

    fireEvent.click(screen.getByRole("button", { name: "Chọn tệp" }))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "m-new",
        url: "https://s3/confirm-get",
      })
    )
  })

  it("fallback về presign.previewUrl rồi presign.publicUrl khi confirm không trả previewUrl", async () => {
    mockPresignMutateAsync.mockResolvedValueOnce({
      mediaId: "m-presign",
      uploadUrl: "https://s3/put",
      publicUrl: "https://s3/pub.png",
      previewUrl: "https://s3/presign-get",
      expiresInSeconds: 300,
    })
    mockConfirmMutateAsync.mockResolvedValueOnce({
      id: "m-presign",
      status: "confirmed",
    })

    const onSelect = vi.fn()
    const { container } = renderPicker({ onSelect })

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(["pngdata"], "diagram.png", { type: "image/png" })
    fireEvent.change(fileInput, { target: { files: [file] } })

    const img = (await waitFor(() => screen.getByAltText("diagram.png"))) as HTMLImageElement
    expect(img.src).toBe("https://s3/presign-get")

    fireEvent.click(screen.getByRole("button", { name: "Chọn tệp" }))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "m-presign",
        url: "https://s3/presign-get",
      })
    )
  })

  it("hiển thị placeholder 'Không tải được ảnh' khi thumbnail img bị lỗi onError", () => {
    vi.mocked(useMediaQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "m-broken",
            type: "image",
            url: "https://s3/broken.png",
            originalName: "broken.png",
            size: 1024,
          },
        ],
      },
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMediaQuery>)

    renderPicker()

    const img = screen.getByAltText("broken.png")
    fireEvent.error(img)

    expect(screen.getByText("Không tải được ảnh")).toBeTruthy()
    expect(screen.queryByAltText("broken.png")).toBeNull()
  })

  it("chuẩn hóa audio/x-wav và đuôi .WAV về mimeType audio/wav khi presign", async () => {
    mockPresignMutateAsync.mockResolvedValueOnce({
      mediaId: "m-wav",
      uploadUrl: "https://s3/put-wav",
      publicUrl: "https://s3/pub.wav",
      previewUrl: "https://s3/get-wav",
      expiresInSeconds: 300,
    })
    mockConfirmMutateAsync.mockResolvedValueOnce({
      id: "m-wav",
      status: "confirmed",
      previewUrl: "https://s3/get-wav",
    })

    const { container } = renderPicker({ type: "audio" })
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const wavFile = new File(["riff"], "TRACK.WAV", { type: "audio/x-wav" })
    fireEvent.change(fileInput, { target: { files: [wavFile] } })

    await waitFor(() => {
      expect(mockPresignMutateAsync).toHaveBeenCalledWith({
        filename: "TRACK.WAV",
        mimeType: "audio/wav",
        type: "audio",
        size: wavFile.size,
      })
    })
  })

  it("nhận diện .png khi file.type rỗng và gửi mimeType image/png", async () => {
    mockPresignMutateAsync.mockResolvedValueOnce({
      mediaId: "m-empty-mime",
      uploadUrl: "https://s3/put-png",
      publicUrl: "https://s3/pub.png",
      previewUrl: "https://s3/get-png",
      expiresInSeconds: 300,
    })
    mockConfirmMutateAsync.mockResolvedValueOnce({
      id: "m-empty-mime",
      status: "confirmed",
      previewUrl: "https://s3/get-png",
    })

    const { container } = renderPicker({ type: "image" })
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const pngFile = new File(["pngbytes"], "Chart.PNG", { type: "" })
    fireEvent.change(fileInput, { target: { files: [pngFile] } })

    await waitFor(() => {
      expect(mockPresignMutateAsync).toHaveBeenCalledWith({
        filename: "Chart.PNG",
        mimeType: "image/png",
        type: "image",
        size: pngFile.size,
      })
    })
  })

  it("từ chối tệp không được hỗ trợ và hiển thị toast lỗi", async () => {
    const { container } = renderPicker({ type: "all" })
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const badFile = new File(["pdf"], "notes.pdf", { type: "application/pdf" })
    fireEvent.change(fileInput, { target: { files: [badFile] } })

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Vui lòng chọn tệp hình ảnh (PNG hoặc JPG/JPEG)"
      )
    })
    expect(mockPresignMutateAsync).not.toHaveBeenCalled()
  })

  it("dịch lỗi upload từ ApiError và TypeError sang tiếng Việt tự nhiên", async () => {
    mockPresignMutateAsync
      .mockRejectedValueOnce(new ApiError(400, "MEDIA_INVALID_FILE", "Invalid file"))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))

    const { container } = renderPicker({ type: "image" })
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(["pngdata"], "chart.png", { type: "image/png" })

    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(ERROR_CODE_VI_MAP.MEDIA_INVALID_FILE)
    })

    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(ERROR_CODE_VI_MAP.NETWORK_ERROR)
    })
  })

  it("hiển thị thông báo tiếng Việt khi mediaQuery bị lỗi TypeError thay vì raw Failed to fetch", () => {
    vi.mocked(useMediaQuery).mockReturnValue({
      isLoading: false,
      isError: true,
      error: new TypeError("Failed to fetch"),
      data: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMediaQuery>)

    renderPicker()

    expect(screen.getByText("Không tải được thư viện media")).toBeTruthy()
    expect(screen.getByText(ERROR_CODE_VI_MAP.NETWORK_ERROR)).toBeTruthy()
    expect(screen.queryByText(/Failed to fetch/)).toBeNull()
  })

  it("dùng nhãn tiếng Việt 'Tệp chưa đặt tên' khi tệp không có originalName", () => {
    vi.mocked(useMediaQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "m-noname",
            type: "image",
            url: "https://s3/noname.png",
            size: 512,
          },
        ],
      },
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMediaQuery>)

    renderPicker()

    expect(screen.getByText("Tệp chưa đặt tên")).toBeTruthy()
    expect(screen.queryByText("Untitled")).toBeNull()
  })
})
