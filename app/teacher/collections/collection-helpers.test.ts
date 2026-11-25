import { describe, expect, it } from "vitest"
import type { CollectionDetailExam, CollectionTreeNode } from "@/lib/api/types"
import {
  filterCollectionTree,
  flattenCollectionTree,
  getMoveTargetCollections,
  groupCollectionExamsByTest,
  resolveActiveCollectionId,
} from "./collection-helpers"

const makeTree = (): CollectionTreeNode[] => [
  {
    _id: "root-cam",
    name: "Cambridge",
    orderIndex: 0,
    examCount: 5,
    directExamCount: 0,
    readingCount: 3,
    listeningCount: 2,
    writingCount: 0,
    children: [
      {
        _id: "cam-8",
        name: "Cam 8",
        parentId: "root-cam",
        orderIndex: 0,
        examCount: 3,
        readingCount: 2,
        listeningCount: 1,
        writingCount: 0,
      },
      {
        _id: "cam-9",
        name: "Cam 9",
        parentId: "root-cam",
        orderIndex: 1,
        examCount: 2,
        readingCount: 1,
        listeningCount: 1,
        writingCount: 0,
      },
    ],
  },
  {
    _id: "root-vol",
    name: "Vol 1",
    orderIndex: 1,
    examCount: 2,
    directExamCount: 2,
    readingCount: 2,
    listeningCount: 0,
    writingCount: 0,
    children: [],
  },
]

const makeExam = (id: string, testNumber?: number): CollectionDetailExam => ({
  _id: id,
  title: `Exam ${id}`,
  kind: "practice",
  scoringMode: "band",
  status: "published",
  durationMinutes: 20,
  sections: [{ _id: `s-${id}`, skill: "reading", part: 1 }],
  curriculum: testNumber === undefined ? undefined : { testNumber },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
})

describe("flattenCollectionTree", () => {
  it("flattens roots and nested children in order with parent metadata", () => {
    const flat = flattenCollectionTree(makeTree())
    expect(flat).toEqual([
      { id: "root-cam", name: "Cambridge", isRoot: true, parentId: null },
      { id: "cam-8", name: "Cam 8", isRoot: false, parentId: "root-cam" },
      { id: "cam-9", name: "Cam 9", isRoot: false, parentId: "root-cam" },
      { id: "root-vol", name: "Vol 1", isRoot: true, parentId: null },
    ])
  })

  it("returns empty array for empty tree", () => {
    expect(flattenCollectionTree([])).toEqual([])
  })
})

describe("resolveActiveCollectionId", () => {
  it("returns URL id when it exists in flattened nodes", () => {
    const flat = flattenCollectionTree(makeTree())
    expect(resolveActiveCollectionId("cam-9", flat)).toBe("cam-9")
  })

  it("falls back to first node when URL id is missing or stale", () => {
    const flat = flattenCollectionTree(makeTree())
    expect(resolveActiveCollectionId(null, flat)).toBe("root-cam")
    expect(resolveActiveCollectionId("unknown-id", flat)).toBe("root-cam")
  })

  it("returns null when tree is empty", () => {
    expect(resolveActiveCollectionId("cam-8", [])).toBeNull()
  })
})

describe("filterCollectionTree", () => {
  it("returns full tree when search is blank", () => {
    const tree = makeTree()
    expect(filterCollectionTree(tree, "   ")).toHaveLength(2)
  })

  it("keeps all children when root matches", () => {
    const filtered = filterCollectionTree(makeTree(), "cambridge")
    expect(filtered).toHaveLength(1)
    expect(filtered[0]._id).toBe("root-cam")
    expect(filtered[0].children).toHaveLength(2)
  })

  it("keeps only matching children when only child matches", () => {
    const filtered = filterCollectionTree(makeTree(), "cam 9")
    expect(filtered).toHaveLength(1)
    expect(filtered[0].children.map((c) => c._id)).toEqual(["cam-9"])
  })

  it("returns empty when nothing matches", () => {
    expect(filterCollectionTree(makeTree(), "ielts-xyz")).toEqual([])
  })
})

describe("groupCollectionExamsByTest", () => {
  it("groups exams by curriculum.testNumber ascending and defaults missing testNumber to 1", () => {
    const grouped = groupCollectionExamsByTest([
      makeExam("e3", 3),
      makeExam("e1-default"),
      makeExam("e1-explicit", 1),
      makeExam("e2", 2),
    ])

    expect(grouped.map((g) => g.testNumber)).toEqual([1, 2, 3])
    expect(grouped[0].items.map((i) => i._id)).toEqual(["e1-default", "e1-explicit"])
    expect(grouped[1].items.map((i) => i._id)).toEqual(["e2"])
    expect(grouped[2].items.map((i) => i._id)).toEqual(["e3"])
  })
})

describe("getMoveTargetCollections", () => {
  it("lists only leaf collections (roots without children and all children) excluding activeColId", () => {
    const targets = getMoveTargetCollections(makeTree(), "cam-8")
    expect(targets).toEqual([
      { id: "cam-9", label: "Cambridge → Cam 9" },
      { id: "root-vol", label: "Vol 1" },
    ])
  })

  it("excludes active leaf root when activeColId is a leaf root", () => {
    const targets = getMoveTargetCollections(makeTree(), "root-vol")
    expect(targets).toEqual([
      { id: "cam-8", label: "Cambridge → Cam 8" },
      { id: "cam-9", label: "Cambridge → Cam 9" },
    ])
  })
})
