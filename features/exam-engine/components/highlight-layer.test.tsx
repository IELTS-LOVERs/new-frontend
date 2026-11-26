import * as React from "react"
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import {
  HighlightControls,
  HighlightLayer,
  SelectableHighlightedText,
} from "./highlight-layer"
import { GroupRenderer } from "./group-renderer"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import type { ExamHighlightItem } from "@/features/exam-engine/lib/highlight"

function selectRange(node: Node, start: number, end: number) {
  const range = document.createRange()
  range.setStart(node, start)
  range.setEnd(node, end)
  const selection = window.getSelection()
  if (!selection) throw new Error("jsdom không hỗ trợ Selection")
  selection.removeAllRanges()
  selection.addRange(range)
}

const PASSAGE = "usually good. usually bad."

function renderPassage() {
  render(
    <HighlightLayer sectionIndex={0}>
      <HighlightControls />
      <SelectableHighlightedText targetId="passage" text={PASSAGE} />
    </HighlightLayer>
  )
  const target = document.querySelector(
    '[data-hl-target="passage"]'
  ) as HTMLElement
  return target
}

function ControlledPassage() {
  const [items, setItems] = React.useState<ExamHighlightItem[]>([])
  return (
    <HighlightLayer sectionIndex={0} items={items} onItemsChange={setItems}>
      <HighlightControls />
      <SelectableHighlightedText targetId="passage" text={PASSAGE} />
    </HighlightLayer>
  )
}

