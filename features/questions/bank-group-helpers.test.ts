import { describe, expect, it } from "vitest"
import type { BankQuestionGroup, RichDoc } from "@/lib/api/types"
import { buildBankGroupPayload, toEditorGroup } from "./bank-group-helpers"

describe("bank-group-helpers explanationDoc round-trip", () => {
  it("preserves explanationDoc and richMedia in toEditorGroup and buildBankGroupPayload", () => {
    const explanationDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Giải thích từ ngân hàng câu hỏi" }],
        },
      ],
    }

    const bankGroup: BankQuestionGroup = {
      id: "507f1f77bcf86cd799439021",
      skill: "reading",
      part: 1,
      groupType: "short_answer",
      instructions: "Answer the questions.",
      config: { maxWords: 3 },
      richMedia: {
        "507f1f77bcf86cd799439088": "https://cdn.example/bank.png",
      },
      questions: [
        {
          id: "507f1f77bcf86cd799439022",
          prompt: "Where did it happen?",
          acceptedAnswers: ["London"],
          points: 1,
          explanation: "Giải thích từ ngân hàng câu hỏi",
          explanationDoc,
        },
      ],
    }

    const editorGroup = toEditorGroup(bankGroup)
    expect(editorGroup.richMedia).toEqual({
      "507f1f77bcf86cd799439088": "https://cdn.example/bank.png",
    })
    expect(editorGroup.questions[0].explanationDoc).toEqual(explanationDoc)

    const payload = buildBankGroupPayload("reading", 1, editorGroup)
    expect(payload.questions[0].explanationDoc).toEqual(explanationDoc)
  })
})
