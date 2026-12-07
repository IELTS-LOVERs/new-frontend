import { test, expect, type APIRequestContext, type Page } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN } from "./helpers"
import {
  apiGet,
  apiPatch,
  apiPost,
  loginViaApi,
  type ApiSession,
} from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) {
      const mask = -(crc & 1)
      crc = (crc >>> 1) ^ (0xedb88320 & mask)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function buildZip(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8")
    const crc = crc32(entry.data)

    const localHeader = Buffer.alloc(30)
    localHeader.writeUInt32LE(0x04034b50, 0)
    localHeader.writeUInt16LE(20, 4)
    localHeader.writeUInt16LE(0, 6)
    localHeader.writeUInt16LE(0, 8)
    localHeader.writeUInt16LE(0, 10)
    localHeader.writeUInt16LE(0, 12)
    localHeader.writeUInt32LE(crc, 14)
    localHeader.writeUInt32LE(entry.data.length, 18)
    localHeader.writeUInt32LE(entry.data.length, 22)
    localHeader.writeUInt16LE(nameBuf.length, 26)
    localHeader.writeUInt16LE(0, 28)

    localParts.push(localHeader, nameBuf, entry.data)

    const centralHeader = Buffer.alloc(46)
    centralHeader.writeUInt32LE(0x02014b50, 0)
    centralHeader.writeUInt16LE(20, 4)
    centralHeader.writeUInt16LE(20, 6)
    centralHeader.writeUInt16LE(0, 8)
    centralHeader.writeUInt16LE(0, 10)
    centralHeader.writeUInt16LE(0, 12)
    centralHeader.writeUInt16LE(0, 14)
    centralHeader.writeUInt32LE(crc, 16)
    centralHeader.writeUInt32LE(entry.data.length, 20)
    centralHeader.writeUInt32LE(entry.data.length, 24)
    centralHeader.writeUInt16LE(nameBuf.length, 28)
    centralHeader.writeUInt16LE(0, 30)
    centralHeader.writeUInt16LE(0, 32)
    centralHeader.writeUInt16LE(0, 34)
    centralHeader.writeUInt16LE(0, 36)
    centralHeader.writeUInt32LE(0, 38)
    centralHeader.writeUInt32LE(offset, 42)

    centralParts.push(centralHeader, nameBuf)
    offset += localHeader.length + nameBuf.length + entry.data.length
  }

  const centralDir = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralDir.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...localParts, centralDir, eocd])
}

/** Tạo DOCX PKZIP hợp lệ chứa bảng biểu (<w:tbl>) + đoạn đọc + câu hỏi. */
function makeSampleTableDocxBuffer(tag: string): Buffer {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>IELTS Reading Practice (${tag}): Clean Energy Transition</w:t></w:r></w:p>
    <w:p><w:r><w:t>Coastal cities invested heavily in solar power over the past decade.</w:t></w:r></w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Region</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Primary Source</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Coastal cities</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>[1] ________</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    <w:p><w:r><w:t>Question 1: Complete the table with NO MORE THAN TWO WORDS.</w:t></w:r></w:p>
  </w:body>
</w:document>`

  return buildZip([
    { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rels, "utf8") },
    { name: "word/document.xml", data: Buffer.from(docXml, "utf8") },
  ])
}

function escapePdfLiteral(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
}

/** Tạo tệp PDF 1.4 hợp lệ (có text đủ dài cho Text PDF, hoặc rỗng cho Scanned PDF Vision). */
function makePdfBuffer(pageTexts: string[]): Buffer {
  const objects: string[] = []
  const pageObjNums = pageTexts.map((_, i) => 4 + i * 2)

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageTexts.length} >>\nendobj\n`
  )
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  )

  for (let i = 0; i < pageTexts.length; i++) {
    const pageObj = 4 + i * 2
    const contentObj = pageObj + 1
    const text = escapePdfLiteral(pageTexts[i])
    const stream = text ? `BT\n/F1 12 Tf\n72 720 Td\n(${text}) Tj\nET` : ""
    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
    )
    objects.push(
      `${contentObj} 0 obj\n<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream\nendobj\n`
    )
  }

  const header = "%PDF-1.4\n"
  const parts: string[] = [header]
  const offsets: number[] = [0]
  let byteLen = Buffer.byteLength(header, "utf8")

  for (const obj of objects) {
    offsets.push(byteLen)
    parts.push(obj)
    byteLen += Buffer.byteLength(obj, "utf8")
  }

  const xrefOffset = byteLen
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`]
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`)
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  return Buffer.from([...parts, ...xrefLines, trailer].join(""), "utf8")
}

