import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentProfilePage from "./page"

const mockMutateAsync = vi.fn()
const mockSetUser = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: () => ({
    user: {
      id: "stu-1",
      fullName: "Minh Anh",
      email: "minhanh@example.com",
      role: "student",
      targetBand: 7.0,
    },
    setUser: mockSetUser,
  }),
}))

vi.mock("@/hooks/use-auth", () => ({
  useMeQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      id: "stu-1",
      fullName: "Minh Anh",
      email: "minhanh@example.com",
      role: "student",
      targetBand: 7.0,
    },
    refetch: vi.fn(),
  }),
  useUpdateMeMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useChangePasswordMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: () => ({
    isLoading: false,
    isError: false,
    data: [],
    refetch: vi.fn(),
  }),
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

describe("StudentProfilePage JoinClassDialog wiring", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("opens shared JoinClassDialog with custom title/description and submits class code", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      classId: "cls-1",
      name: "Intermediate",
      message: "ok",
    })

    render(<StudentProfilePage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tham gia/i }))

    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("Tham gia lớp học")).toBeTruthy()
    expect(
      screen.getByText("Nhập mã lớp 6 ký tự do giáo viên cung cấp.")
    ).toBeTruthy()

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "INTER2" } })
    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("INTER2")
    })
  })
})
