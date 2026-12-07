import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { WritingSection } from "./writing-section"
import type { CandidateSection } from "@/lib/api/types"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

const mockWritingSection: CandidateSection = {
  id: "sec-mock-w",
  skill: "writing",
  part: 1,
  title: "Writing",
  questionGroups: [
    {
      id: "grp-m1",
      groupType: "writing_task_1",
      instructions: "Summarise the information.",
      config: {
        sampleVisibility: "during_practice",
        sampleAnswer: "SECRET_MOCK_SAMPLE",
      },
      questions: [
        {
          id: "q-m1",
          questionNumber: 1,
          prompt: "Mock chart prompt",
        },
      ],
    },
  ],
}

describe("WritingSection mock isolation", () => {
  afterEach(() => {
    cleanup()
  })

  it("giữ nguyên phòng thi 2 cột tự do khi examKind === 'mock': không có Dàn ý, Bài mẫu, Công cụ, Đồng hồ viết thực nhưng vẫn tắt Grammarly", () => {
    render(
      <WritingSection
        section={mockWritingSection}
        answers={{}}
        writingTask="task1"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
        examKind="mock"
      />
    )

    expect(screen.queryByRole("tab", { name: "Dàn ý" })).toBeNull()
    expect(screen.queryByRole("switch", { name: /Xem bài mẫu/i })).toBeNull()
    expect(screen.queryByText("SECRET_MOCK_SAMPLE")).toBeNull()
    expect(screen.queryByRole("tab", { name: "Từ điển" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Collocations" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Sổ tay" })).toBeNull()
    expect(screen.queryByRole("radio", { name: "Khung 4 đoạn" })).toBeNull()
    expect(screen.queryByText(/Thời gian viết thực/i)).toBeNull()

    const textarea = screen.getByPlaceholderText(/Bắt đầu gõ bài viết Task 1/)
    expect(textarea.getAttribute("spellcheck")).toBe("false")
    expect(textarea.getAttribute("data-gramm")).toBe("false")
    expect(textarea.getAttribute("data-gramm_editor")).toBe("false")
    expect(textarea.getAttribute("data-enable-grammarly")).toBe("false")
    expect(textarea.getAttribute("data-lt-active")).toBe("false")
  })
})