interface MockImportJob {
  id: string
  status: "uploaded" | "extracting" | "parsing" | "ready" | "failed" | "committed"
  sourceType: "docx" | "pdf"
  source: {
    mediaId: string
    mimeType: string
    originalName: string
    size: number
    pageCount?: number
    visionPageCount?: number
  }
  hints: { kind: "practice" | "mock"; skill?: "reading"; title?: string }
  extracted: {
    textChars: number
    pagesNeedingVision: number[]
    embeddedImageMediaIds: string[]
  }
  draft: {
    title: string
    kind: "practice" | "mock"
    durationMinutes: number
    sections: Array<{
      skill: "reading"
      part: number
      title: string
      instructions: string
      passageText: string
      passageDoc: {
        type: "doc"
        content: Array<Record<string, unknown>>
      }
      mediaIds: string[]
      questionGroups: Array<{
        groupType: "table_completion" | "short_answer"
        instructions: string
        config: Record<string, unknown>
        questions: Array<{
          questionNumber: number
          prompt: string
          acceptedAnswers: string[]
          points: number
          explanation: string
          explanationDoc: {
            type: "doc"
            content: Array<Record<string, unknown>>
          } | null
        }>
      }>
    }>
  }
  warnings: Array<{ path: string; code: string; message: string }>
  attemptCount: number
  pollCount: number
  examId?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

async function setupExamImportAiRoutes(
  page: Page,
  request: APIRequestContext,
  teacher: ApiSession,
  suffix: string
) {
  const jobs = new Map<string, MockImportJob>()
  let jobSeq = 0

  await page.route("**/api/ai/quota/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          items: {
            writing_feedback: {
              tier: "STAFF",
              daily: { used: 0, limit: null },
              monthly: { used: 0, limit: null },
              resetAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
            speaking_feedback: {
              tier: "STAFF",
              daily: { used: 0, limit: null },
              monthly: { used: 0, limit: null },
              resetAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
            dictionary_ai: {
              tier: "STAFF",
              daily: { used: 0, limit: null },
              monthly: { used: 0, limit: null },
              resetAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
            exam_import: {
              tier: "STAFF",
              daily: { used: 0, limit: null },
              monthly: { used: 0, limit: null },
              resetAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
          },
        },
      }),
    })
  })

  await page.route(/\/api\/exam-imports(?:\/.*)?(?:\?.*)?$/, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const pathname = url.pathname
    const method = req.method()

    // POST /api/exam-imports -> tạo job từ mediaId đã upload thật lên SeaweedFS
    if (pathname === "/api/exam-imports" && method === "POST") {
      const body = JSON.parse(req.postData() ?? "{}") as {
        mediaId: string
        sourceType: "docx" | "pdf"
        hints?: { kind?: "practice" | "mock"; skill?: "reading"; title?: string }
      }
      jobSeq += 1
      const jobId = `65f150000000000000000${String(jobSeq).padStart(3, "0")}`
      const hintTitle = body.hints?.title?.trim() || `Imported Exam ${jobSeq}`
      const isScanPdf = hintTitle.toLowerCase().includes("scan")
      const isDocx = body.sourceType === "docx"

      const initialExplanation = isDocx
        ? `Giải thích ban đầu từ DOCX (${suffix})`
        : isScanPdf
          ? `Giải thích OCR từ PDF scan (${suffix})`
          : `Giải thích từ PDF văn bản (${suffix})`

      const job: MockImportJob = {
        id: jobId,
        status: "parsing",
        sourceType: body.sourceType,
        source: {
          mediaId: body.mediaId,
          mimeType:
            body.sourceType === "docx"
              ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              : "application/pdf",
          originalName: isDocx
            ? `sample-table-${suffix}.docx`
            : isScanPdf
              ? `sample-scan-${suffix}.pdf`
              : `sample-text-${suffix}.pdf`,
          size: 2048,
          ...(body.sourceType === "pdf"
            ? { pageCount: 1, visionPageCount: isScanPdf ? 1 : 0 }
            : {}),
        },
        hints: {
          kind: body.hints?.kind ?? "practice",
          ...(body.hints?.skill ? { skill: body.hints.skill } : {}),
          title: hintTitle,
        },
        extracted: {
          textChars: isScanPdf ? 120 : 420,
          pagesNeedingVision: isScanPdf ? [1] : [],
          embeddedImageMediaIds: [],
        },
        draft: {
          title: hintTitle,
          kind: body.hints?.kind ?? "practice",
          durationMinutes: 20,
          sections: [
            {
              skill: "reading",
              part: 1,
              title: isDocx
                ? "Reading Passage 1 — Bảng năng lượng"
                : isScanPdf
                  ? "Reading Passage 1 — Scan OCR"
                  : "Reading Passage 1 — Text PDF",
              instructions: "Complete the questions below.",
              passageText:
                "Coastal cities invested heavily in solar power over the past decade.",
              passageDoc: {
                type: "doc",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: "Coastal cities invested heavily in solar power over the past decade.",
                      },
                    ],
                  },
                ],
              },
              mediaIds: [],
              questionGroups: [
                {
                  groupType: isDocx ? "table_completion" : "short_answer",
                  instructions: "Write NO MORE THAN TWO WORDS.",
                  config: isDocx
                    ? {
                        template:
                          "| Region | Primary Source |\n| --- | --- |\n| Coastal cities | [1] |",
                      }
                    : {},
                  questions: [
                    {
                      questionNumber: 1,
                      prompt: isDocx
                        ? "Primary energy source in coastal cities"
                        : "What energy source did coastal cities invest in?",
                      acceptedAnswers: isDocx ? [] : ["solar power"],
                      points: 1,
                      explanation: initialExplanation,
                      explanationDoc: {
                        type: "doc",
                        content: [
                          {
                            type: "paragraph",
                            content: [{ type: "text", text: initialExplanation }],
                          },
                        ],
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        warnings: isDocx
          ? [
              {
                path: "sections[0].questionGroups[0].questions[0].acceptedAnswers",
                code: "missing_answer",
                message: "Câu 1 chưa có đáp án đúng.",
              },
            ]
          : isScanPdf
            ? [
                {
                  path: "sections[0].questionGroups[0]",
                  code: "needs_image",
                  message: "Trang 1 là PDF scan — cần kiểm tra lại sơ đồ/nội dung.",
                },
              ]
            : [],
        attemptCount: 0,
        pollCount: 0,
        createdBy: teacher.user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      jobs.set(jobId, job)
      await route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            id: job.id,
            status: "uploaded",
            aiJobId: `65f160000000000000000${String(jobSeq).padStart(3, "0")}`,
            quota: {
              tier: "STAFF",
              daily: { used: jobSeq, limit: null },
              monthly: { used: jobSeq, limit: null },
              resetAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
          },
        }),
      })
      return
    }

    // GET /api/exam-imports
    if (pathname === "/api/exam-imports" && method === "GET") {
      const items = [...jobs.values()]
        .reverse()
        .map((j) => ({
          id: j.id,
          status: j.status,
          sourceType: j.sourceType,
          source: j.source,
          hints: j.hints,
          warningsCount: j.warnings.length,
          attemptCount: j.attemptCount,
          examId: j.examId,
          createdBy: j.createdBy,
          createdAt: j.createdAt,
          updatedAt: j.updatedAt,
        }))
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items,
            pagination: {
              page: 1,
              limit: 20,
              total: items.length,
              totalPages: 1,
            },
          },
        }),
      })
      return
    }

    // GET /api/exam-imports/:id
    const detailMatch = pathname.match(/^\/api\/exam-imports\/([^/]+)$/)
    if (detailMatch && method === "GET") {
      const job = jobs.get(detailMatch[1])
      if (!job) {
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            error: { code: "NOT_FOUND", message: "Không tìm thấy lượt nhập đề." },
          }),
        })
        return
      }
      job.pollCount += 1
      if (job.status === "parsing" && job.pollCount >= 1) {
        job.status = "ready"
        job.updatedAt = new Date().toISOString()
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: job }),
      })
      return
    }

    // PATCH /api/exam-imports/:id/draft
    const draftMatch = pathname.match(/^\/api\/exam-imports\/([^/]+)\/draft$/)
    if (draftMatch && method === "PATCH") {
      const job = jobs.get(draftMatch[1])
      if (!job) {
        await route.fulfill({ status: 404, body: "{}" })
        return
      }
      const body = JSON.parse(req.postData() ?? "{}") as {
        draft: MockImportJob["draft"]
      }
      job.draft = body.draft
      const firstQ = job.draft.sections?.[0]?.questionGroups?.[0]?.questions?.[0]
      if (firstQ && (firstQ.acceptedAnswers?.length ?? 0) > 0) {
        job.warnings = job.warnings.filter((w) => w.code !== "missing_answer")
      }
      job.updatedAt = new Date().toISOString()
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { draft: job.draft, warnings: job.warnings },
        }),
      })
      return
    }

    // POST /api/exam-imports/:id/commit -> tạo đề nháp THẬT qua POST /api/exams trên backend!
    const commitMatch = pathname.match(/^\/api\/exam-imports\/([^/]+)\/commit$/)
    if (commitMatch && method === "POST") {
      const job = jobs.get(commitMatch[1])
      if (!job) {
        await route.fulfill({ status: 404, body: "{}" })
        return
      }
      const body = JSON.parse(req.postData() ?? "{}") as { title?: string }
      const createPayload = {
        ...job.draft,
        title: body.title?.trim() || job.draft.title,
      }
      const created = await apiPost<{ id: string }>(
        request,
        "/api/exams",
        teacher.token,
        createPayload
      )
      job.status = "committed"
      job.examId = created.id
      job.updatedAt = new Date().toISOString()
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { examId: created.id },
        }),
      })
      return
    }

    await route.continue()
  })
}

