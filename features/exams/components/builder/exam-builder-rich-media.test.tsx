import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { BuilderExam, BuilderQuestionGroup, BuilderSection, RichDoc } from "@/lib/api/types"
import { ExamBuilderDialogs } from "./exam-builder-dialogs"
import { ExamSectionEditorPanel } from "./exam-section-editor-panel"
import type { ExamBuilderState } from "@/features/exams/hooks/use-exam-builder-state"
import { IconBook, IconHeadphones, IconMicrophone, IconPencil } from "@tabler/icons-react"

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    ariaLabel,
    richMedia,
  }: {
    ariaLabel?: string
    richMedia?: Record<string, string>
  }) => (
    <div
      data-testid="rich-editor-probe"
      aria-label={ariaLabel ?? "RichTextEditor"}
      data-rich-media={richMedia ? JSON.stringify(richMedia) : ""}
    />
  ),
}))

vi.mock("@/features/rich-text/render", () => ({
  RichDocView: ({
    richMedia,
  }: {
    doc: RichDoc | null | undefined
    richMedia?: Record<string, string>
  }) => (
    <div
      data-testid="rich-doc-view-probe"
      data-rich-media={richMedia ? JSON.stringify(richMedia) : ""}
    />
  ),
  applyMarks: (content: React.ReactNode) => content,
}))

vi.mock("@/features/exams/components/exam-resources-dialog", () => ({
  ExamResourcesDialog: ({
    open,
    richMedia,
  }: {
    open: boolean
    richMedia?: Record<string, string>
  }) =>
    open ? (
      <div
        data-testid="resources-dialog-probe"
        data-rich-media={richMedia ? JSON.stringify(richMedia) : ""}
      />
    ) : null,
}))

vi.mock("@/features/exams/components/band-conversion-dialog", () => ({
  BandConversionDialog: () => null,
}))
vi.mock("@/features/exams/components/exam-curriculum-dialog", () => ({
  ExamCurriculumDialog: () => null,
}))
vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: () => null,
}))
vi.mock("./exam-media-dialogs", () => ({
  ExamMediaDialogs: () => null,
}))
vi.mock("./exam-publish-dialogs", () => ({
  ExamPublishDialogs: () => null,
}))
vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: () => null,
}))

afterEach(() => {
  cleanup()
})

const RICH_MEDIA = {
  "507f1f77bcf86cd7994390f1": "https://cdn.example/f1.png",
}

function makeExam(section: BuilderSection): BuilderExam {
  return {
    id: "exam-1",
    title: "Test Exam",
    durationMinutes: 60,
    status: "draft",
    kind: "practice",
    richMedia: RICH_MEDIA,
    sections: [section],
  }
}