describe("HighlightLayer + SelectableHighlightedText", () => {
  it("chỉ highlight đúng vùng bôi đen, không lan sang từ trùng", () => {
    const target = renderPassage()
    // Bôi đen từ "usually" thứ hai (index 14..21).
    const textNode = target.firstChild as Text
    selectRange(textNode, 14, 21)
    fireEvent.mouseUp(target)

    fireEvent.click(screen.getByRole("button", { name: /Đánh dấu/ }))

    const marks = target.querySelectorAll("mark")
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toContain("usually")
    expect(target.textContent).toContain(PASSAGE)
    // Từ "usually" đầu tiên vẫn là văn bản thường.
    expect(target.textContent?.startsWith("usually good.")).toBe(true)
  })

  it("highlight được nhiều đoạn văn bản khác nhau đồng thời (multi-highlight trong controlled mode)", () => {
    render(<ControlledPassage />)
    const target = document.querySelector('[data-hl-target="passage"]') as HTMLElement

    // Highlight 1: "usually" đầu tiên (0..7)
    const node1 = target.firstChild as Text
    selectRange(node1, 0, 7)
    fireEvent.mouseUp(target)
    fireEvent.click(screen.getByRole("button", { name: /Đánh dấu/ }))

    let marks = target.querySelectorAll("mark")
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toContain("usually")

    // Sau khi highlight 1, target có: <mark>usually</mark> và text node " good. usually bad."
    // Highlight 2: "bad" ở cuối (index 15..18 trong text node thứ hai: " good. usually bad.")
    const secondTextNode = target.childNodes[1] as Text
    selectRange(secondTextNode, 15, 18)
    fireEvent.mouseUp(target)
    fireEvent.click(screen.getByRole("button", { name: /Đánh dấu/ }))

    marks = target.querySelectorAll("mark")
    // CẢ 2 ĐOẠN ĐỀU ĐƯỢC HIGHLIGHT ĐỒNG THỜI
    expect(marks).toHaveLength(2)
    expect(marks[0].textContent).toContain("usually")
    expect(marks[1].textContent).toContain("bad")
  })

  it("cho phép thêm, sửa và xoá ghi chú gắn với highlight", () => {
    const target = renderPassage()
    const textNode = target.firstChild as Text
    selectRange(textNode, 14, 21)
    fireEvent.mouseUp(target)
    fireEvent.click(screen.getByRole("button", { name: /Đánh dấu/ }))

    const mark = target.querySelector("mark") as HTMLElement
    expect(mark).toBeTruthy()

    // Bấm vào highlight → mở editor.
    fireEvent.click(mark)
    expect(screen.getAllByText("Ghi chú").length).toBeGreaterThan(0)

    const textarea = screen.getByPlaceholderText("Nhập ghi chú của bạn...")
    fireEvent.change(textarea, { target: { value: "Từ này quan trọng" } })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    expect(mark.getAttribute("title")).toBe("Ghi chú: Từ này quan trọng")
    // Badge Note dùng CSS ::after (.exam-highlight-note), không chèn text node vào DOM
    expect(mark.className).toContain("exam-highlight-note")
    expect(mark.textContent).not.toContain("Note")
    expect(target.textContent).toBe(PASSAGE)

    // Mở lại → xoá highlight.
    fireEvent.click(mark)
    fireEvent.click(screen.getByRole("button", { name: "Xóa highlight" }))
    expect(target.querySelectorAll("mark")).toHaveLength(0)
    expect(target.textContent).toBe(PASSAGE)
  })

  it("mở tab/drawer danh sách ghi chú và hiển thị thông tin đầy đủ", () => {
    render(<ControlledPassage />)
    const target = document.querySelector('[data-hl-target="passage"]') as HTMLElement

    // Tạo ghi chú
    const textNode = target.firstChild as Text
    selectRange(textNode, 0, 7)
    fireEvent.mouseUp(target)
    const popover = document.querySelector("[data-hl-popover]") as HTMLElement
    fireEvent.click(within(popover).getByRole("button", { name: /^Ghi chú$/ }))

    const textarea = screen.getByPlaceholderText("Nhập ghi chú của bạn...")
    fireEvent.change(textarea, { target: { value: "Ghi chú số 1" } })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    // Nút Ghi chú trong HighlightControls hiển thị badge 1
    const notesTabBtn = screen.getByRole("button", { name: /Ghi chú/ })
    expect(notesTabBtn).toBeTruthy()
    fireEvent.click(notesTabBtn)

    // Sheet mở ra hiển thị tiêu đề và nội dung ghi chú
    expect(screen.getByText("Ghi chú của bạn")).toBeTruthy()
    expect(screen.getByText("Ghi chú số 1")).toBeTruthy()
    expect(screen.getAllByText(/usually/).length).toBeGreaterThanOrEqual(2)
  })

  it("tooltip sử dụng icon thật, không sử dụng ký tự emoji", () => {
    const target = renderPassage()
    const textNode = target.firstChild as Text
    selectRange(textNode, 0, 5)
    fireEvent.mouseUp(target)

    const popover = document.querySelector("[data-hl-popover]") as HTMLElement
    const noteBtn = within(popover).getByRole("button", { name: /^Ghi chú$/ })
    const hlBtn = within(popover).getByRole("button", { name: /^Đánh dấu$/ })

    // Đảm bảo không chứa emoji 💬 hay ✏️
    expect(noteBtn.textContent).toBe("Ghi chú")
    expect(hlBtn.textContent).toBe("Đánh dấu")
    // Chứa thẻ svg của Hugeicons
    expect(noteBtn.querySelector("svg")).toBeTruthy()
    expect(hlBtn.querySelector("svg")).toBeTruthy()
  })

  it("hides highlight controls and ignores selections when disabled", () => {
    render(
      <HighlightLayer sectionIndex={0} disabled>
        <HighlightControls />
        <SelectableHighlightedText targetId="passage" text={PASSAGE} />
      </HighlightLayer>
    )
    const target = document.querySelector(
      '[data-hl-target="passage"]'
    ) as HTMLElement
    const textNode = target.firstChild as Text

    expect(screen.queryByRole("button", { name: /Ghi ch/ })).toBeNull()

    selectRange(textNode, 0, 7)
    fireEvent.mouseUp(target)
    expect(screen.queryByRole("button", { name: /^Đánh dấu$/ })).toBeNull()
    expect(screen.queryByRole("button", { name: /^Ghi chú$/ })).toBeNull()
  })

  it("hỗ trợ highlight câu hỏi, đáp án MC và đoạn summary trong GroupRenderer mà không chọn nhầm đáp án", () => {
    const onAnswer = vi.fn()
    const onToggleFlag = vi.fn()

    const mcGroup: CandidateQuestionGroup = {
      id: "g-mc",
      groupType: "multiple_choice_single",
      instructions: "Choose the correct letter A or B.",
      config: {
        options: [
          { id: "A", text: "Solar energy reduces household costs." },
          { id: "B", text: "Coal plants are expanding rapidly." },
        ],
      },
      questions: [
        {
          id: "q-mc-1",
          questionNumber: 1,
          prompt: "What does the writer say about renewables?",
        },
      ],
    }

    const summaryGroup: CandidateQuestionGroup = {
      id: "g-sum",
      groupType: "summary_completion",
      instructions: "Complete the summary below.",
      config: {
        template: "The experiment proved that [2] improves memory recall.",
        maxWords: 2,
      },
      questions: [
        {
          id: "q-sum-2",
          questionNumber: 2,
          prompt: "Blank 2",
        },
      ],
    }

    render(
      <HighlightLayer sectionIndex={0}>
        <HighlightControls />
        <GroupRenderer
          group={mcGroup}
          answers={{}}
          flagged={{}}
          onAnswer={onAnswer}
          onToggleFlag={onToggleFlag}
          highlightable
        />
        <GroupRenderer
          group={summaryGroup}
          answers={{}}
          flagged={{}}
          onAnswer={onAnswer}
          onToggleFlag={onToggleFlag}
          highlightable
        />
      </HighlightLayer>
    )

    const targets = document.querySelectorAll("[data-hl-target]")
    expect(targets.length).toBeGreaterThanOrEqual(4)

    const optionTarget = Array.from(targets).find((el) =>
      el.textContent?.includes("Solar energy reduces")
    ) as HTMLElement | undefined
    expect(optionTarget).toBeTruthy()

    const textNode = optionTarget!.firstChild as Text
    selectRange(textNode, 0, 5)
    fireEvent.mouseUp(optionTarget!)

    // Simulate click event that follows drag selection in browsers
    const radioOption = optionTarget!.closest('[role="radio"]') as HTMLElement
    expect(radioOption).toBeTruthy()
    fireEvent.click(radioOption)
    expect(onAnswer).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: /^Đánh dấu$/ }))

    const marks = optionTarget!.querySelectorAll("mark")
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toContain("Solar")

    const summaryTarget = Array.from(document.querySelectorAll("[data-hl-target]")).find((el) =>
      el.textContent?.includes("experiment proved")
    )
    expect(summaryTarget).toBeTruthy()
  })

  it("không làm lệch offset của highlight sau khi thêm ghi chú vào highlight trước đó", () => {
    render(<ControlledPassage />)
    const target = document.querySelector('[data-hl-target="passage"]') as HTMLElement

    // Highlight + Note ở đầu đoạn: "usually" (0..7)
    const node1 = target.firstChild as Text
    selectRange(node1, 0, 7)
    fireEvent.mouseUp(target)
    const popover = document.querySelector("[data-hl-popover]") as HTMLElement
    fireEvent.click(within(popover).getByRole("button", { name: /^Ghi chú$/ }))
    fireEvent.change(screen.getByPlaceholderText("Nhập ghi chú của bạn..."), {
      target: { value: "Ghi chú 1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    // textContent của target vẫn giữ nguyên chính xác (không chèn chữ "Note")
    expect(target.textContent).toBe(PASSAGE)

    // Bôi đen từ "bad" ở cuối đoạn (text node thứ 2: " good. usually bad.", index 15..18 → offset gốc 22..25)
    const secondTextNode = target.childNodes[1] as Text
    selectRange(secondTextNode, 15, 18)
    fireEvent.mouseUp(target)
    fireEvent.click(screen.getByRole("button", { name: /^Đánh dấu$/ }))

    const marks = target.querySelectorAll("mark")
    expect(marks).toHaveLength(2)
    expect(marks[0].textContent).toBe("usually")
    expect(marks[1].textContent).toBe("bad")
    expect(target.textContent).toBe(PASSAGE)
  })

  it("portal tooltip và NoteEditor ra [data-exam-overlay-root] bên ngoài ancestor có CSS zoom", () => {
    render(
      <div data-exam-overlay-root="" data-testid="overlay-root">
        <main style={{ zoom: 1.3 }} data-testid="zoomed-main">
          <HighlightLayer sectionIndex={0}>
            <SelectableHighlightedText targetId="passage" text={PASSAGE} />
          </HighlightLayer>
        </main>
      </div>
    )

    const overlayRoot = screen.getByTestId("overlay-root")
    const zoomedMain = screen.getByTestId("zoomed-main")
    const target = document.querySelector('[data-hl-target="passage"]') as HTMLElement
    const textNode = target.firstChild as Text

    selectRange(textNode, 0, 7)
    fireEvent.mouseUp(target)

    const noteBtn = screen.getByRole("button", { name: /^Ghi chú$/ })
    expect(overlayRoot.contains(noteBtn)).toBe(true)
    expect(zoomedMain.contains(noteBtn)).toBe(false)

    fireEvent.click(noteBtn)
    const editorInput = screen.getByPlaceholderText("Nhập ghi chú của bạn...")
    expect(overlayRoot.contains(editorInput)).toBe(true)
    expect(zoomedMain.contains(editorInput)).toBe(false)
  })
})
