import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentClassesPage from "./page"

const mockUseClassesQuery = vi.fn()
const mockMutateAsync = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: () => ["", vi.fn()],
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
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

describe("StudentClassesPage JoinClassDialog wiring", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("opens shared JoinClassDialog from PageHeader trigger and submits join code", async () => {
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [
        {
          id: "cls-1",
          name: "IELTS 6.5",
          code: "FOUND1",
          studentsCount: 12,
          teacher: { id: "t-1", fullName: "Cô Lan" },
          assignmentsTotal: 4,
          assignmentsSubmitted: 2,
        },
      ],
      refetch: vi.fn(),
    })
    mockMutateAsync.mockResolvedValueOnce({
      classId: "cls-2",
      name: "IELTS 7.0",
      message: "ok",
    })

    render(<StudentClassesPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tham gia lớp học/i }))
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("Tham gia lớp học mới")).toBeTruthy()

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "INTER2" } })
    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("INTER2")
    })
  })

  it("opens shared JoinClassDialog from EmptyState trigger when no classes exist", () => {
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })

    render(<StudentClassesPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tham gia lớp ngay/i }))
    expect(screen.getByRole("dialog")).toBeTruthy()
  })
})