test.describe("Flow 15 — AI Exam Importer (DOCX, Text PDF, Scan PDF, Preview/Commit & Grader RBAC)", () => {
  test("GV nhập đề DOCX/Text PDF/Scan PDF (upload thật SeaweedFS) → xem cảnh báo, sửa tên/đáp án/explanationDoc → Tạo đề nháp → mở Exam Builder", async ({
    page,
    request,
  }) => {
    test.setTimeout(150_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const suffix = uid("imp")
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    await setupExamImportAiRoutes(page, request, teacher, suffix)

    // 1. Từ /teacher/materials/exams → bấm "Nhập đề từ file (AI)" → /teacher/materials/import
    await openAs(page, teacher, "/teacher/materials/exams")
    const importLink = page.getByRole("link", { name: "Nhập đề từ file (AI)" })
    await expect(importLink).toBeVisible({ timeout: 20_000 })
    await importLink.click()
    await page.waitForURL(/\/teacher\/materials\/import$/, { timeout: 20_000 })
    await expect(
      page.getByRole("heading", { name: "Nhập đề từ file (AI)" })
    ).toBeVisible()

    // Helper upload 1 fixture qua Dropzone (upload thật presign -> SeaweedFS PUT -> confirm)
    async function uploadFixtureAndOpenPreview(opts: {
      filename: string
      mimeType: string
      buffer: Buffer
      titleHint: string
    }) {
      const fileInput = page.getByLabel("Chọn tệp đề thi PDF hoặc DOCX")
      await fileInput.setInputFiles({
        name: opts.filename,
        mimeType: opts.mimeType,
        buffer: opts.buffer,
      })
      await expect(page.getByText(opts.filename)).toBeVisible({ timeout: 10_000 })
      await page.getByLabel("Tiêu đề gợi ý (tùy chọn)").fill(opts.titleHint)
      await page.getByRole("button", { name: "Phân tích đề thi bằng AI" }).click()
      await page.waitForURL(/\/teacher\/materials\/import\/[^/]+$/, {
        timeout: 25_000,
      })
      await expect(page.getByLabel("Tên đề thi nháp")).toBeVisible({
        timeout: 20_000,
      })
    }

    // 2A. Format 1: Text PDF
    const textPdfBuf = makePdfBuffer([
      `IELTS Reading Practice Text PDF ${suffix}. Coastal cities invested heavily in solar power over the past decade. Question 1: What energy source did coastal cities invest in?`,
    ])
    await uploadFixtureAndOpenPreview({
      filename: `text-reading-${suffix}.pdf`,
      mimeType: "application/pdf",
      buffer: textPdfBuf,
      titleHint: `Text PDF ${suffix}`,
    })
    await expect(
      page.getByText("Không có cảnh báo nào. Sẵn sàng tạo đề nháp.")
    ).toBeVisible()

    // 2B. Format 2: Scanned PDF (Vision OCR)
    await page.getByRole("link", { name: "Danh sách nhập đề" }).click()
    await page.waitForURL(/\/teacher\/materials\/import$/, { timeout: 15_000 })

    const scanPdfBuf = makePdfBuffer([""])
    await uploadFixtureAndOpenPreview({
      filename: `scan-reading-${suffix}.pdf`,
      mimeType: "application/pdf",
      buffer: scanPdfBuf,
      titleHint: `Scan PDF ${suffix}`,
    })
    await expect(
      page.getByText("Trang 1 là PDF scan — cần kiểm tra lại sơ đồ/nội dung.").first()
    ).toBeVisible()

    // 2C. Format 3: DOCX có bảng & câu hỏi thiếu đáp án → chỉnh sửa & commit thành đề nháp thật
    await page.getByRole("link", { name: "Danh sách nhập đề" }).click()
    await page.waitForURL(/\/teacher\/materials\/import$/, { timeout: 15_000 })

    const docxBuf = makeSampleTableDocxBuffer(suffix)
    await uploadFixtureAndOpenPreview({
      filename: `table-reading-${suffix}.docx`,
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: docxBuf,
      titleHint: `DOCX Table ${suffix}`,
    })

    // Kiểm tra cảnh báo missing_answer & click nhảy tới nhóm câu hỏi
    const warnBtn = page.getByRole("button", {
      name: /Câu 1 chưa có đáp án đúng/,
    })
    await expect(warnBtn).toBeVisible()
    await warnBtn.click()

    // Sửa tên đề thi nháp
    const editedTitle = `DOCX Edited Draft ${suffix}`
    await page.getByLabel("Tên đề thi nháp").fill(editedTitle)

    // Sửa đáp án câu 1 -> cảnh báo missing_answer biến mất
    const answerInput = page.getByPlaceholder(/VD: (medicinal|two decades)/).first()
    await answerInput.fill("solar power")

    // Sửa giải thích đáp án (explanationDoc)
    const editedExplanation = `Theo đoạn 1, solar power là đáp án đúng (${suffix}).`
    const explanationEditor = page.getByLabel("Giải thích đáp án câu 1")
    await explanationEditor.click()
    await explanationEditor.fill(editedExplanation)

    // Chờ autosave hoàn tất (debounce 300ms editor + 1500ms layout)
    await expect(page.getByText("Đã lưu nháp")).toBeVisible({ timeout: 15_000 })
    await expect(
      page.getByText("Không có cảnh báo nào. Sẵn sàng tạo đề nháp.")
    ).toBeVisible()

    // 3. Bấm "Tạo đề nháp" -> redirect /teacher/exams/[examId]/edit & kiểm tra dữ liệu thật
    await page.getByRole("button", { name: "Tạo đề nháp" }).click()
    await page.waitForURL(/\/teacher\/exams\/([^/]+)\/edit$/, { timeout: 20_000 })
    const examId = page.url().match(/\/teacher\/exams\/([^/]+)\/edit$/)![1]

    await expect(page.locator("header input").first()).toHaveValue(editedTitle, {
      timeout: 20_000,
    })
    await expect(page.getByText("Nháp", { exact: true }).first()).toBeVisible()
    await expect(
      page.getByPlaceholder(/VD: (medicinal|two decades)/).first()
    ).toHaveValue("solar power")
    await expect(page.getByLabel("Giải thích đáp án câu 1")).toContainText(
      editedExplanation
    )

    // Xác nhận persisted explanationDoc trên MongoDB qua API thật
    const persistedExam = await apiGet<{
      id: string
      title: string
      status: string
      sections: Array<{
        questionGroups: Array<{
          questions: Array<{
            acceptedAnswers: string[]
            explanation?: string
            explanationDoc?: { type: string; content?: unknown[] } | null
          }>
        }>
      }>
    }>(request, `/api/exams/${examId}`, teacher.token)

    expect(persistedExam.title).toBe(editedTitle)
    expect(persistedExam.status).toBe("draft")
    const q1 = persistedExam.sections[0]?.questionGroups[0]?.questions[0]
    expect(q1?.acceptedAnswers).toEqual(["solar power"])
    expect(q1?.explanation).toContain(editedExplanation)
    expect(q1?.explanationDoc?.type).toBe("doc")

    monitor.assertClean()
  })

  test("GV chuyên chấm (grader) bị chặn khỏi /teacher/materials/import (redirect) & nhận 403 TEACHER_MODE_FORBIDDEN từ API", async ({
    browser,
    request,
  }) => {
    test.setTimeout(90_000)
    const suffix = uid("imp-grader")
    const admin = await loginViaApi(
      request,
      ACCOUNTS.admin.email,
      ACCOUNTS.admin.password
    )

    const graderEmail = `${suffix}@e2e.test`
    const createdTeacher = await apiPost<{ id: string }>(
      request,
      "/api/users",
      admin.token,
      {
        email: graderEmail,
        password: "Teacher@123",
        fullName: `Grader Import ${seq}`,
        role: "teacher",
      }
    )
    await apiPatch(
      request,
      `/api/users/${createdTeacher.id}/teacher-profile`,
      admin.token,
      {
        mode: "grader",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      }
    )

    const grader = await loginViaApi(request, graderEmail, "Teacher@123")

    // 1. API RBAC thật (không mock): GET & POST /api/exam-imports -> 403 TEACHER_MODE_FORBIDDEN
    const listRes = await request.get(`${API_ORIGIN}/api/exam-imports`, {
      headers: { Authorization: `Bearer ${grader.token}` },
    })
    expect(listRes.status()).toBe(403)
    const listBody = (await listRes.json()) as {
      error?: { code?: string }
    }
    expect(listBody.error?.code).toBe("TEACHER_MODE_FORBIDDEN")

    const createRes = await request.post(`${API_ORIGIN}/api/exam-imports`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${grader.token}`,
      },
      data: {
        sourceType: "text",
        rawText: "Sample reading text for grader check.",
        hints: { kind: "practice" },
      },
    })
    expect(createRes.status()).toBe(403)
    const createBody = (await createRes.json()) as {
      error?: { code?: string }
    }
    expect(createBody.error?.code).toBe("TEACHER_MODE_FORBIDDEN")

    // 2. UI Route Guard: mở /teacher/materials/import bị redirect ra ngoài (không hiển thị trang import)
    const graderCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const graderPage = await graderCtx.newPage()
    const monitor = attachPageMonitors(graderPage)

    await openAs(graderPage, grader, "/teacher/materials/import")
    await graderPage.waitForURL(
      (url) => !url.pathname.startsWith("/teacher/materials"),
      { timeout: 20_000 }
    )
    await expect(
      graderPage.getByRole("heading", { name: "Nhập đề từ file (AI)" })
    ).toHaveCount(0)

    monitor.assertClean()
    await graderCtx.close()
  })
})
