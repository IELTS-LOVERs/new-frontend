import { describe, expect, it } from "vitest"
import {
  renormalizeSections,
  renumberEverything,
} from "./exam-builder-helpers"
import type { BuilderSection } from "@/lib/api/types"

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
})
