import {
  IconBook,
  IconHeadphones,
  IconLayoutGrid,
  IconPencil,
} from "@tabler/icons-react"
import {
  buildPracticeBookFacets,
  sortPracticeItems,
  type PracticeSortMode,
} from "@/features/practice/lib/practice-grouping"
import type { ExamListItem } from "@/lib/api/types"

export const STATUS_TABS = [
  { value: "all", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "published", label: "Đã xuất bản" },
  { value: "closed", label: "Đã đóng" },
] as const

export const SKILL_TABS = [
  { value: "reading", label: "Reading", icon: IconBook },
  { value: "listening", label: "Listening", icon: IconHeadphones },
  { value: "writing", label: "Writing", icon: IconPencil },
  { value: "all", label: "Tất cả", icon: IconLayoutGrid },
] as const

export const SORT_OPTIONS = [
  { value: "date_desc", label: "Ngày đăng: Mới nhất" },
  { value: "date_asc", label: "Ngày đăng: Cũ nhất" },
  { value: "title_asc", label: "Theo tên: A → Z" },
  { value: "title_desc", label: "Theo tên: Z → A" },
  { value: "collection_asc", label: "Bộ đề (A → Z)" },
] as const

/** Nhóm bộ đề phổ biến luôn có trong bộ lọc, kể cả khi trang hiện tại trống. */
export const KNOWN_BOOK_GROUPS = [
  "Cambridge",
  "Vol",
  "Road to IELTS",
  "Actual Test",
] as const

export const PRACTICE_PAGE_SIZE = 20

export function toPracticeSortMode(sort: string): PracticeSortMode {
  if (sort === "date_asc" || sort === "title_asc" || sort === "title_desc") {
    return sort
  }
  if (sort === "collection_asc") {
    return "curriculum"
  }
  return "date_desc"
}

/**
 * Sắp xếp danh sách bài luyện tập phía client, nhưng giữ nguyên thứ tự trả về
 * từ server khi người dùng chọn `collection_asc` ở chế độ bảng phẳng (!grouped).
 */
export function orderPracticeCatalogItems(
  items: readonly ExamListItem[],
  sort: string,
  grouped: boolean
): ExamListItem[] {
  if (sort === "collection_asc" && !grouped) {
    return [...items]
  }
  return sortPracticeItems(items, toPracticeSortMode(sort))
}

export function buildPracticeGroupOptions(
  items: readonly ExamListItem[]
): string[] {
  const customGroups = buildPracticeBookFacets(items)
    .filter((facet) => facet.group.key.startsWith("custom:"))
    .map((facet) => facet.group.label)
  return Array.from(new Set<string>([...KNOWN_BOOK_GROUPS, ...customGroups]))
}
