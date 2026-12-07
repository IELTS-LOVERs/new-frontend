import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { IconBook, IconHeadphones, IconMicrophone, IconPencil } from "@tabler/icons-react"
import { SpeakingSectionEditorCard } from "./speaking-section-editor-card"
import { sanitizeSpeakingSupport } from "@/features/exams/lib/speaking-authoring"
import type { BuilderExam, BuilderSection, RichDoc, SkillType } from "@/lib/api/types"

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    ariaLabel,
    legacyText,
    disabled,
    onChange,
  }: {
    ariaLabel?: string
    legacyText?: string
    disabled?: boolean
    onChange?: (doc: RichDoc, plainText: string) => void
  }) => (
    <textarea
      aria-label={ariaLabel ?? "Rich text editor"}
      value={legacyText ?? ""}
      disabled={disabled}
      onChange={(e) =>
        onChange?.(
          {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: e.target.value }] }],
          },
          e.target.value
        )
      }
    />
  ),
}))

vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: ({
    open,
    onSelect,
  }: {
    open: boolean
    onSelect?: (asset: {
      id: string
      url: string
      type: "audio" | "image"
      originalName: string
    }) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSelect?.({
            id: "507f1f77bcf86cd799439091",
            url: "https://cdn.example/audio.mp3",
            type: "audio",
            originalName: "sample.mp3",
          })
        }
      >
        Xác nhận chọn sample.mp3
      </button>
    ) : null,
}))

const SKILL_ICON: Record<SkillType, typeof IconMicrophone> = {
  listening: IconHeadphones,
  reading: IconBook,
  writing: IconPencil,
  speaking: IconMicrophone,
}

afterEach(() => {
  cleanup()
})

function makeExam(kind: "practice" | "mock", section: BuilderSection): BuilderExam {
  return {
    id: "exam-speaking-1",
    title: "Speaking Test",
    durationMinutes: 15,
    status: "draft",
    kind,
    sections: [section],
  }
}

describe("SpeakingSectionEditorCard", () => {
  it("renders Part 1 answerTimeSeconds, question list, and practice speakingSupport builder + vocab", () => {
    const onUpdateSection = vi.fn()
    const section: BuilderSection = {
      id: "sec-s1",
      skill: "speaking",
      part: 1,
      title: "Speaking Part 1",
      questionGroups: [
        {
          id: "grp-s1",
          groupType: "speaking_part_1",
          instructions: "",
          config: { answerTimeSeconds: 30 },
          questions: [
            {
              id: "q1",
              questionNumber: 1,
              prompt: "Do you work or study?",
              acceptedAnswers: [],
              points: 1,
            },
          ],
        },
      ],
    }

    render(
      <SpeakingSectionEditorCard
        exam={makeExam("practice", section)}
        active={section}
        activeIndex={0}
        examReadonly={false}
        numbering={new Map([["q1", 1]])}
        skillIcon={SKILL_ICON}
        onRequestRemoveSection={vi.fn()}
        onUpdateSection={onUpdateSection}
        onUpdateSectionPart={vi.fn()}
      />
    )

    expect((screen.getByLabelText(/Thời gian trả lời mỗi câu/i) as HTMLInputElement).value).toBe("30")
    expect(screen.getByRole("button", { name: /Thêm câu hỏi/i })).toBeTruthy()

    const supportTrigger = screen.getByRole("button", { name: /Hỗ trợ luyện nói/i })
    fireEvent.click(supportTrigger)

    expect(screen.getByLabelText("Trả lời trực tiếp")).toBeTruthy()
    expect(screen.getByLabelText("Lý do")).toBeTruthy()
    expect(screen.getByLabelText("Ví dụ")).toBeTruthy()
    expect(screen.getByLabelText("Kết luận")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Trả lời trực tiếp"), {
      target: { value: "I am currently a university student." },
    })

    expect(onUpdateSection).toHaveBeenCalledWith(
      0,
      expect.objectContaining({
        questionGroups: [
          expect.objectContaining({
            questions: [
              expect.objectContaining({
                speakingSupport: expect.objectContaining({
                  builder: expect.objectContaining({
                    directAnswer: "I am currently a university student.",
                  }),
                }),
              }),
            ],
          }),
        ],
      })
    )
  })

  it("renders Part 2 Cue Card controls and hides practice speakingSupport on mock exams", () => {
    const section: BuilderSection = {
      id: "sec-s2",
      skill: "speaking",
      part: 2,
      title: "Speaking Part 2",
      questionGroups: [
        {
          id: "grp-s2",
          groupType: "speaking_part_2",
          instructions: "",
          config: {
            prepTimeSeconds: 60,
            speakTimeSeconds: 120,
            bulletPoints: ["Where it was", "Who you went with"],
          },
          questions: [
            {
              id: "q2",
              questionNumber: 1,
              prompt: "Describe a memorable trip.",
              acceptedAnswers: [],
              points: 1,
            },
          ],
        },
      ],
    }

    render(
      <SpeakingSectionEditorCard
        exam={makeExam("mock", section)}
        active={section}
        activeIndex={0}
        examReadonly={false}
        numbering={new Map([["q2", 1]])}
        skillIcon={SKILL_ICON}
        onRequestRemoveSection={vi.fn()}
        onUpdateSection={vi.fn()}
        onUpdateSectionPart={vi.fn()}
      />
    )

    expect((screen.getByLabelText(/Thời gian chuẩn bị/i) as HTMLInputElement).value).toBe("60")
    expect((screen.getByLabelText(/Thời gian nói tối đa/i) as HTMLInputElement).value).toBe("120")
    expect(screen.getByLabelText("Ý gợi ý 1")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Thêm câu hỏi/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Hỗ trợ luyện nói/i })).toBeNull()
  })
})

describe("sanitizeSpeakingSupport", () => {
  it("strips empty strings, invalid audio IDs, and caps suggestedVocabulary at 12 items", () => {
    const result = sanitizeSpeakingSupport({
      sampleAnswerText: "  ",
      sampleAnswerAudioMediaId: "",
      builder: {
        directAnswer: "I live in Hanoi.",
        reason: "   ",
      },
      suggestedVocabulary: Array.from({ length: 15 }, (_, idx) => `phrase ${idx + 1}`),
    })

    expect(result).toEqual({
      builder: { directAnswer: "I live in Hanoi." },
      suggestedVocabulary: Array.from({ length: 12 }, (_, idx) => `phrase ${idx + 1}`),
    })
  })
})
