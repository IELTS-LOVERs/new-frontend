import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { ExamCurriculumDialog } from "./exam-curriculum-dialog"

const mockMutateAsync = vi.fn()
const mockUseCollectionTreeQuery = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/hooks/use-practice", () => ({
  useUpdateExamCurriculumMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/hooks/use-collections", () => ({
  useCollectionTreeQuery: (...args: unknown[]) => mockUseCollectionTreeQuery(...args),
}))

const TREE_WITH_CAM_18 = [
  {
    _id: "root-1",
    name: "Cambridge",
    orderIndex: 0,
    examCount: 2,
    directExamCount: 0,
    readingCount: 2,
    listeningCount: 0,
    writingCount: 0,
    children: [
      {
        _id: "child-1",
        name: "Cam 18",
        parentId: "root-1",
        orderIndex: 0,
        examCount: 2,
        readingCount: 2,
        listeningCount: 0,
        writingCount: 0,
      },
    ],
  },
]

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

describe("ExamCurriculumDialog (real Radix Select)", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockResolvedValue({})
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    const logged = [
      ...errorSpy.mock.calls.flat().map(String),
      ...warnSpy.mock.calls.flat().map(String),
    ].join("\n")
    expect(logged).not.toMatch(/\b(controlled|uncontrolled)\b/i)
    errorSpy.mockRestore()
    warnSpy.mockRestore()
    cleanup()
  })

  it("preserves canonicalized 'Cam 18' without resetting to '__none__' when tree resolves asynchronously with case/whitespace variant", async () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: undefined })

    const { rerender } = render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-async"
        curriculum={{ collectionName: " cam 18 ", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    expect(
      screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i }).textContent
    ).toContain("cam 18 (Chưa có trong cây bộ đề)")

    mockUseCollectionTreeQuery.mockReturnValue({ data: TREE_WITH_CAM_18 })

    rerender(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-async"
        curriculum={{ collectionName: " cam 18 ", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    const combobox = screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i })
    expect(combobox.textContent).toContain("Cam 18")
    expect(combobox.textContent).not.toContain("-- Chưa phân nhóm bộ đề --")

    fireEvent.click(screen.getByRole("button", { name: "Lưu cài đặt" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "ex-async",
        payload: {
          collectionName: "Cam 18",
          testNumber: 1,
          part: 1,
          orderIndex: 0,
        },
      })
    })
  })

  it("allows manually selecting '-- Chưa phân nhóm bộ đề --' to clear collectionName to null", async () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: TREE_WITH_CAM_18 })

    render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-clear"
        curriculum={{ collectionName: " cam 18 ", testNumber: 2, part: 3, orderIndex: 1 }}
      />
    )

    const combobox = screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i })
    expect(combobox.textContent).toContain("Cam 18")

    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    const noneOption = screen.getByRole("option", { name: "-- Chưa phân nhóm bộ đề --" })
    fireEvent.click(noneOption)

    expect(
      screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i }).textContent
    ).toContain("-- Chưa phân nhóm bộ đề --")

    fireEvent.click(screen.getByRole("button", { name: "Lưu cài đặt" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "ex-clear",
        payload: {
          collectionName: null,
          testNumber: 2,
          part: 3,
          orderIndex: 1,
        },
      })
    })
  })

  it("keeps manual '-- Chưa phân nhóm bộ đề --' selection when user edits before async tree resolves", async () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: undefined })

    const { rerender } = render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-user-first"
        curriculum={{ collectionName: " cam 18 ", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    const combobox = screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i })
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "-- Chưa phân nhóm bộ đề --" }))

    expect(
      screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i }).textContent
    ).toContain("-- Chưa phân nhóm bộ đề --")

    mockUseCollectionTreeQuery.mockReturnValue({ data: TREE_WITH_CAM_18 })

    rerender(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-user-first"
        curriculum={{ collectionName: " cam 18 ", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    expect(
      screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i }).textContent
    ).toContain("-- Chưa phân nhóm bộ đề --")

    fireEvent.click(screen.getByRole("button", { name: "Lưu cài đặt" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "ex-user-first",
        payload: {
          collectionName: null,
          testNumber: 1,
          part: 1,
          orderIndex: 0,
        },
      })
    })
  })

  it("preserves genuinely unlisted collectionName when tree resolves to empty array []", async () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: undefined })

    const { rerender } = render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-unlisted"
        curriculum={{ collectionName: "Collins Reading", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    mockUseCollectionTreeQuery.mockReturnValue({ data: [] })

    rerender(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="ex-unlisted"
        curriculum={{ collectionName: "Collins Reading", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    expect(
      screen.getByRole("combobox", { name: /Thuộc bộ đề thi nào/i }).textContent
    ).toContain("Collins Reading (Chưa có trong cây bộ đề)")

    fireEvent.click(screen.getByRole("button", { name: "Lưu cài đặt" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "ex-unlisted",
        payload: {
          collectionName: "Collins Reading",
          testNumber: 1,
          part: 1,
          orderIndex: 0,
        },
      })
    })
  })
})
