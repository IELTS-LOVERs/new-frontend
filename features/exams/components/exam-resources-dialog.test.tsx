import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { IExamPostSubmissionResources, RichDoc } from "@/lib/api/types"
import { ExamResourcesDialog } from "./exam-resources-dialog"

const mockMutateAsync = vi.fn()
const mockPresignMutateAsync = vi.fn()
const mockConfirmMutateAsync = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockFetch = vi.fn()

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/hooks/use-practice", () => ({
  useUpdateExamResourcesMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/hooks/use-media", () => ({
  usePresignMediaMutation: () => ({
    mutateAsync: mockPresignMutateAsync,
    isPending: false,
  }),
  useConfirmMediaMutation: () => ({
    mutateAsync: mockConfirmMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    ariaLabel,
    legacyText,
    value,
    onChange,
  }: {
    ariaLabel?: string
    legacyText?: string
    value?: RichDoc | null
    onChange?: (doc: RichDoc, plainText: string) => void
  }) => (
    <textarea
      data-testid="mock-rich-editor"
      data-has-doc={value ? "true" : "false"}
      aria-label={ariaLabel ?? "Rich text editor"}
      value={legacyText ?? ""}
      onChange={(e) =>
        onChange?.(
          {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: e.target.value }],
              },
            ],
          },
          e.target.value
        )
      }
    />
  ),
}))

vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: ({
    open,
    type,
    onSelect,
  }: {
    open: boolean
    type?: "audio" | "image" | "all"
    onSelect?: (asset: {
      id: string
      url: string
      type: "audio" | "image"
      originalName: string
    }) => void
  }) =>
    open ? (
      <div data-testid={`media-picker-${type}`}>
        <button
          type="button"
          onClick={() =>
            onSelect?.({
              id: type === "audio" ? "507f1f77bcf86cd7994390a1" : "507f1f77bcf86cd7994390b2",
              url: type === "audio" ? "https://cdn.example/word.mp3" : "https://cdn.example/word.png",
              type: type === "audio" ? "audio" : "image",
              originalName: type === "audio" ? "word.mp3" : "word.png",
            })
          }
        >
          Chọn media giả lập {type}
        </button>
      </div>
    ) : null,
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/components/ui/select", () => {
  const SelectTrigger = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectValue = () => null
  const SelectContent = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectGroup = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectItem = ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => <option value={value}>{children}</option>

  function extractTriggerProps(nodes: React.ReactNode): {
    id?: string
    "aria-label"?: string
  } {
    let found: { id?: string; "aria-label"?: string } = {}
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectTrigger) {
        found = {
          id: props.id as string | undefined,
          "aria-label": props["aria-label"] as string | undefined,
        }
      } else if (props.children) {
        const nested = extractTriggerProps(props.children as React.ReactNode)
        if (nested.id || nested["aria-label"]) found = nested
      }
    })
    return found
  }

  function renderItems(nodes: React.ReactNode): React.ReactNode[] {
    const out: React.ReactNode[] = []
    React.Children.forEach(nodes, (child, idx) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectItem) {
        out.push(
          <option key={(props.value as string) ?? idx} value={props.value as string}>
            {props.children as React.ReactNode}
          </option>
        )
      } else if (props.children) {
        out.push(...renderItems(props.children as React.ReactNode))
      }
    })
    return out
  }

  return {
    Select: ({
      value,
      onValueChange,
      children,
    }: {
      value?: string
      onValueChange?: (val: string) => void
      children: React.ReactNode
    }) => {
      const trigger = extractTriggerProps(children)
      return (
        <select
          id={trigger.id}
          aria-label={trigger["aria-label"]}
          value={value ?? ""}
          onChange={(e) => onValueChange?.(e.target.value)}
        >
          {renderItems(children)}
        </select>
      )
    },
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectItem,
  }
})

