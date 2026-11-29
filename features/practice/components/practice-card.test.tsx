import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { PracticeCard } from "./practice-card"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

afterEach(() => {
  cleanup()
})

function makeItem(overrides: Partial<PracticeCatalogItem> = {}): PracticeCatalogItem {
  return {
    examId: "ex-1",
    title: "The History of Glassmaking",
    durationMinutes: 20,
    questionCount: 13,
    kind: "practice",
    skills: ["reading"],
    parts: [1],
    curriculum: { collectionName: "Cambridge 18", testNumber: 1, part: 1 },
    questionTypes: ["true_false_not_given", "matching_headings", "sentence_completion"],
    progress: { status: "not_started" },
    ...overrides,
  }
}

describe("PracticeCard (Elevation #5 Editorial Cover)", () => {
  it("renders typographic editorial header band without <img> when bannerUrl is absent", () => {
    const onStartPractice = vi.fn()
    const { container } = render(
      <PracticeCard
        item={makeItem()}
        isPremiumUser={false}
        onStartPractice={onStartPractice}
        onRequestUpgrade={vi.fn()}
      />
    )

    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector('[data-slot="practice-editorial-cover"]')).toBeTruthy()
    expect(screen.getByText("Passage 1")).toBeTruthy()
    expect(screen.getByText("Cambridge 18")).toBeTruthy()
    expect(screen.getByText("The History of Glassmaking")).toBeTruthy()
    expect(screen.getByText("TFNG")).toBeTruthy()
    expect(screen.getByText("Matching Headings")).toBeTruthy()
    expect(screen.getByText("Gap Filling")).toBeTruthy()
    expect(screen.getByText("20 phút · 13 câu")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Luyện ngay" }))
    expect(onStartPractice).toHaveBeenCalledTimes(1)
  })

  it("renders 16:10 image when bannerUrl is provided", () => {
    const { container } = render(
      <PracticeCard
        item={makeItem({
          skills: ["listening"],
          bannerUrl: "https://cdn.example.com/cover.jpg",
          curriculum: { collectionName: "Cambridge 18", testNumber: 1, part: 2 },
          parts: [2],
        })}
        isPremiumUser={false}
        onStartPractice={vi.fn()}
        onRequestUpgrade={vi.fn()}
      />
    )

    const img = container.querySelector("img")
    expect(img).toBeTruthy()
    expect(img?.getAttribute("src")).toBe("https://cdn.example.com/cover.jpg")
    expect(container.querySelector('[data-slot="practice-editorial-cover"]')).toBeNull()
    expect(screen.getByText("Part 2")).toBeTruthy()
  })

  it("triggers onStartPractice on 'Tiếp tục' when in_progress", () => {
    const onStartPractice = vi.fn()
    const item = makeItem({
      progress: { status: "in_progress", attemptId: "att-1" },
    })
    render(
      <PracticeCard
        item={item}
        isPremiumUser={false}
        onStartPractice={onStartPractice}
        onRequestUpgrade={vi.fn()}
      />
    )

    expect(screen.getByText("Đang làm dở")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }))
    expect(onStartPractice).toHaveBeenCalledWith(item)
  })
})
