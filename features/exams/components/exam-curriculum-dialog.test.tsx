import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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
  const SelectLabel = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectItem = ({
    value,
    disabled,
    children,
  }: {
    value: string
    disabled?: boolean
    children: React.ReactNode
  }) => (
    <option value={value} disabled={disabled}>
      {children}
    </option>
  )

  function extractTriggerProps(nodes: React.ReactNode): {
    id?: string
    "aria-label"?: string
    disabled?: boolean
  } {
    let found: { id?: string; "aria-label"?: string; disabled?: boolean } = {}
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectTrigger) {
        found = {
          id: props.id as string | undefined,
          "aria-label": props["aria-label"] as string | undefined,
          disabled: props.disabled as boolean | undefined,
        }
      } else if (props.children) {
        const nested = extractTriggerProps(props.children as React.ReactNode)
        if (nested.id || nested["aria-label"] || nested.disabled !== undefined) {
          found = nested
        }
      }
    })
    return found
  }

  function renderSelectChildren(nodes: React.ReactNode): React.ReactNode[] {
    const out: React.ReactNode[] = []
    React.Children.forEach(nodes, (child, idx) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectItem) {
        out.push(
          <option
            key={(props.value as string) ?? idx}
            value={props.value as string}
            disabled={Boolean(props.disabled)}
          >
            {props.children as React.ReactNode}
          </option>
        )
      } else if (child.type === SelectGroup) {
        let groupLabel: string | undefined
        const groupOptions: React.ReactNode[] = []
        React.Children.forEach(props.children as React.ReactNode, (gChild, gIdx) => {
          if (!React.isValidElement(gChild)) return
          const gProps = gChild.props as Record<string, unknown>
          if (gChild.type === SelectLabel) {
            groupLabel = String(gProps.children ?? "")
          } else if (gChild.type === SelectItem) {
            groupOptions.push(
              <option
                key={(gProps.value as string) ?? gIdx}
                value={gProps.value as string}
                disabled={Boolean(gProps.disabled)}
              >
                {gProps.children as React.ReactNode}
              </option>
            )
          }
        })
        if (groupLabel) {
          out.push(
            <optgroup key={`group-${idx}`} label={groupLabel}>
              {groupOptions}
            </optgroup>
          )
        } else {
          out.push(...groupOptions)
        }
      } else if (props.children) {
        out.push(...renderSelectChildren(props.children as React.ReactNode))
      }
    })
    return out
  }

  return {
    Select: ({
      value,
      onValueChange,
      disabled,
      children,
    }: {
      value?: string
      onValueChange?: (val: string) => void
      disabled?: boolean
      children: React.ReactNode
    }) => {
      const trigger = extractTriggerProps(children)
      return (
        <select
          id={trigger.id}
          aria-label={trigger["aria-label"]}
          disabled={disabled ?? trigger.disabled}
          value={value ?? ""}
          onChange={(e) => onValueChange?.(e.target.value)}
        >
          {renderSelectChildren(children)}
        </select>
      )
    },
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectLabel,
    SelectItem,
  }
})

vi.mock("@/hooks/use-practice", () => ({
  useUpdateExamCurriculumMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/hooks/use-collections", () => ({
  useCollectionTreeQuery: (...args: unknown[]) => mockUseCollectionTreeQuery(...args),
}))

