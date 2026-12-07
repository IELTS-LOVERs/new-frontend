import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getPracticeCatalogApi, getPracticeTopicsApi } from "./practice"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
  downloadCsv: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getPracticeCatalogApi", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("gọi endpoint gốc khi không truyền tham số", async () => {
    mockClient.mockResolvedValueOnce({
      data: { items: [] },
    })

    await getPracticeCatalogApi()

    expect(mockClient).toHaveBeenCalledWith("/api/practice/catalog")
  })

  it("tuần tự hoá đầy đủ part, questionType, status, page, limit và bộ lọc có sẵn", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        items: [],
        pagination: { total: 0, page: 2, limit: 12, totalPages: 1 },
      },
    })

    await getPracticeCatalogApi({
      collectionName: "Cambridge 18",
      skill: "reading",
      part: 2,
      questionType: "true_false_not_given",
      status: "in_progress",
      search: "climate",
      page: 2,
      limit: 12,
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/practice/catalog?collectionName=Cambridge+18&skill=reading&part=2&questionType=true_false_not_given&status=in_progress&search=climate&page=2&limit=12"
    )
  })

  it("tuần tự hoá part=-1, questionTypes CSV, topic và sort", async () => {
    mockClient.mockResolvedValueOnce({
      data: { items: [] },
    })

    await getPracticeCatalogApi({
      skill: "reading",
      part: -1,
      questionTypes: ["matching_headings", "map_labelling"],
      topic: "education",
      sort: "popular",
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/practice/catalog?skill=reading&part=-1&questionTypes=matching_headings%2Cmap_labelling&topic=education&sort=popular"
    )
  })
})

describe("getPracticeTopicsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("gọi GET /api/practice/topics có hoặc không có skill", async () => {
    mockClient.mockResolvedValueOnce({ data: { items: [] } })
    await getPracticeTopicsApi()
    expect(mockClient).toHaveBeenLastCalledWith("/api/practice/topics")

    mockClient.mockResolvedValueOnce({ data: { items: [{ tag: "environment", count: 4 }] } })
    await getPracticeTopicsApi("speaking")
    expect(mockClient).toHaveBeenLastCalledWith("/api/practice/topics?skill=speaking")
  })
})
