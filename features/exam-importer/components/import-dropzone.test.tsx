import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ImportDropzone } from "./import-dropzone"

const mockPush = vi.fn()
const mockToastError = vi.fn()
const mockToastSuccess = vi.fn()
const mockCreateExamImportApi = vi.fn()
const mockUploadImportDocumentFile = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}))

vi.mock("@/features/ai-feedback/ai-quota-chip", () => ({
  AiQuotaChip: () => <span data-testid="ai-quota-chip">Không giới hạn lượt AI</span>,
}))

vi.mock("@/lib/api/exam-imports", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/exam-imports")>(
    "@/lib/api/exam-imports"
  )
  return {
    ...actual,
    createExamImportApi: (...args: unknown[]) => mockCreateExamImportApi(...args),
    uploadImportDocumentFile: (...args: unknown[]) =>
      mockUploadImportDocumentFile(...args),
  }
})

const SelectContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/select", () => {
  const SelectTrigger = ({
    children,
    id,
  }: {
    children?: React.ReactNode
    id?: string
  }) => <div data-testid={id}>{children}</div>
  const SelectValue = ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>
  const SelectContent = ({ children }: { children: React.ReactNode }) => {
    const ctx = React.useContext(SelectContext)
    return (
      <select
        aria-label="select-mock"
        value={ctx.value}
        onChange={(e) => ctx.onValueChange?.(e.target.value)}
      >
        {children}
      </select>
    )
  }
  const SelectGroup = ({ children }: { children: React.ReactNode }) => <>{children}</>
  const SelectItem = ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => <option value={value}>{children}</option>

  return {
    Select: ({
      value,
      onValueChange,
      children,
    }: {
      value?: string
      onValueChange?: (v: string) => void
      children: React.ReactNode
    }) => (
      <SelectContext.Provider value={{ value, onValueChange }}>
        <div>{children}</div>
      </SelectContext.Provider>
    ),
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectItem,
  }
})

const TabsContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string
    onValueChange?: (v: string) => void
    children: React.ReactNode
  }) => (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div>{children}</div>
    </TabsContext.Provider>
  ),
  TabsList: ({ children }: { children: React.ReactNode }) => (
    <div role="tablist">{children}</div>
  ),
  TabsTrigger: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return (
      <button
        type="button"
        role="tab"
        aria-selected={ctx.value === value}
        onClick={() => ctx.onValueChange?.(value)}
      >
        {children}
      </button>
    )
  },
  TabsContent: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return ctx.value === value ? <div>{children}</div> : null
  },
}))

function renderDropzone() {
  const qc = new QueryClient()
  return render(
    <QueryClientProvider client={qc}>
      <ImportDropzone />
    </QueryClientProvider>
  )
}

describe("ImportDropzone", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUploadImportDocumentFile.mockResolvedValue({
      mediaId: "507f1f77bcf86cd799439011",
      sourceType: "docx",
    })
    mockCreateExamImportApi.mockResolvedValue({
      id: "imp-new-1",
      status: "uploaded",
      aiJobId: "ai-1",
      quota: {
        tier: "STAFF",
        daily: { used: 0, limit: null },
        monthly: { used: 0, limit: null },
        resetAt: "2026-12-08T00:00:00.000Z",
      },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("rejects files larger than 20MB or unsupported extensions client-side", () => {
    renderDropzone()
    const input = screen.getByLabelText("Chọn tệp đề thi PDF hoặc DOCX")

    const badFile = new File(["hello"], "test.txt", { type: "text/plain" })
    fireEvent.change(input, { target: { files: [badFile] } })
    expect(mockToastError).toHaveBeenCalledWith(
      "Chỉ hỗ trợ tệp định dạng .pdf hoặc .docx."
    )

    mockToastError.mockClear()
    const bigPdf = new File(["x"], "huge.pdf", { type: "application/pdf" })
    Object.defineProperty(bigPdf, "size", { value: 21 * 1024 * 1024 })
    fireEvent.change(input, { target: { files: [bigPdf] } })
    expect(mockToastError).toHaveBeenCalledWith(
      "Dung lượng tệp vượt quá giới hạn tối đa 20MB."
    )
  })

  it("uploads valid docx file with hints and redirects to detail page", async () => {
    renderDropzone()
    const input = screen.getByLabelText("Chọn tệp đề thi PDF hoặc DOCX")
    const docx = new File(["PK"], "cam18.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    })

    fireEvent.change(input, { target: { files: [docx] } })
    expect(screen.getByText("cam18.docx")).toBeTruthy()

    const selects = screen.getAllByLabelText("select-mock")
    fireEvent.change(selects[0], { target: { value: "mock" } })
    fireEvent.change(selects[1], { target: { value: "reading" } })
    fireEvent.change(screen.getByLabelText("Tiêu đề gợi ý (tùy chọn)"), {
      target: { value: "Cambridge 18 Test 1" },
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Phân tích đề thi bằng AI/i }))
    })

    expect(mockUploadImportDocumentFile).toHaveBeenCalledWith(docx, expect.any(Function))
    expect(mockCreateExamImportApi).toHaveBeenCalledWith({
      mediaId: "507f1f77bcf86cd799439011",
      sourceType: "docx",
      hints: {
        kind: "mock",
        skill: "reading",
        title: "Cambridge 18 Test 1",
      },
    })
    expect(mockPush).toHaveBeenCalledWith("/teacher/materials/import/imp-new-1")
  })

  it("supports Dán văn bản mode and submits rawText", async () => {
    renderDropzone()
    fireEvent.click(screen.getByRole("tab", { name: /Dán văn bản/i }))

    const textarea = screen.getByLabelText("Nội dung đề thi")
    fireEvent.change(textarea, {
      target: { value: "Passage 1: Urban farming. Question 1: TRUE/FALSE/NOT GIVEN" },
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Phân tích đề thi bằng AI/i }))
    })

    expect(mockCreateExamImportApi).toHaveBeenCalledWith({
      sourceType: "text",
      rawText: "Passage 1: Urban farming. Question 1: TRUE/FALSE/NOT GIVEN",
      hints: { kind: "practice" },
    })
    expect(mockPush).toHaveBeenCalledWith("/teacher/materials/import/imp-new-1")
  })
})