describe("ExamCurriculumDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockResolvedValue({})
    mockUseCollectionTreeQuery.mockReturnValue({
      data: [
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
      ],
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị tiêu đề 'Xếp vị trí vào Bộ đề (Metadata)' và liên kết Quản lý cây bộ đề", () => {
    render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        examTitle="Reading Test 1"
      />
    )

    expect(
      screen.getByRole("heading", { name: "Xếp vị trí vào Bộ đề (Metadata)" })
    ).toBeTruthy()
    expect(screen.getByText(/Reading Test 1/)).toBeTruthy()
    const collectionsLink = screen.getByRole("link", {
      name: "Quản lý cây bộ đề",
    })
    expect(collectionsLink.getAttribute("href")).toBe(
      "/teacher/materials/exams?tab=collections"
    )
  })

  it("giữ nguyên curriculum.collectionName cũ không có trong cây bộ đề khi mở dialog", () => {
    render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
        curriculum={{ collectionName: "Collins Reading", testNumber: 3, part: 2, orderIndex: 4 }}
      />
    )

    const select = screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement
    expect(select.value).toBe("Collins Reading")
    expect(
      screen.getByRole("option", { name: "Collins Reading (Chưa có trong cây bộ đề)" })
    ).toBeTruthy()
  })

  it("hiển thị gợi ý khi cây bộ đề trống", () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: [] })

    render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-1"
      />
    )

    expect(screen.getByText(/Chưa có bộ đề nào trong cây thư mục/)).toBeTruthy()
  })

  it("gửi mutation với dữ liệu hợp lệ, hiện toast và gọi onSuccess", async () => {
    const onOpenChange = vi.fn()
    const onSuccess = vi.fn()

    render(
      <ExamCurriculumDialog
        open
        onOpenChange={onOpenChange}
        examId="exam-1"
        onSuccess={onSuccess}
      />
    )

    fireEvent.change(screen.getByLabelText("Thuộc bộ đề thi nào"), {
      target: { value: "Cam 18" },
    })
    fireEvent.change(screen.getByLabelText("Test số"), {
      target: { value: "2" },
    })
    fireEvent.change(screen.getByLabelText("Part / Passage"), {
      target: { value: "3" },
    })
    fireEvent.change(screen.getByLabelText("Thứ tự hiển thị"), {
      target: { value: "5" },
    })

    fireEvent.click(screen.getByRole("button", { name: "Lưu cài đặt" }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        payload: {
          collectionName: "Cam 18",
          testNumber: 2,
          part: 3,
          orderIndex: 5,
        },
      })
    })
    expect(mockToastSuccess).toHaveBeenCalledWith("Cập nhật thông tin bộ đề thành công!")
    expect(onSuccess).toHaveBeenCalledWith({
      collectionName: "Cam 18",
      testNumber: 2,
      part: 3,
      orderIndex: 5,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("chuẩn hoá khớp chữ hoa/thường và khoảng trắng đầu/cuối với option trong cây bộ đề", () => {
    mockUseCollectionTreeQuery.mockReturnValue({
      data: [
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
              name: "Cambridge 18",
              parentId: "root-1",
              orderIndex: 0,
              examCount: 2,
              readingCount: 2,
              listeningCount: 0,
              writingCount: 0,
            },
          ],
        },
      ],
    })

    const { rerender } = render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-case"
        curriculum={{ collectionName: "cambridge 18", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    expect((screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement).value).toBe(
      "Cambridge 18"
    )
    expect(screen.queryByRole("option", { name: /Chưa có trong cây bộ đề/i })).toBeNull()

    rerender(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-ws"
        curriculum={{ collectionName: " Cambridge 18 ", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    expect((screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement).value).toBe(
      "Cambridge 18"
    )
  })

  it("giữ nguyên lựa chọn khi curriculum.collectionName trùng tên nút gốc có con (chỉ render optgroup)", () => {
    render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-root"
        curriculum={{ collectionName: "Cambridge", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    const select = screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement
    expect(select.value).toBe("Cambridge")
    expect(
      screen.getByRole("option", { name: "Cambridge (Chưa có trong cây bộ đề)" })
    ).toBeTruthy()
  })

  it("tự chuẩn hoá khi cây bộ đề tải xong sau lúc mở nhưng không ghi đè lựa chọn người dùng", () => {
    mockUseCollectionTreeQuery.mockReturnValue({ data: undefined })

    const { rerender } = render(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-async"
        curriculum={{ collectionName: "cam 18", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    const select = screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement
    expect(select.value).toBe("cam 18")

    mockUseCollectionTreeQuery.mockReturnValue({
      data: [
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
      ],
    })

    rerender(
      <ExamCurriculumDialog
        open
        onOpenChange={vi.fn()}
        examId="exam-async"
        curriculum={{ collectionName: "cam 18", testNumber: 1, part: 1, orderIndex: 0 }}
      />
    )

    const updatedSelect = screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement
    expect(updatedSelect.value).toBe("Cam 18")

    // Nếu người dùng tự đổi thành rỗng trước/sau khi cây tải xong, không bị ghi đè
    fireEvent.change(updatedSelect, { target: { value: "__none__" } })
    expect(
      (screen.getByLabelText("Thuộc bộ đề thi nào") as HTMLSelectElement).value
    ).toBe("__none__")
  })
})
