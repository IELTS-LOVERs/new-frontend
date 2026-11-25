import { describe, expect, it } from "vitest"
import { computeExamIssues } from "./exam-issues"
import type { BuilderExam } from "@/lib/api/types"

function makeExam(overrides: Partial<BuilderExam> = {}): BuilderExam {
  return {
    id: "exam-1",
    title: "IELTS Reading Practice 1",
    durationMinutes: 60,
    status: "draft",
    kind: "mock",
    sections: [
      {
        id: "sec-1",
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "Sample passage text",
        passageDoc: null,
        questionGroups: [
          {
            id: "grp-1",
            groupType: "short_answer",
            instructions: "Answer the questions",
            config: {},
            questions: [
              {
                id: "q-1",
                questionNumber: 1,
                prompt: "What is it?",
                acceptedAnswers: ["book"],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe("computeExamIssues", () => {
  it("returns empty array when exam is null", () => {
    expect(computeExamIssues(null)).toEqual([])
  })

  it("validates title length and durationMinutes bounds", () => {
    const issues = computeExamIssues(
      makeExam({ title: "  ab ", durationMinutes: 5 })
    )
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ level: "error", message: "Tiêu đề cần tối thiểu 3 ký tự." }),
        expect.objectContaining({
          level: "error",
          message: "Thời lượng phải trong khoảng 10–180 phút.",
        }),
      ])
    )

    const tooLong = computeExamIssues(makeExam({ durationMinutes: 181 }))
    expect(tooLong).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: "error",
          message: "Thời lượng phải trong khoảng 10–180 phút.",
        }),
      ])
    )
  })

  it("validates practice exams for non-empty sections and curriculum.part sync (exempting writing)", () => {
    const emptyPractice = computeExamIssues(
      makeExam({ kind: "practice", sections: [] })
    )
    expect(emptyPractice).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: "error",
          message: "Bài luyện tập phải có ít nhất 1 phần thi (section).",
        }),
      ])
    )

    const mismatchedPractice = computeExamIssues(
      makeExam({
        kind: "practice",
        curriculum: { collectionName: "Cam 19", part: 2 },
      })
    )
    expect(mismatchedPractice).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: "error",
          sectionIndex: 0,
          message: "Phần lộ trình (2) phải khớp với phần thi (1).",
        }),
      ])
    )

    const writingPractice = computeExamIssues(
      makeExam({
        kind: "practice",
        curriculum: { collectionName: "Cam 19", part: 2 },
        sections: [
          {
            id: "sec-w",
            skill: "writing",
            part: 1,
            title: "Writing Task 1",
            questionGroups: [
              {
                id: "grp-w",
                groupType: "writing_task_1",
                instructions: "Write a report",
                config: {},
                questions: [
                  { id: "q-w", questionNumber: 1, prompt: "Chart", points: 1 },
                ],
              },
            ],
          },
        ],
      })
    )
    expect(writingPractice).toEqual([])
  })

  it("detects empty sections, empty groups, and missing acceptedAnswers with numbering override (exempting writing)", () => {
    const exam = makeExam({
      sections: [
        {
          id: "sec-empty",
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "Valid passage",
          questionGroups: [],
        },
        {
          id: "sec-groups",
          skill: "reading",
          part: 2,
          title: "Reading Passage 2",
          passageText: "Valid passage 2",
          questionGroups: [
            {
              id: "grp-empty",
              groupType: "note_completion",
              instructions: "",
              config: {},
              questions: [],
            },
            {
              id: "grp-no-ans",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [
                { id: "q-override", questionNumber: 1, prompt: "Q1", acceptedAnswers: [] },
                { id: "q-fallback", questionNumber: 9, prompt: "Q9", acceptedAnswers: [] },
              ],
            },
          ],
        },
        {
          id: "sec-writing",
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          questionGroups: [
            {
              id: "grp-w1",
              groupType: "writing_task_1",
              instructions: "",
              config: {},
              questions: [{ id: "q-w1", questionNumber: 1, prompt: "Essay" }],
            },
          ],
        },
      ],
    })

    const numbering = new Map<string, number>([["q-override", 42]])
    const issues = computeExamIssues(exam, undefined, undefined, numbering)
    const messages = issues.map((i) => i.message)

    expect(messages).toContain("Reading · Reading Passage 1 đang trống (0 câu hỏi).")
    expect(messages).toContain(
      'Reading Passage 2: Nhóm "Note completion" không được để trống (0 câu hỏi).'
    )
    expect(messages).toContain("Reading Passage 2: Câu số 42 chưa thiết lập đáp án đúng.")
    expect(messages).toContain("Reading Passage 2: Câu số 9 chưa thiết lập đáp án đúng.")
    expect(messages.some((m) => m.includes("Writing Task 1"))).toBe(false)
  })

  it("checks listening audio at both exam-level and section-level", () => {
    const baseListeningSection = {
      id: "sec-l1",
      skill: "listening" as const,
      part: 1,
      title: "Listening Part 1",
      questionGroups: [
        {
          id: "grp-l1",
          groupType: "short_answer" as const,
          instructions: "",
          config: {},
          questions: [{ id: "q-l1", questionNumber: 1, prompt: "Q1", acceptedAnswers: ["yes"] }],
        },
      ],
    }

    expect(computeExamIssues(makeExam({ sections: [baseListeningSection] }))).toEqual([
      { level: "warning", message: "Listening Part 1 thiếu tệp audio.", sectionIndex: 0 },
    ])

    expect(
      computeExamIssues(
        makeExam({ listeningAudioMediaId: "media-shared", sections: [baseListeningSection] })
      )
    ).toEqual([])

    expect(
      computeExamIssues(
        makeExam({
          listeningAudio: { id: "m1", url: "https://cdn.example/a.mp3", type: "audio" },
          sections: [baseListeningSection],
        })
      )
    ).toEqual([])

    expect(
      computeExamIssues(
        makeExam({
          sections: [{ ...baseListeningSection, mediaIds: ["m-sec"] }],
        })
      )
    ).toEqual([])

    expect(
      computeExamIssues(
        makeExam({
          sections: [
            {
              ...baseListeningSection,
              mediaIds: ["img-map-1"],
              media: [
                {
                  id: "img-map-1",
                  url: "https://cdn.example/map.png",
                  type: "image",
                },
              ],
            },
          ],
        })
      )
    ).toEqual([
      { level: "warning", message: "Listening Part 1 thiếu tệp audio.", sectionIndex: 0 },
    ])

    expect(
      computeExamIssues(
        makeExam({
          sections: [
            {
              ...baseListeningSection,
              mediaIds: ["img-map-1", "aud-1"],
              media: [
                {
                  id: "img-map-1",
                  url: "https://cdn.example/map.png",
                  type: "image",
                },
                {
                  id: "aud-1",
                  url: "https://cdn.example/part1.mp3",
                  type: "audio",
                },
              ],
            },
          ],
        })
      )
    ).toEqual([])
  })

  it("checks reading passage using both passageText and passageDoc", () => {
    const baseReading = makeExam()
    const withEmptyPassage = makeExam({
      sections: [
        {
          ...baseReading.sections[0],
          passageText: "   ",
          passageDoc: { type: "doc", content: [{ type: "paragraph", content: [] }] },
        },
      ],
    })
    expect(computeExamIssues(withEmptyPassage)).toEqual([
      { level: "warning", message: "Reading Passage 1 thiếu nội dung bài đọc.", sectionIndex: 0 },
    ])

    const withRichDocOnly = makeExam({
      sections: [
        {
          ...baseReading.sections[0],
          passageText: "",
          passageDoc: {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }],
          },
        },
      ],
    })
    expect(computeExamIssues(withRichDocOnly)).toEqual([])
  })

  it("warns when writing section does not have exactly 1 writing_task group", () => {
    const exam = makeExam({
      sections: [
        {
          id: "sec-w",
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          questionGroups: [
            {
              id: "g1",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [{ id: "q1", questionNumber: 1, prompt: "Prompt" }],
            },
          ],
        },
      ],
    })
    expect(computeExamIssues(exam)).toEqual([
      { level: "warning", message: "Writing Task 1 cần đúng 1 nhóm writing_task.", sectionIndex: 0 },
    ])
  })

  it("errors when openAt is greater than or equal to closeAt", () => {
    const equalDates = computeExamIssues(
      makeExam(),
      "2026-11-26T10:00",
      "2026-11-26T10:00"
    )
    expect(equalDates).toEqual([
      { level: "error", message: "Mở lúc phải trước Đóng lúc." },
    ])

    const reversedDates = computeExamIssues(
      makeExam(),
      "2026-11-26T12:00",
      "2026-11-26T10:00"
    )
    expect(reversedDates).toEqual([
      { level: "error", message: "Mở lúc phải trước Đóng lúc." },
    ])

    const validDates = computeExamIssues(
      makeExam(),
      "2026-11-26T08:00",
      "2026-11-26T10:00"
    )
    expect(validDates).toEqual([])
  })
})
