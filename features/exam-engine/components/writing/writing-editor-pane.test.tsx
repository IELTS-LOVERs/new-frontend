import * as React from "react"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { WritingEditorPane } from "./writing-editor-pane"
import type { WritingOutlineDto } from "@/lib/api/types"

describe("WritingEditorPane", () => {
  afterEach(() => {
    cleanup()
  })

  it("ánh xạ gợi ý dàn ý đúng vai trò đoạn ở Task 2, tự bật Body 3 khi outline có 3 đoạn và giữ 6 đoạn không mất ký tự", () => {
    const task2Outline: WritingOutlineDto = {
      questionId: "q-t2",
      task: 2,
      task2: {
        position: "Balanced approach is best",
        organisation: "counter_argument",
        paragraphs: [
          { point: "Concession point", explanation: "Why some agree" },
          { point: "Rebuttal point", example: "Real case" },
          { point: "Third PEEL point", link: "Back to thesis" },
        ],
      },
      updatedAt: new Date().toISOString(),
    }

    function Harness() {
      const [value, setValue] = React.useState(
        "P1\n\nP2\n\nP3\n\nP4\n\nP5\n\nP6"
      )
      const [mode, setMode] = React.useState<"free" | "structured">("structured")
      return (
        <WritingEditorPane
          questionId="q-t2"
          task="task2"
          value={value}
          onChange={setValue}
          editorMode={mode}
          onEditorModeChange={setMode}
          outline={task2Outline}
          activeWritingSeconds={65}
          timeLimitMinutes={40}
          remainingLimitSeconds={0}
          blockClipboard
        />
      )
    }

    render(<Harness />)

    // Có banner hết thời gian khuyến nghị nhưng không tự nộp
    expect(screen.getByText(/Đã hết thời gian khuyến nghị/i)).toBeTruthy()
    // Đồng hồ thời gian viết thực font-mono
    expect(screen.getByText("01:05")).toBeTruthy()

    // Tự động bật Body 3 khi outline có 3 đoạn PEEL
    expect(screen.getByLabelText("1. Introduction")).toBeTruthy()
    expect(screen.getByLabelText("2. Body 1")).toBeTruthy()
    expect(screen.getByLabelText("3. Body 2")).toBeTruthy()
    expect(screen.getByLabelText("4. Body 3")).toBeTruthy()
    expect(screen.getByLabelText("5. Conclusion")).toBeTruthy()

    // Kiểm tra placeholder tiếng Việt & thuộc tính tắt Grammarly/spellcheck
    const introBox = screen.getByLabelText("1. Introduction") as HTMLTextAreaElement
    expect(introBox.placeholder).toBe("Nhập phần Introduction tại đây...")
    expect(introBox.getAttribute("data-gramm")).toBe("false")
    expect(introBox.getAttribute("data-gramm_editor")).toBe("false")
    expect(introBox.getAttribute("data-enable-grammarly")).toBe("false")
    expect(introBox.getAttribute("data-lt-active")).toBe("false")
    expect(introBox.getAttribute("spellcheck")).toBe("false")

    // Mở gợi ý dàn ý và kiểm tra đúng vai trò (Conclusion ← position, Body 1 ← paragraphs[0])
    const hintTriggers = screen.getAllByRole("button", { name: /Gợi ý từ dàn ý/i })
    expect(hintTriggers.length).toBeGreaterThanOrEqual(5)
    hintTriggers.forEach((btn) => fireEvent.click(btn))
    expect(screen.getAllByText(/Balanced approach is best/).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText(/Concession point/)).toBeTruthy()
    expect(screen.getByText(/Rebuttal point/)).toBeTruthy()
    expect(screen.getByText(/Third PEEL point/)).toBeTruthy()

    // Chuyển structured -> free -> structured với 6 đoạn gốc: không mất ký tự nào
    fireEvent.click(screen.getByRole("radio", { name: "Viết tự do" }))
    const freeArea = screen.getByPlaceholderText(/Bắt đầu gõ bài viết Task 2/) as HTMLTextAreaElement
    expect(freeArea.value.trim()).toBe("P1\n\nP2\n\nP3\n\nP4\n\nP5\n\nP6")
    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))
    expect((screen.getByLabelText("5. Conclusion") as HTMLTextAreaElement).value).toBe("P5\n\nP6")
  })
})
