import { describe, expect, it } from "vitest"
import type { ExamImportDraft } from "@/lib/api/types"
import {
  computeDraftQuestionNumbering,
  mergeServerDraftWithClientIds,
  toEditableImportDraft,
  toImportDraftPayload,
} from "./lib/draft-adapter"

const SAMPLE_DRAFT: ExamImportDraft = {
  title: "Cambridge 18 Test 1",
  kind: "practice",
  durationMinutes: 60,
  sections: [
    {
      skill: "reading",
      part: 1,
      title: "Passage 1: Urban Farming",
      passageText: "Cities are growing vertical farms.",
      questionGroups: [
        {
          groupType: "true_false_not_given",
          instructions: "Write TRUE, FALSE or NOT GIVEN.",
          config: {
            options: [
              { id: "TRUE", text: "TRUE" },
              { id: "FALSE", text: "FALSE" },
              { id: "NOT GIVEN", text: "NOT GIVEN" },
            ],
          },
          questions: [
            {
              questionNumber: 1,
              prompt: "Vertical farms use less water.",
              acceptedAnswers: ["TRUE"],
              points: 1,
              explanation: "Đoạn 1 nêu rõ tiết kiệm 90% nước.",
              explanationDoc: {
                type: "doc",
                content: [
                  {
                    type: "bulletList",
                    content: [
                      {
                        type: "listItem",
                        content: [
                          {
                            type: "paragraph",
                            content: [{ type: "text", text: "Tiết kiệm 90% nước" }],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ],
}

describe("exam-importer draft adapter", () => {
  it("normalizes backend draft into editable model with stable client ids", () => {
    const editable = toEditableImportDraft(SAMPLE_DRAFT)
    expect(editable.sections).toHaveLength(1)
    expect(editable.sections[0].id).toBeTruthy()
    expect(editable.sections[0].questionGroups[0].id).toBeTruthy()
    expect(editable.sections[0].questionGroups[0].questions[0].id).toBeTruthy()
    expect(editable.sections[0].questionGroups[0].questions[0].explanationDoc).toEqual(
      SAMPLE_DRAFT.sections[0].questionGroups?.[0].questions?.[0].explanationDoc
    )
  })

  it("serializes editable draft back to CreateExamBody payload preserving explanationDoc and stripping non-ObjectId _id", () => {
    const editable = toEditableImportDraft(SAMPLE_DRAFT)
    const payload = toImportDraftPayload(editable)

    expect(payload.title).toBe("Cambridge 18 Test 1")
    expect(payload.sections[0]._id).toBeUndefined()
    expect(payload.sections[0].questionGroups?.[0]._id).toBeUndefined()
    expect(payload.sections[0].questionGroups?.[0].questions?.[0].explanation).toBe(
      "Đoạn 1 nêu rõ tiết kiệm 90% nước."
    )
    expect(payload.sections[0].questionGroups?.[0].questions?.[0].explanationDoc).toEqual(
      SAMPLE_DRAFT.sections[0].questionGroups?.[0].questions?.[0].explanationDoc
    )
  })

  it("preserves client ids across server PATCH /draft responses so editors keep focus", () => {
    const prev = toEditableImportDraft(SAMPLE_DRAFT)
    const prevSecId = prev.sections[0].id
    const prevGroupId = prev.sections[0].questionGroups[0].id
    const prevQuestionId = prev.sections[0].questionGroups[0].questions[0].id

    const serverResponseDraft: ExamImportDraft = {
      ...SAMPLE_DRAFT,
      sections: [
        {
          ...SAMPLE_DRAFT.sections[0],
          questionGroups: [
            {
              ...SAMPLE_DRAFT.sections[0].questionGroups![0],
              questions: [
                {
                  ...SAMPLE_DRAFT.sections[0].questionGroups![0].questions![0],
                  acceptedAnswers: ["FALSE"],
                },
              ],
            },
          ],
        },
      ],
    }

    const merged = mergeServerDraftWithClientIds(prev, serverResponseDraft)
    expect(merged.sections[0].id).toBe(prevSecId)
    expect(merged.sections[0].questionGroups[0].id).toBe(prevGroupId)
    expect(merged.sections[0].questionGroups[0].questions[0].id).toBe(prevQuestionId)
    expect(merged.sections[0].questionGroups[0].questions[0].acceptedAnswers).toEqual(["FALSE"])
  })

  it("computes continuous question numbering per skill", () => {
    const editable = toEditableImportDraft({
      ...SAMPLE_DRAFT,
      sections: [
        ...SAMPLE_DRAFT.sections,
        {
          skill: "reading",
          part: 2,
          title: "Passage 2",
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "",
              config: { maxWords: 2 },
              questions: [
                { questionNumber: 1, prompt: "Q2", acceptedAnswers: ["answer"] },
              ],
            },
          ],
        },
      ],
    })

    const map = computeDraftQuestionNumbering(editable)
    const q1Id = editable.sections[0].questionGroups[0].questions[0].id
    const q2Id = editable.sections[1].questionGroups[0].questions[0].id
    expect(map.get(q1Id)).toBe(1)
    expect(map.get(q2Id)).toBe(2)
  })

  it("preserves passageText and passageDoc on listening sections during round-trip payload serialization", () => {
    const listeningDoc = {
      type: "doc" as const,
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Context note for Part 1" }],
        },
      ],
    }
    const editable = toEditableImportDraft({
      title: "Listening Test",
      kind: "practice",
      durationMinutes: 30,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Part 1",
          passageText: "Context note for Part 1",
          passageDoc: listeningDoc,
          transcript: "Audio transcript...",
          questionGroups: [],
        },
      ],
    })

    const payload = toImportDraftPayload(editable)
    expect(payload.sections[0].passageText).toBe("Context note for Part 1")
    expect(payload.sections[0].passageDoc).toEqual(listeningDoc)
    expect(payload.sections[0].transcript).toBe("Audio transcript...")
  })
})
