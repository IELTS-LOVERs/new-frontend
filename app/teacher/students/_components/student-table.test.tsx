import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { RegisteredStudent } from "@/lib/api/users"
import { StudentTable } from "./student-table"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const sampleStudent: RegisteredStudent = {
  id: "st-1",
  email: "hv@example.com",
  fullName: "Nguyễn Văn A",
  role: "student",
  status: "active",
  accountTier: "free",
  phone: "0901234567",
  parentPhone: "0987654321",
  classes: [{ id: "cls-1", name: "IELTS 6.5", code: "C1" }],
  warningCount: 1,
  createdAt: "2026-10-01T00:00:00Z",
}

const baseProps = {
  students: [sampleStudent],
  selectedIds: new Set<string>(),
  selectedOnPageCount: 0,
  allSelected: false,
  onToggleAll: vi.fn(),
  onToggleOne: vi.fn(),
  onCopyEmail: vi.fn(),
  onQuickApprove: vi.fn(),
  onToggleTier: vi.fn(),
  onToggleSuspend: vi.fn(),
  onOpenReject: vi.fn(),
  onOpenWarnings: vi.fn(),
  onOpenDelete: vi.fn(),
  onOpenTracking: vi.fn(),
  isApproving: false,
  isUpdatingTier: false,
  isUpdatingStatus: false,
  page: 1,
  totalPages: 1,
  totalCount: 1,
  onPageChange: vi.fn(),
}

afterEach(() => {
  cleanup()
})

describe("StudentTable", () => {
  it("hides student phone and parentPhone completely when readOnly is true (grader)", () => {
    render(<StudentTable {...baseProps} readOnly />)

    expect(screen.getByText("Nguyễn Văn A")).toBeTruthy()
    expect(screen.queryByText(/0901234567/)).toBeNull()
    expect(screen.queryByText(/0987654321/)).toBeNull()
    expect(screen.queryByText(/PH:/)).toBeNull()
    expect(screen.queryByText("Chưa có số điện thoại")).toBeNull()
  })

  it("displays student phone and parentPhone when readOnly is false (full teacher/admin)", () => {
    render(<StudentTable {...baseProps} readOnly={false} />)

    expect(screen.getByText(/0901234567/)).toBeTruthy()
    expect(screen.getByText(/PH: 0987654321/)).toBeTruthy()
  })
})
