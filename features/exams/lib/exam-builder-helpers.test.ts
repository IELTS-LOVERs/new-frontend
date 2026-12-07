import { describe, expect, it } from "vitest"
import {
  renormalizeSections,
  renumberEverything,
  toLocalExam,
  toUpdatePayload,
} from "./exam-builder-helpers"
import type { BuilderSection, RichDoc } from "@/lib/api/types"
import type { TeacherExamDetail } from "@/lib/api/exams"

function makeSection(
  skill: "reading" | "listening" | "writing",
  part: number,
  title?: string
): BuilderSection {
  return {
    id: `${skill}-${part}`,
    skill,
    part,
    title:
      title ??
      (skill === "reading"
        ? `Reading Passage ${part}`
        : skill === "listening"
          ? `Listening Part ${part}`
          : `Writing Task ${part}`),
    questionGroups: [],
  }
}

describe("renormalizeSections", () => {
  it("preserves single standalone Reading Passage 2 and Passage 3 instead of resetting to Passage 1", () => {
    const res = renormalizeSections([makeSection("reading", 2)])
    expect(res[0].part).toBe(2)
    expect(res[0].title).toBe("Reading Passage 2")

    const res3 = renormalizeSections([makeSection("listening", 4)])
    expect(res3[0].part).toBe(4)
    expect(res3[0].title).toBe("Listening Part 4")
  })

  it("renumbers sequentially 1..n when multiple sections exist in the same skill", () => {
    const res = renormalizeSections([
      makeSection("reading", 2),
      makeSection("reading", 3),
    ])
    expect(res.map((s) => s.part)).toEqual([1, 2])
    expect(res.map((s) => s.title)).toEqual([
      "Reading Passage 1",
      "Reading Passage 2",
    ])
  })

  it("aligns blanks inside templateDoc when renumberEverything compacts question numbers", () => {
    const s1 = makeSection("reading", 1)
    s1.questionGroups = [
      {
        id: "g1",
        groupType: "summary_completion",
        instructions: "",
        config: {
          template: "Answer [5] and [6]",
          templateDoc: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Answer [5] and [6]" }],
              },
            ],
          },
        },
        questions: [
          { id: "q1", questionNumber: 5, prompt: "", acceptedAnswers: ["a"] },
          { id: "q2", questionNumber: 6, prompt: "", acceptedAnswers: ["b"] },
        ],
      },
    ]

    const result = renumberEverything([s1])
    const cfg = result[0].questionGroups?.[0]?.config
    expect(cfg?.template).toBe("Answer [1] and [2]")
    expect(
      (cfg?.templateDoc as { content: Array<{ content: Array<{ text: string }> }> })
        .content[0].content[0].text
    ).toBe("Answer [1] and [2]")
  })

  it("preserves explanationDoc and richMedia across toLocalExam and toUpdatePayload round-trip", () => {
    const explanationDoc: RichDoc = {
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
                  content: [{ type: "text", text: "Đáp án đúng theo đoạn A." }],
                },
              ],
            },
          ],
        },
      ],
    }

    const detail: TeacherExamDetail = {
      id: "507f1f77bcf86cd799439011",
      title: "Reading Cam 19",
      durationMinutes: 60,
      status: "draft",
      kind: "practice",
      richMedia: {
        "507f1f77bcf86cd799439099": "https://cdn.example/expl.png",
      },
      sections: [
        {
          id: "507f1f77bcf86cd799439012",
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "Text",
          questionGroups: [
            {
              id: "507f1f77bcf86cd799439013",
              groupType: "true_false_not_given",
              instructions: "Do the following...",
              config: {},
              questions: [
                {
                  id: "507f1f77bcf86cd799439014",
                  questionNumber: 1,
                  prompt: "Statement 1",
                  acceptedAnswers: ["TRUE"],
                  points: 1,
                  explanation: "Đáp án đúng theo đoạn A.",
                  explanationDoc,
                },
              ],
            },
          ],
        },
      ],
    }

    const local = toLocalExam(detail)
    expect(local.richMedia).toEqual({
      "507f1f77bcf86cd799439099": "https://cdn.example/expl.png",
    })
    expect(local.sections[0].questionGroups?.[0].questions[0].explanationDoc).toEqual(
      explanationDoc
    )

    const payload = toUpdatePayload(local, "", "")
    expect(
      payload.sections[0].questionGroups?.[0].questions?.[0].explanationDoc
    ).toEqual(explanationDoc)
  })

  it("preserves audioIntroEndSeconds, practiceFlow, and lessonContent across toLocalExam and toUpdatePayload round-trip", () => {
    const detail: TeacherExamDetail = {
      id: "507f1f77bcf86cd799439011",
      title: "Listening Cam 19",
      durationMinutes: 40,
      status: "draft",
      kind: "practice",
      practiceFlow: {
        swapStep3And4: true,
        listeningIntroEndSeconds: 22,
      },
      lessonContent: {
        preVocabulary: {
          introText: "Key words",
          cards: [{ _id: "507f1f77bcf86cd799439051", word: "lecture", meaning: "bài giảng" }],
        },
      },
      sections: [
        {
          id: "507f1f77bcf86cd799439012",
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          audioIntroEndSeconds: 18,
          mediaIds: ["507f1f77bcf86cd799439021"],
          media: [],
          questionGroups: [],
        },
      ],
    }

    const local = toLocalExam(detail)
    expect(local.practiceFlow).toEqual({
      swapStep3And4: true,
      listeningIntroEndSeconds: 22,
    })
    expect(local.lessonContent?.preVocabulary?.cards).toHaveLength(1)
    expect(local.sections[0].audioIntroEndSeconds).toBe(18)

    const payload = toUpdatePayload(local, "", "")
    expect(payload.sections[0].audioIntroEndSeconds).toBe(18)
  })

  it("preserves speaking sections, config, and speakingSupport across toLocalExam and toUpdatePayload round-trip", () => {
    const detail: TeacherExamDetail = {
      id: "507f1f77bcf86cd799439011",
      title: "Speaking Practice Full",
      durationMinutes: 15,
      status: "draft",
      kind: "practice",
      sections: [
        {
          id: "507f1f77bcf86cd799439012",
          skill: "speaking" as never,
          part: 2,
          title: "Speaking Part 2",
          questionGroups: [
            {
              id: "507f1f77bcf86cd799439013",
              groupType: "speaking_part_2" as never,
              instructions: "Speak for 1-2 minutes.",
              config: {
                prepTimeSeconds: 60,
                speakTimeSeconds: 120,
                bulletPoints: ["Where it was", "Why you liked it"],
                introAudioMediaId: "507f1f77bcf86cd799439030",
              },
              questions: [
                {
                  id: "507f1f77bcf86cd799439014",
                  questionNumber: 1,
                  prompt: "Describe a place you visited.",
                  acceptedAnswers: [],
                  points: 1,
                  mediaIds: ["507f1f77bcf86cd799439031"],
                  speakingSupport: {
                    sampleAnswerText: "Last summer I visited Da Nang...",
                    sampleAnswerAudioMediaId: "507f1f77bcf86cd799439032",
                    sampleSentenceTimings: [{ start: 0, end: 3.5 }],
                    builder: {
                      directAnswer: "State the place clearly",
                      reason: "Explain why you chose it",
                      example: "Mention a specific activity",
                      conclusion: "Summarize your feelings",
                    },
                    suggestedVocabulary: ["breathtaking scenery", "local cuisine"],
                  },
                } as never,
              ],
            },
          ],
        },
      ],
    }

    const local = toLocalExam(detail)
    expect(local.sections).toHaveLength(1)
    expect(local.sections[0].skill).toBe("speaking")
    expect(local.sections[0].questionGroups?.[0]?.questions[0]).toMatchObject({
      prompt: "Describe a place you visited.",
      speakingSupport: {
        sampleAnswerText: "Last summer I visited Da Nang...",
        sampleAnswerAudioMediaId: "507f1f77bcf86cd799439032",
        sampleSentenceTimings: [{ start: 0, end: 3.5 }],
        builder: {
          directAnswer: "State the place clearly",
          reason: "Explain why you chose it",
          example: "Mention a specific activity",
          conclusion: "Summarize your feelings",
        },
        suggestedVocabulary: ["breathtaking scenery", "local cuisine"],
      },
    })

    const payload = toUpdatePayload(local, "", "")
    expect(payload.sections[0].skill).toBe("speaking")
    expect(payload.sections[0].questionGroups?.[0]?.questions?.[0]).toMatchObject({
      speakingSupport: {
        sampleAnswerText: "Last summer I visited Da Nang...",
        sampleAnswerAudioMediaId: "507f1f77bcf86cd799439032",
      },
    })
  })
})
