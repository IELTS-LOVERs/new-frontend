import type { CollectionDetailExam, CollectionTreeNode } from "@/lib/api/types"

export interface FlatCollectionNode {
  id: string
  name: string
  isRoot: boolean
  parentId: string | null
}

export interface CollectionExamGroup {
  testNumber: number
  items: CollectionDetailExam[]
}

export interface MoveTargetOption {
  id: string
  label: string
}

export function flattenCollectionTree(
  tree: readonly CollectionTreeNode[]
): FlatCollectionNode[] {
  const list: FlatCollectionNode[] = []
  for (const root of tree) {
    list.push({
      id: root._id,
      name: root.name,
      isRoot: true,
      parentId: null,
    })
    if (root.children) {
      for (const child of root.children) {
        list.push({
          id: child._id,
          name: child.name,
          isRoot: false,
          parentId: root._id,
        })
      }
    }
  }
  return list
}

export function resolveActiveCollectionId(
  selectedIdFromUrl: string | null,
  flatNodes: readonly FlatCollectionNode[]
): string | null {
  if (selectedIdFromUrl && flatNodes.some((n) => n.id === selectedIdFromUrl)) {
    return selectedIdFromUrl
  }
  if (flatNodes.length > 0) {
    return flatNodes[0].id
  }
  return null
}

export function filterCollectionTree(
  tree: readonly CollectionTreeNode[],
  search: string
): CollectionTreeNode[] {
  const q = search.toLowerCase().trim()
  if (!q) return [...tree]

  const result: CollectionTreeNode[] = []
  for (const root of tree) {
    const rootMatch = root.name.toLowerCase().includes(q)
    const matchedChildren = (root.children || []).filter((c) =>
      c.name.toLowerCase().includes(q)
    )
    if (rootMatch || matchedChildren.length > 0) {
      result.push({
        ...root,
        children: rootMatch ? root.children : matchedChildren,
      })
    }
  }
  return result
}

export function groupCollectionExamsByTest(
  exams: readonly CollectionDetailExam[]
): CollectionExamGroup[] {
  const groups = new Map<number, CollectionDetailExam[]>()
  for (const exam of exams) {
    const testNum = exam.curriculum?.testNumber ?? 1
    const existing = groups.get(testNum)
    if (existing) {
      existing.push(exam)
    } else {
      groups.set(testNum, [exam])
    }
  }

  return Array.from(groups.keys())
    .sort((a, b) => a - b)
    .map((testNumber) => ({
      testNumber,
      items: groups.get(testNumber) ?? [],
    }))
}

export function getMoveTargetCollections(
  tree: readonly CollectionTreeNode[],
  activeColId: string | null
): MoveTargetOption[] {
  const list: MoveTargetOption[] = []
  for (const root of tree) {
    const children = root.children || []
    if (children.length === 0 && root._id !== activeColId) {
      list.push({ id: root._id, label: root.name })
    }
    for (const child of children) {
      if (child._id !== activeColId) {
        list.push({ id: child._id, label: `${root.name} → ${child.name}` })
      }
    }
  }
  return list
}
