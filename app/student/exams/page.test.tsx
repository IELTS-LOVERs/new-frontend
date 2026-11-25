import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentExamsPage from "./page"

const mockUseMyAssignmentsQuery = vi.fn()
const mockMutateAsync = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({
      defaultValue: def,
      withOptions: () => ({ defaultValue: def }),
    }),
  },
  useQueryState: () => ["todo", vi.fn()],
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: (...args: unknown[]) => mockUseMyAssignmentsQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useJoinClassMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/components/ui/dialog", () => {
  const DialogContext = React.createContext<{
    open: boolean
    onOpenChange?: (open: boolean) => void
  }>({ open: false })

  return {
    Dialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) => (
      <DialogContext.Provider value={{ open, onOpenChange }}>
        {children}
      </DialogContext.Provider>
    ),
    DialogTrigger: ({
      children,
    }: {
      asChild?: boolean
      children: React.ReactElement<{ onClick?: () => void }>
    }) => {
      const ctx = React.useContext(DialogContext)
      return React.cloneElement(children, {
        onClick: () => ctx.onOpenChange?.(true),
      })
    },
    DialogContent: ({ children }: { children: React.ReactNode }) => {
      const ctx = React.useContext(DialogContext)
      return ctx.open ? <div role="dialog">{children}</div> : null
    },
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  }
})

describe("StudentExamsPage JoinClassDialog wiring", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("opens shared JoinClassDialog with custom title/description and submits class code", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      classId: "cls-1",
      name: "Foundation",
      message: "ok",
    })

    render(<StudentExamsPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tham gia lớp học/i }))

    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("Nhập mã lớp học")).toBeTruthy()
    expect(
      screen.getByText("Mã 6 ký tự do giáo viên cung cấp (ví dụ: FOUND1).")
    ).toBeTruthy()

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "FOUND1" } })
    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("FOUND1")
    })
  })
})