describe("Exam Builder richMedia propagation", () => {
  it("forwards exam.richMedia to ExamResourcesDialog from ExamBuilderDialogs", () => {
    const exam = makeExam({
      id: "sec-1",
      skill: "reading",
      part: 1,
      title: "Reading Passage 1",
      questionGroups: [],
    })

    const mockState = {
      examId: "exam-1",
      examQuery: { data: undefined },
      exam,
      resources: undefined,
      assignOpen: false,
      setAssignOpen: vi.fn(),
      curriculumOpen: false,
      setCurriculumOpen: vi.fn(),
      resourcesOpen: true,
      setResourcesOpen: vi.fn(),
      bandDialogOpen: false,
      setBandDialogOpen: vi.fn(),
      updateExam: vi.fn(),
      handleCurriculumSynced: vi.fn(),
      handleResourcesSynced: vi.fn(),
    } as unknown as ExamBuilderState

    render(<ExamBuilderDialogs state={mockState} />)
    expect(
      screen.getByTestId("resources-dialog-probe").getAttribute("data-rich-media")
    ).toBe(JSON.stringify(RICH_MEDIA))
  })

  it("forwards exam.richMedia through SectionMetaCard and SectionGroupsSection -> QuestionGroupEditor -> CompletionTemplatePanel", () => {
    const group: BuilderQuestionGroup = {
      id: "grp-1",
      groupType: "summary_completion",
      instructions: "Complete",
      config: {
        template: "Fill [1]",
        templateDoc: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Fill [1]" }] }],
        },
      },
      questions: [
        { id: "q-1", questionNumber: 1, prompt: "", acceptedAnswers: ["a"], points: 1 },
      ],
    }
    const section: BuilderSection = {
      id: "sec-1",
      skill: "reading",
      part: 1,
      title: "Reading Passage 1",
      passageText: "Passage",
      questionGroups: [group],
    }
    const exam = makeExam(section)

    render(
      <TooltipProvider>
        <ExamSectionEditorPanel
          workspaceRef={{ current: null }}
          focusMode
          exam={exam}
          active={section}
          activeIndex={0}
          activeMedia={[]}
          activeAudio={[]}
          activeImages={[]}
          examReadonly={false}
          passagePreview={false}
          onTogglePassagePreview={vi.fn()}
          numbering={new Map([["q-1", 1]])}
          savingBankId={null}
          skillIcon={{
            listening: IconHeadphones,
            reading: IconBook,
            writing: IconPencil,
            speaking: IconMicrophone,
          }}
          onRequestRemoveSection={vi.fn()}
          onUpdateSection={vi.fn()}
          onUpdateSectionPart={vi.fn()}
          onRemoveSectionMedia={vi.fn()}
          onOpenMediaPicker={vi.fn()}
          onOpenImagePicker={vi.fn()}
          onOpenBank={vi.fn()}
          onOpenGroupTypePicker={vi.fn()}
          onUpdateGroup={vi.fn()}
          onRemoveGroup={vi.fn()}
          onAddQuestion={vi.fn()}
          onEnsureQuestionCount={vi.fn()}
          onRemoveQuestion={vi.fn()}
          onUpdateQuestion={vi.fn()}
          onSaveGroupToBank={vi.fn()}
        />
      </TooltipProvider>
    )

    const editors = screen.getAllByTestId("rich-editor-probe")
    expect(editors.length).toBeGreaterThanOrEqual(4)
    for (const editor of editors) {
      expect(editor.getAttribute("data-rich-media")).toBe(JSON.stringify(RICH_MEDIA))
    }
  })

  it("forwards exam.richMedia in WritingTaskEditorCard for both editor and preview modes", () => {
    const writingSection: BuilderSection = {
      id: "sec-w1",
      skill: "writing",
      part: 1,
      title: "Writing Task 1",
      passageDoc: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Chart" }] }],
      },
      questionGroups: [
        {
          id: "grp-w1",
          groupType: "writing_task_1",
          instructions: "",
          config: { minWords: 150 },
          questions: [
            {
              id: "qw-1",
              questionNumber: 1,
              prompt: "Chart",
              promptDoc: {
                type: "doc",
                content: [{ type: "paragraph", content: [{ type: "text", text: "Chart" }] }],
              },
              acceptedAnswers: [],
              points: 1,
            },
          ],
        },
      ],
    }
    const exam = makeExam(writingSection)

    const { rerender } = render(
      <ExamSectionEditorPanel
        workspaceRef={{ current: null }}
        focusMode
        exam={exam}
        active={writingSection}
        activeIndex={0}
        activeMedia={[]}
        activeAudio={[]}
        activeImages={[]}
        examReadonly={false}
        passagePreview={false}
        onTogglePassagePreview={vi.fn()}
        numbering={new Map()}
        savingBankId={null}
        skillIcon={{
          listening: IconHeadphones,
          reading: IconBook,
          writing: IconPencil,
          speaking: IconMicrophone,
        }}
        onRequestRemoveSection={vi.fn()}
        onUpdateSection={vi.fn()}
        onUpdateSectionPart={vi.fn()}
        onRemoveSectionMedia={vi.fn()}
        onOpenMediaPicker={vi.fn()}
        onOpenImagePicker={vi.fn()}
        onOpenBank={vi.fn()}
        onOpenGroupTypePicker={vi.fn()}
        onUpdateGroup={vi.fn()}
        onRemoveGroup={vi.fn()}
        onAddQuestion={vi.fn()}
        onEnsureQuestionCount={vi.fn()}
        onRemoveQuestion={vi.fn()}
        onUpdateQuestion={vi.fn()}
        onSaveGroupToBank={vi.fn()}
      />
    )

    expect(
      screen.getByLabelText("Đề bài Writing").getAttribute("data-rich-media")
    ).toBe(JSON.stringify(RICH_MEDIA))

    rerender(
      <ExamSectionEditorPanel
        workspaceRef={{ current: null }}
        focusMode
        exam={exam}
        active={writingSection}
        activeIndex={0}
        activeMedia={[]}
        activeAudio={[]}
        activeImages={[]}
        examReadonly={false}
        passagePreview
        onTogglePassagePreview={vi.fn()}
        numbering={new Map()}
        savingBankId={null}
        skillIcon={{
          listening: IconHeadphones,
          reading: IconBook,
          writing: IconPencil,
          speaking: IconMicrophone,
        }}
        onRequestRemoveSection={vi.fn()}
        onUpdateSection={vi.fn()}
        onUpdateSectionPart={vi.fn()}
        onRemoveSectionMedia={vi.fn()}
        onOpenMediaPicker={vi.fn()}
        onOpenImagePicker={vi.fn()}
        onOpenBank={vi.fn()}
        onOpenGroupTypePicker={vi.fn()}
        onUpdateGroup={vi.fn()}
        onRemoveGroup={vi.fn()}
        onAddQuestion={vi.fn()}
        onEnsureQuestionCount={vi.fn()}
        onRemoveQuestion={vi.fn()}
        onUpdateQuestion={vi.fn()}
        onSaveGroupToBank={vi.fn()}
      />
    )

    expect(
      screen.getByTestId("rich-doc-view-probe").getAttribute("data-rich-media")
    ).toBe(JSON.stringify(RICH_MEDIA))
  })
})
