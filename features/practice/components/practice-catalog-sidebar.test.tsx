import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { CollectionTreeNode } from "@/lib/api/types"
import { PracticeCatalogSidebar } from "./practice-catalog-sidebar"

afterEach(() => {
  cleanup()
})

const sampleTree: CollectionTreeNode[] = [
  {
    _id: "cam-root",
    name: "Cambridge IELTS",
    orderIndex: 0,
    examCount: 16,
    directExamCount: 0,
    readingCount: 16,
    listeningCount: 8,
    writingCount: 4,
    children: [
      {
        _id: "cam-18",
        name: "Cambridge 18",
        parentId: "cam-root",
        orderIndex: 0,
        examCount: 8,
        readingCount: 8,
        listeningCount: 4,
        writingCount: 2,
      },
    ],
  },
]

const baseProps = {
  activeSkill: "reading" as const,
  onSelectSkill: vi.fn(),
  subPart: 0,
  onSelectSubPart: vi.fn(),
  collectionName: "",
  collectionOptions: [{ value: "Cambridge 18", label: "Cambridge 18" }],
  collectionTree: sampleTree,
  onSelectCollectionName: vi.fn(),
}

describe("PracticeCatalogSidebar", () => {
  it("renders skills, part radios, and collection tree", () => {
    const onSelectSkill = vi.fn()
    const onSelectSubPart = vi.fn()
    const onSelectCollectionName = vi.fn()

    render(
      <PracticeCatalogSidebar
        {...baseProps}
        onSelectSkill={onSelectSkill}
        onSelectSubPart={onSelectSubPart}
        onSelectCollectionName={onSelectCollectionName}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Listening" }))
    expect(onSelectSkill).toHaveBeenCalledWith("listening")

    fireEvent.click(screen.getByRole("radio", { name: "Passage 2" }))
    expect(onSelectSubPart).toHaveBeenCalledWith(2)

    expect(screen.queryByRole("button", { name: /Cambridge 18/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Cambridge IELTS/ }))
    expect(onSelectCollectionName).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: /Cambridge 18/ }))
    expect(onSelectCollectionName).toHaveBeenCalledWith("Cambridge 18")
  })

  it("shows Task radios when activeSkill is writing", () => {
    render(<PracticeCatalogSidebar {...baseProps} activeSkill="writing" />)
    expect(screen.getByRole("radio", { name: "Task 1" })).toBeTruthy()
  })
})
