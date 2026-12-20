import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { toast } from "sonner"
import ExamEnginePage from "./page"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { getAttemptRecoveryApi, getAttemptRevisionApi } from "@/lib/api/attempts"
import { clearAttemptSnapshot, loadAttemptSnapshot } from "@/features/exam-engine/lib/idb"
import { ApiError } from "@/lib/api/client"
import type { CandidateExam } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockSubmitMutateAsync = vi.fn()
let capturedAutosaveOptions: { onFatal?: () => void } | undefined

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "attempt-1" }),
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string
    children: React.ReactNode
  }) => <a href={href}>{children}</a>,
}))

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: () => <div data-testid="brand-logo" />,
}))

vi.mock("@/hooks/use-attempts", () => ({
  useSubmitAttemptMutation: () => ({
    mutateAsync: mockSubmitMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/lib/api/attempts", () => ({
  getAttemptRecoveryApi: vi.fn(),
  getAttemptRevisionApi: vi.fn(),
  getAttemptExamApi: vi.fn(),
  saveAttemptAnswersApi: vi.fn(),
}))

vi.mock("@/lib/api/anti-cheat", () => ({
  recordAntiCheatEventApi: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/features/exam-engine/lib/idb", () => ({
  loadAttemptSnapshot: vi.fn().mockResolvedValue(null),
  saveAttemptSnapshot: vi.fn().mockResolvedValue(undefined),
  clearAttemptSnapshot: vi.fn().mockResolvedValue(undefined),
  loadSpeakingUploadItems: vi.fn().mockResolvedValue([]),
  saveSpeakingUploadItem: vi.fn().mockResolvedValue(undefined),
  deleteSpeakingUploadItem: vi.fn().mockResolvedValue(undefined),
  listSpeakingChunkPrefixes: vi.fn().mockResolvedValue([]),
  loadSpeakingChunks: vi.fn().mockResolvedValue([]),
  deleteSpeakingChunks: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/features/exam-engine/hooks/use-autosave", () => ({
  useAutosave: (_attemptId: string | null, options?: { onFatal?: () => void }) => {
    capturedAutosaveOptions = options
    return { flush: vi.fn().mockResolvedValue(undefined) }
  },
}))

vi.mock("@/features/exam-engine/components/listening-section", () => ({
  ListeningSection: () => <div data-testid="listening-section" />,
}))

vi.mock("@/features/exam-engine/components/shared-listening-audio-bar", () => ({
  SharedListeningAudioBar: () => <div data-testid="shared-audio" />,
}))

vi.mock("@/features/exam-engine/components/reading-section", () => ({
  ReadingSection: () => <div data-testid="reading-section" />,
}))

vi.mock("@/features/exam-engine/components/writing-section", () => ({
  WritingSection: () => <div data-testid="writing-section" />,
}))

vi.mock("@/features/exam-engine/components/submit-review-dialog", () => ({
  SubmitReviewDialog: ({
    open,
    onConfirm,
  }: {
    open: boolean
    onConfirm: () => void
  }) =>
    open ? (
      <button type="button" onClick={onConfirm}>
        Xác nhận nộp
      </button>
    ) : null,
}))

const sampleExam: CandidateExam = {
  id: "exam-1",
  title: "Sample Exam",
  durationMinutes: 60,
  kind: "practice",
  sections: [
    {
      skill: "reading",
      part: 1,
      title: "Reading 1",
      questionGroups: [
        {
          id: "g1",
          groupType: "short_answer",
          instructions: "",
          config: {},
          questions: [{ id: "q1", questionNumber: 1, prompt: "Q1" }],
        },
      ],
    },
    {
      skill: "reading",
      part: 1,
      title: "Reading 1 Duplicate",
      questionGroups: [
        {
          id: "g2",
          groupType: "short_answer",
          instructions: "",
          config: {},
          questions: [{ id: "q2", questionNumber: 2, prompt: "Q2" }],
        },
      ],
    },
  ],
}

describe("ExamEnginePage (/exam/[attemptId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    capturedAutosaveOptions = undefined
    sessionStorage.clear()
    useExamSessionStore.getState().reset()
    vi.mocked(loadAttemptSnapshot).mockResolvedValue(null)
    vi.mocked(getAttemptRevisionApi).mockResolvedValue({
      revision: 1,
      status: "in_progress",
      remainingSeconds: 600,
    })
  })

  afterEach(() => {
    cleanup()
    useExamSessionStore.getState().reset()
  })

  it("F1-03: chuyển hướng sang /submitted khi recovery trả về status submitted", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "submitted",
      remainingSeconds: 0,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/exam/attempt-1/submitted")
    )
    expect(screen.queryByText("Không có dữ liệu đề thi.")).toBeNull()
    expect(
      screen.getByText(/Bài thi đã kết thúc\. Đang chuyển hướng sang trang kết quả/)
    ).toBeTruthy()
  })

  it("F1-03: chuyển hướng sang /submitted khi recovery trả về status expired", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "expired",
      remainingSeconds: 0,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/exam/attempt-1/submitted")
    )
    expect(screen.queryByText("Không có dữ liệu đề thi.")).toBeNull()
  })

  it("F1-22: xử lý EXAM_EXPIRED khi nộp bài giống EXAM_ALREADY_SUBMITTED (xoá IDB, finished, redirect) và render tab trùng skill+part không cảnh báo key", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {})

    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })
    mockSubmitMutateAsync.mockRejectedValue(
      new ApiError(400, "EXAM_EXPIRED", "Bài thi đã hết giờ")
    )

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    // Không có cảnh báo duplicate React key dù 2 section cùng skill + part
    const duplicateKeyWarnings = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(duplicateKeyWarnings).toHaveLength(0)

    // Bấm Nộp bài → xác nhận
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nộp" }))

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        "/student/results/attempt-1?justSubmitted=1"
      )
    )
    expect(clearAttemptSnapshot).toHaveBeenCalledWith("attempt-1")
    expect(useExamSessionStore.getState().phase).toBe("finished")
    expect(toast.error).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })

  it("F1-22: onFatal từ useAutosave vẫn submit/redirect được kể cả khi useAutosave đã đặt phase = submitting", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })
    mockSubmitMutateAsync.mockRejectedValue(
      new ApiError(400, "EXAM_EXPIRED", "Hết giờ")
    )

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    // Mô phỏng useAutosave đặt phase = "submitting" rồi gọi onFatal()
    await act(async () => {
      useExamSessionStore.getState().setPhase("submitting")
      capturedAutosaveOptions?.onFatal?.()
    })

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        "/student/results/attempt-1?justSubmitted=1"
      )
    )
    expect(useExamSessionStore.getState().phase).toBe("finished")
  })

  it("F1-22: render section trùng skill+part với id rỗng ('') không gây cảnh báo duplicate key", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    const emptyIdSectionsExam: CandidateExam = {
      ...sampleExam,
      sections: sampleExam.sections.map((sec) => ({
        ...sec,
        id: "",
      })),
    }

    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: emptyIdSectionsExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    const duplicateKeyWarnings = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === "string" && a.includes("same key"))
    )
    expect(duplicateKeyWarnings).toHaveLength(0)

    consoleErrorSpy.mockRestore()
  })

  it("F2-05: exitFullscreen() bị từ chối khi nộp bài / EXAM_EXPIRED sẽ log console.warn và vẫn chuyển hướng sạch sẽ", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const originalFullscreenEl = document.fullscreenElement
    const originalExitFullscreen = document.exitFullscreen
    const fsErr = new Error("fullscreen exit blocked")

    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      writable: true,
      value: document.documentElement,
    })
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      writable: true,
      value: vi.fn().mockRejectedValue(fsErr),
    })

    try {
      vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
        attemptId: "attempt-1",
        status: "in_progress",
        remainingSeconds: 600,
        answers: [],
        exam: sampleExam,
        revision: 1,
      })
      mockSubmitMutateAsync.mockRejectedValue(
        new ApiError(400, "EXAM_EXPIRED", "Hết giờ")
      )

      render(<ExamEnginePage />)

      await waitFor(() =>
        expect(screen.getByTestId("reading-section")).toBeTruthy()
      )

      fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận nộp" }))

      await waitFor(() =>
        expect(mockReplace).toHaveBeenCalledWith(
          "/student/results/attempt-1?justSubmitted=1"
        )
      )
      expect(warnSpy).toHaveBeenCalledWith(
        "[exam-terminal] exitFullscreen failed:",
        fsErr
      )
      expect(useExamSessionStore.getState().phase).toBe("finished")
    } finally {
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        writable: true,
        value: originalFullscreenEl,
      })
      Object.defineProperty(document, "exitFullscreen", {
        configurable: true,
        writable: true,
        value: originalExitFullscreen,
      })
      warnSpy.mockRestore()
    }
  })

  it("hỗ trợ phím tắt [ và ] để chuyển phần, bỏ qua khi focus trong input/textarea/select/contentEditable hoặc đang mở dialog nộp bài, và đảm bảo h1 -> h2", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    // Verify h1 (ExamHeader) -> h2 (sr-only section title) hierarchy
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sample Exam")
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Reading 1")
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

    // Pressing ] advances to section 1
    fireEvent.keyDown(window, { key: "]" })
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(1)
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Reading 1 Duplicate"
    )

    // Pressing [ goes back to section 0
    fireEvent.keyDown(window, { key: "[" })
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

    // Ignore when modifier key is pressed
    fireEvent.keyDown(window, { key: "]", ctrlKey: true })
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

    // Ignore inside INPUT, TEXTAREA, SELECT, and contentEditable
    const input = document.createElement("input")
    const textarea = document.createElement("textarea")
    const select = document.createElement("select")
    const editable = document.createElement("div")
    editable.setAttribute("contenteditable", "true")
    Object.defineProperty(editable, "isContentEditable", { value: true })
    document.body.append(input, textarea, select, editable)

    try {
      fireEvent.keyDown(input, { key: "]" })
      fireEvent.keyDown(textarea, { key: "]" })
      fireEvent.keyDown(select, { key: "]" })
      fireEvent.keyDown(editable, { key: "]" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)
    } finally {
      input.remove()
      textarea.remove()
      select.remove()
      editable.remove()
    }

    // Ignore when submit dialog is open
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
    fireEvent.keyDown(window, { key: "]" })
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)
  })

  it("bỏ qua phím tắt [ và ] trong [role='alertdialog'], SVGElement bên trong [role='dialog'], và phần tử con bên trong contenteditable='true' (nhưng vẫn chạy trong contenteditable='false')", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )
    expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

    const alertDialog = document.createElement("div")
    alertDialog.setAttribute("role", "alertdialog")
    const alertDialogBtn = document.createElement("button")
    alertDialog.appendChild(alertDialogBtn)

    const dialog = document.createElement("div")
    dialog.setAttribute("role", "dialog")
    const svgInsideDialog = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg"
    )
    dialog.appendChild(svgInsideDialog)

    const editableParent = document.createElement("div")
    editableParent.setAttribute("contenteditable", "true")
    const nestedSpan = document.createElement("span")
    nestedSpan.textContent = "nested"
    editableParent.appendChild(nestedSpan)

    const nonEditableInsideEditable = document.createElement("div")
    nonEditableInsideEditable.setAttribute("contenteditable", "false")
    const nonEditableChild = document.createElement("span")
    nonEditableInsideEditable.appendChild(nonEditableChild)
    editableParent.appendChild(nonEditableInsideEditable)

    document.body.append(alertDialog, dialog, editableParent)

    try {
      fireEvent.keyDown(alertDialogBtn, { key: "]" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

      fireEvent.keyDown(svgInsideDialog, { key: "]" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

      fireEvent.keyDown(nestedSpan, { key: "]" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)

      // contenteditable="false" inside contenteditable="true" is NOT editable
      fireEvent.keyDown(nonEditableChild, { key: "]" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(1)

      fireEvent.keyDown(nonEditableChild, { key: "[" })
      expect(useExamSessionStore.getState().activeSectionIndex).toBe(0)
    } finally {
      alertDialog.remove()
      dialog.remove()
      editableParent.remove()
    }
  })

  it("hiển thị ExamErrorState với nút 'Thử lại' và phục hồi thành công khi bấm Thử lại", async () => {
    vi.mocked(getAttemptRecoveryApi)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        attemptId: "attempt-1",
        status: "in_progress",
        remainingSeconds: 600,
        answers: [],
        exam: sampleExam,
        revision: 1,
      })

    render(<ExamEnginePage />)

    const retryBtn = await screen.findByRole("button", { name: "Thử lại" })
    expect(screen.getByText("Không thể mở bài thi")).toBeTruthy()
    expect(screen.getByText(/Không thể khôi phục bài làm/)).toBeTruthy()

    fireEvent.click(retryBtn)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )
    expect(getAttemptRecoveryApi).toHaveBeenCalledTimes(2)
  })

  it("nộp bài thủ công thành công: hiển thị toast, xóa IDB, redirect sang /student/results/attempt-1?justSubmitted=1", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })
    mockSubmitMutateAsync.mockResolvedValue({ attemptId: "attempt-1" })

    render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }))
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận nộp" }))

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        "/student/results/attempt-1?justSubmitted=1"
      )
    )
    expect(toast.success).toHaveBeenCalledWith("Đã nộp bài thi thành công!")
    expect(clearAttemptSnapshot).toHaveBeenCalledWith("attempt-1")
    expect(useExamSessionStore.getState().phase).toBe("finished")
  })

  it("gắn exam-theme-cream / exam-theme-dark và --exam-prose-size (S/M/L) lên [data-exam-overlay-root], không dùng CSS zoom", async () => {
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-1",
      status: "in_progress",
      remainingSeconds: 600,
      answers: [],
      exam: sampleExam,
      revision: 1,
    })

    const { container } = render(<ExamEnginePage />)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    const root = container.querySelector("[data-exam-overlay-root]") as HTMLElement
    const main = container.querySelector("main") as HTMLElement
    expect(root).toBeTruthy()
    expect(main.style.zoom).toBe("")
    expect(root.style.getPropertyValue("--exam-prose-size")).toBe("17px")

    act(() => {
      useExamSessionStore.getState().setUITheme("dark")
      useExamSessionStore.getState().setUIProseSize("l")
    })
    expect(root.className).toContain("exam-theme-dark")
    expect(root.style.getPropertyValue("--exam-prose-size")).toBe("21px")

    act(() => {
      useExamSessionStore.getState().setUITheme("cream")
      useExamSessionStore.getState().setUIProseSize("s")
    })
    expect(root.className).toContain("exam-theme-cream")
    expect(root.style.getPropertyValue("--exam-prose-size")).toBe("15px")
  })
})
