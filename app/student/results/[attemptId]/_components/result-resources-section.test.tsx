import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import type { IExamPostSubmissionResources } from "@/lib/api/types"
import { ResultResourcesSection } from "./result-resources-section"

afterEach(() => {
  cleanup()
})

const sampleResources: IExamPostSubmissionResources = {
  solutionVideoUrl: "https://youtube.com/watch?v=dQw4w9WgXcQ",
  solutionDocumentUrl: "https://example.com/guide.pdf",
  solutionNotes: "Đọc kỹ đoạn 2 để tìm từ khóa paraphrase.",
  vocabularyItems: [
    {
      _id: "v1",
      word: "ubiquitous",
      phonetic: "/juːˈbɪk.wɪ.təs/",
      meaning: "có mặt ở khắp nơi",
      contextSentence: "Smartphones have become ubiquitous in modern classrooms.",
    },
  ],
}

describe("ResultResourcesSection", () => {
  it("strictly returns null when isScoreHidden=true even if resourcesLocked or resources exist", () => {
    const { container: lockedContainer } = render(
      <ResultResourcesSection
        isScoreHidden={true}
        resourcesLocked={true}
        resources={sampleResources}
      />
    )
    expect(lockedContainer.innerHTML).toBe("")

    const { container: unlockedContainer } = render(
      <ResultResourcesSection
        isScoreHidden={true}
        resourcesLocked={false}
        resources={sampleResources}
      />
    )
    expect(unlockedContainer.innerHTML).toBe("")
  })

  it("renders context vocabulary table and notes when isScoreHidden=false", () => {
    render(
      <ResultResourcesSection
        isScoreHidden={false}
        resourcesLocked={false}
        resources={sampleResources}
      />
    )

    expect(screen.getByText("Từ vựng ngữ cảnh trọng tâm")).toBeTruthy()
    expect(screen.getByText("ubiquitous")).toBeTruthy()
    expect(screen.getByText("có mặt ở khắp nơi")).toBeTruthy()
    expect(screen.getByText("Đọc kỹ đoạn 2 để tìm từ khóa paraphrase.")).toBeTruthy()
  })

  it("threads richMedia down to PostSubmissionResources for solutionNotesDoc images", () => {
    render(
      <ResultResourcesSection
        isScoreHidden={false}
        resourcesLocked={false}
        resources={{
          solutionNotesDoc: {
            type: "doc",
            content: [
              {
                type: "image",
                attrs: {
                  mediaId: "507f1f77bcf86cd799439088",
                  alt: "Sơ đồ học liệu",
                },
              },
            ],
          },
        }}
        richMedia={{
          "507f1f77bcf86cd799439088": "https://cdn.example.com/res-img.png",
        }}
      />
    )

    const img = screen.getByAltText("Sơ đồ học liệu") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/res-img.png")
  })
})