describe("ExamResourcesDialog & VocabularyCardDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockResolvedValue({ id: "exam-1", message: "ok" })
    mockPresignMutateAsync.mockResolvedValue({
      mediaId: "507f1f77bcf86cd7994390d1",
      uploadUrl: "https://storage.example/upload",
      publicUrl: "https://storage.example/doc.pdf",
      previewUrl: "https://storage.example/preview.pdf",
      expiresInSeconds: 300,
    })
    mockConfirmMutateAsync.mockResolvedValue({
      id: "507f1f77bcf86cd7994390d1",
      status: "confirmed",
      previewUrl: "https://storage.example/preview.pdf",
    })
    mockFetch.mockResolvedValue({ ok: true, status: 200 })
    vi.stubGlobal("fetch", mockFetch)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("preserves vocabularyItems[]._id and all locked VocabularyCard fields on save", async () => {
    const initialResources: IExamPostSubmissionResources = {
      solutionNotes: "Ghi chú cũ",
      solutionNotesDoc: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Ghi chú cũ" }] }],
      },
      vocabularyItems: [
        {
          _id: "507f1f77bcf86cd799439055",
          word: "mitigate",
          phonetic: "/ˈmɪtɪɡeɪt/",
          partOfSpeech: "verb",
          meaning: "làm giảm nhẹ",
          meaningEn: "make less severe",
          contextSentence: "Policies to mitigate climate change.",
          examples: ["We must mitigate the risks."],
          synonyms: ["alleviate", "reduce"],
          antonyms: ["aggravate"],
          audioMediaId: "507f1f77bcf86cd7994390a1",
          imageMediaId: "507f1f77bcf86cd7994390b2",
        },
      ],
    }

    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        resources={initialResources}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledTimes(1)
    })

    expect(mockMutateAsync).toHaveBeenCalledWith({
      examId: "exam-1",
      payload: expect.objectContaining({
        solutionNotes: "Ghi chú cũ",
        solutionNotesDoc: initialResources.solutionNotesDoc,
        vocabularyItems: [
          expect.objectContaining({
            _id: "507f1f77bcf86cd799439055",
            word: "mitigate",
            phonetic: "/ˈmɪtɪɡeɪt/",
            partOfSpeech: "verb",
            meaning: "làm giảm nhẹ",
            meaningEn: "make less severe",
            contextSentence: "Policies to mitigate climate change.",
            examples: ["We must mitigate the risks."],
            synonyms: ["alleviate", "reduce"],
            antonyms: ["aggravate"],
            audioMediaId: "507f1f77bcf86cd7994390a1",
            imageMediaId: "507f1f77bcf86cd7994390b2",
          }),
        ],
      }),
    })
  })

  it("saves rich solutionNotesDoc and supports NEXT_PUBLIC_RICH_EDITOR=false fallback", async () => {
    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
      />
    )

    const richNotes = screen.getByLabelText("Ghi chú & Lời giải thích tổng quát")
    expect(richNotes.getAttribute("data-testid")).toBe("mock-rich-editor")

    fireEvent.change(richNotes, { target: { value: "Phân tích bẫy Listening" } })
    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        payload: expect.objectContaining({
          solutionNotes: "Phân tích bẫy Listening",
          solutionNotesDoc: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Phân tích bẫy Listening" }],
              },
            ],
          },
        }),
      })
    })

    cleanup()
    vi.stubEnv("NEXT_PUBLIC_RICH_EDITOR", "false")

    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
      />
    )

    const fallbackTextarea = screen.getByLabelText("Ghi chú & Lời giải thích tổng quát")
    expect(fallbackTextarea.getAttribute("data-testid")).toBeNull()
  })

  it("uploads PDF/DOCX document via presign -> PUT -> confirm into solutionDocumentMediaId and allows clearing", async () => {
    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
      />
    )

    const fileInput = screen.getByLabelText("Tải tài liệu PDF hoặc DOCX") as HTMLInputElement
    const pdfFile = new File(["%PDF-1.4 sample"], "answer-key.pdf", {
      type: "application/pdf",
    })

    fireEvent.change(fileInput, { target: { files: [pdfFile] } })

    await waitFor(() => {
      expect(mockPresignMutateAsync).toHaveBeenCalledWith({
        filename: "answer-key.pdf",
        mimeType: "application/pdf",
        type: "document",
        size: pdfFile.size,
      })
    })

    expect(mockFetch).toHaveBeenCalledWith(
      "https://storage.example/upload",
      expect.objectContaining({
        method: "PUT",
        headers: { "Content-Type": "application/pdf" },
      })
    )
    expect(mockConfirmMutateAsync).toHaveBeenCalledWith("507f1f77bcf86cd7994390d1")

    expect(screen.getByText(/answer-key\.pdf/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        payload: expect.objectContaining({
          solutionDocumentMediaId: "507f1f77bcf86cd7994390d1",
        }),
      })
    })

    // Clearing document sets solutionDocumentMediaId to null
    fireEvent.click(screen.getByRole("button", { name: "Xóa tài liệu đính kèm" }))
    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenLastCalledWith({
        examId: "exam-1",
        payload: expect.objectContaining({
          solutionDocumentMediaId: null,
        }),
      })
    })
  })

  it("edits full VocabularyCard fields via VocabularyCardDialog while preserving _id", async () => {
    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        resources={{
          vocabularyItems: [
            {
              _id: "507f1f77bcf86cd799439077",
              word: "resilient",
              meaning: "kiên cường",
            },
          ],
        }}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Chi tiết thẻ từ vựng 1" }))

    fireEvent.change(screen.getByLabelText("Từ loại"), {
      target: { value: "adjective" },
    })
    fireEvent.change(screen.getByLabelText("Định nghĩa tiếng Anh"), {
      target: { value: "able to recover quickly" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Thêm ví dụ" }))
    fireEvent.change(screen.getByLabelText("Ví dụ 1"), {
      target: { value: "Coastal cities must be resilient." },
    })
    fireEvent.change(screen.getByLabelText("Thêm từ đồng nghĩa"), {
      target: { value: "tough" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Thêm đồng nghĩa" }))
    fireEvent.change(screen.getByLabelText("Thêm từ trái nghĩa"), {
      target: { value: "fragile" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Thêm trái nghĩa" }))

    fireEvent.click(screen.getByRole("button", { name: "Chọn audio phát âm" }))
    fireEvent.click(screen.getByRole("button", { name: "Chọn media giả lập audio" }))

    fireEvent.click(screen.getByRole("button", { name: "Chọn ảnh minh họa" }))
    fireEvent.click(screen.getByRole("button", { name: "Chọn media giả lập image" }))

    fireEvent.click(screen.getByRole("button", { name: "Lưu thẻ từ vựng" }))

    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        payload: expect.objectContaining({
          vocabularyItems: [
            expect.objectContaining({
              _id: "507f1f77bcf86cd799439077",
              word: "resilient",
              partOfSpeech: "adjective",
              meaning: "kiên cường",
              meaningEn: "able to recover quickly",
              examples: ["Coastal cities must be resilient."],
              synonyms: ["tough"],
              antonyms: ["fragile"],
              audioMediaId: "507f1f77bcf86cd7994390a1",
              imageMediaId: "507f1f77bcf86cd7994390b2",
            }),
          ],
        }),
      })
    })
  })

  it("shows validation error on invalid document type and enforces VocabularyCardDialog caps (examples <= 5, validation)", async () => {
    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        resources={{
          vocabularyItems: [
            {
              _id: "507f1f77bcf86cd799439077",
              word: "resilient",
              meaning: "kiên cường",
              examples: ["Ex 1", "Ex 2", "Ex 3", "Ex 4", "Ex 5"],
            },
          ],
        }}
      />
    )

    const fileInput = screen.getByLabelText("Tải tài liệu PDF hoặc DOCX") as HTMLInputElement
    const badFile = new File(["plain text"], "notes.txt", { type: "text/plain" })
    fireEvent.change(fileInput, { target: { files: [badFile] } })

    expect(
      screen.getByText("Chỉ hỗ trợ tệp tài liệu định dạng PDF (.pdf) hoặc Word (.docx).")
    ).toBeTruthy()
    expect(mockPresignMutateAsync).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Chi tiết thẻ từ vựng 1" }))

    const addExampleBtn = screen.getByRole("button", { name: "Thêm ví dụ" }) as HTMLButtonElement
    expect(addExampleBtn.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText(/Từ vựng \*/i), {
      target: { value: "   " },
    })
    fireEvent.click(screen.getByRole("button", { name: "Lưu thẻ từ vựng" }))
    expect(screen.getByText("Vui lòng nhập từ vựng.")).toBeTruthy()
  })

  it("maps onSuccess vocabularyItems audioUrl/imageUrl and _id accurately when blank rows precede valid rows", async () => {
    const onSuccess = vi.fn()
    render(
      <ExamResourcesDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        resources={{
          vocabularyItems: [
            {
              word: "",
              meaning: "",
            },
            {
              _id: "507f1f77bcf86cd799439088",
              word: "coherent",
              meaning: "mạch lạc",
              audioMediaId: "507f1f77bcf86cd7994390a1",
              audioUrl: "https://cdn.example/coherent.mp3",
              imageMediaId: "507f1f77bcf86cd7994390b2",
              imageUrl: "https://cdn.example/coherent.png",
            },
          ],
        }}
        onSuccess={onSuccess}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Lưu học liệu" }))

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1)
    })

    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        vocabularyItems: [
          expect.objectContaining({
            _id: "507f1f77bcf86cd799439088",
            word: "coherent",
            meaning: "mạch lạc",
            audioUrl: "https://cdn.example/coherent.mp3",
            imageUrl: "https://cdn.example/coherent.png",
          }),
        ],
      })
    )
  })
})
