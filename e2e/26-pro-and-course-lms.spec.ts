import crypto from "node:crypto"
import { expect, test, type APIRequestContext } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN, disableFullscreenGate } from "./helpers"
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import {
  assertNoHorizontalOverflow,
  assertSingleWorkspaceHeader,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { currentAttemptId, openAs, submitAttempt, waitForExamEngine } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

const SEPAY_WEBHOOK_SECRET =
  process.env.E2E_SEPAY_WEBHOOK_SECRET ??
  process.env.SEPAY_WEBHOOK_SECRET ??
  "e2e-sepay-webhook-secret"

/**
 * Tạo PDF 1 trang hợp lệ (PDF 1.4 với bảng xref chuẩn byte-offset)
 * để vừa qua kiểm tra magic-bytes `%PDF-` của backend vừa render được trên pdfjs-dist `<canvas>`.
 */
function buildMinimalPdfBuffer(labelText = "IELTS LOVERs Protected Lesson PDF"): Buffer {
  const safeText = labelText.replace(/[()\\]/g, "")
  const streamContent = `BT /F1 16 Tf 72 720 Td (${safeText}) Tj ET`

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ]

  let pdf = "%PDF-1.4\n"
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"))
    pdf += obj
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8")
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += "0000000000 65535 f \n"
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(pdf, "utf8")
}

async function uploadTestPdf(
  request: APIRequestContext,
  token: string,
  filename: string,
  labelText?: string
): Promise<string> {
  const pdfBytes = buildMinimalPdfBuffer(labelText)
  const presign = await apiPost<{ mediaId: string; uploadUrl: string }>(
    request,
    "/api/media/presign",
    token,
    {
      filename,
      mimeType: "application/pdf",
      type: "document",
      size: pdfBytes.length,
    }
  )
  const putRes = await request.put(presign.uploadUrl, {
    headers: { "Content-Type": "application/pdf" },
    data: pdfBytes,
  })
  expect(
    putRes.ok(),
    `PUT PDF presigned URL thất bại (${putRes.status()})`
  ).toBeTruthy()
  await apiPost(request, `/api/media/${presign.mediaId}/confirm`, token)
  return presign.mediaId
}

function formatVietnamTimestamp(date = new Date()): string {
  const vnDate = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  const iso = vnDate.toISOString()
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)}`
}

interface SepayWebhookPayloadInput {
  id: number
  orderCode: string
  amountVnd: number
  transferContent: string
  accountNumber?: string
  referenceCode?: string
}

async function sendSignedSepayWebhook(
  request: APIRequestContext,
  input: SepayWebhookPayloadInput,
  secret = SEPAY_WEBHOOK_SECRET
): Promise<{ status: number; body: { success?: boolean; duplicate?: boolean; error?: { code?: string } } }> {
  const payload = {
    id: input.id,
    gateway: "MBBank",
    transactionDate: formatVietnamTimestamp(),
    accountNumber: input.accountNumber || "0123456789",
    code: input.orderCode,
    content: input.transferContent,
    transferType: "in",
    description: `BankAPINotify ${input.transferContent}`,
    transferAmount: input.amountVnd,
    referenceCode: input.referenceCode ?? `FT${input.id}`,
  }
  const rawBody = JSON.stringify(payload)
  const tsSec = String(Math.floor(Date.now() / 1000))
  const sigHex = crypto
    .createHmac("sha256", secret)
    .update(`${tsSec}.${rawBody}`)
    .digest("hex")

  const res = await request.post(`${API_ORIGIN}/api/billing/webhooks/sepay`, {
    headers: {
      "Content-Type": "application/json",
      "X-SePay-Timestamp": tsSec,
      "X-SePay-Signature": `sha256=${sigHex}`,
    },
    data: rawBody,
  })
  const body = (await res.json().catch(() => ({}))) as {
    success?: boolean
    duplicate?: boolean
    error?: { code?: string }
  }
  return { status: res.status(), body }
}

interface CreatedOrderResponse {
  orderCode: string
  amountVnd: number
  qrImageUrl: string
  bankInfo: {
    bankCode: string
    accountNumber: string
    accountName: string
    transferContent: string
  }
}

test.describe("Flow 26 — PRO Subscription (SePay VietQR) & Course LMS", () => {
  test("FREE user xem PRO lock/dialog -> /student/upgrade -> tạo đơn VietQR -> SePay HMAC webhook -> mở khóa PRO (Lesson steps, Dictionary, Vocabulary)", async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const suffix = uid("pro-upgrade")
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const admin = await loginViaApi(
      request,
      ACCOUNTS.admin.email,
      ACCOUNTS.admin.password
    )
    await apiPatch(
      request,
      `/api/users/${teacher.user.id}/teacher-profile`,
      admin.token,
      {
        mode: "full",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      }
    )

    const createdExamIds: string[] = []

    try {
      // 1. Tạo đề Reading Practice có preVocabulary để kiểm chứng bước Lesson + Dictionary + Vocabulary
      const practiceExam = await apiPost<{ id: string }>(
        request,
        "/api/exams",
        teacher.token,
        {
          title: `E2E PRO Unlock Practice ${suffix}`,
          description: "Đề Reading kiểm tra mở khóa bước học PRO, từ điển và từ vựng.",
          kind: "practice",
          scoringMode: "raw",
          durationMinutes: 20,
          sections: [
            {
              skill: "reading",
              part: 1,
              title: "Reading Passage 1",
              instructions: "Read and answer.",
              passageText:
                "Resilient coastal ecosystems mitigate severe climate fluctuations.",
              mediaIds: [],
              questionGroups: [
                {
                  groupType: "short_answer",
                  instructions: "Answer in one word.",
                  config: {},
                  questions: [
                    {
                      questionNumber: 1,
                      prompt: "What do resilient ecosystems mitigate?",
                      acceptedAnswers: ["fluctuations"],
                      points: 1,
                    },
                  ],
                },
              ],
            },
          ],
        }
      )
      createdExamIds.push(practiceExam.id)

      await apiPatch(request, `/api/exams/${practiceExam.id}/lesson`, teacher.token, {
        lessonContent: {
          preVocabulary: {
            introText: "Ôn nhanh từ vựng trọng tâm trước khi đọc bài.",
            cards: [
              {
                word: "mitigate",
                phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
                partOfSpeech: "verb",
                meaning: "làm giảm nhẹ",
                contextSentence:
                  "Resilient coastal ecosystems mitigate severe climate fluctuations.",
              },
            ],
          },
        },
      })
      await apiPatch(
        request,
        `/api/exams/${practiceExam.id}/resources`,
        teacher.token,
        {
          solutionNotes: `PRO detailed solution notes ${suffix}`,
        }
      )
      await apiPatch(request, `/api/exams/${practiceExam.id}/publish`, teacher.token)

      const student = await registerStudentViaApi(
        request,
        `${suffix}@e2e.test`,
        "Student@123",
        `PRO Flow Student ${suffix}`,
        { tier: "free" }
      )

      const subBefore = await apiGet<{
        hasProAccess: boolean
        accountTier: string
      }>(request, "/api/billing/subscription/me", student.token)

      await disableFullscreenGate(page)
      await openAs(page, student, "/student/practice")
      await assertSingleWorkspaceHeader(page, "/student/practice")

      // 2. Khi bật ENABLE_PREMIUM_TIERS, kiểm tra FREE user bị khóa PRO & thấy PracticeUpgradeDialog -> /student/upgrade
      if (!subBefore.hasProAccess) {
        const upgradeBtn = page.getByRole("button", {
          name: /Tài khoản Cơ bản · Nâng cấp/i,
        })
        await expect(upgradeBtn).toBeVisible({ timeout: 20_000 })
        await upgradeBtn.click()

        const upgradeDialog = page.getByRole("dialog")
        await expect(
          upgradeDialog.getByText("So sánh Tài khoản Cơ bản & Nâng cao")
        ).toBeVisible({ timeout: 10_000 })

        // Kiểm tra các endpoint PRO trả 403 PREMIUM_REQUIRED & skip pre_vocabulary cho FREE user
        const preLessonFree = await apiGet<{ steps: string[] }>(
          request,
          `/api/practice/exams/${practiceExam.id}/lesson/pre`,
          student.token
        )
        expect(preLessonFree.steps).not.toContain("pre_vocabulary")

        const dictLockedRes = await request.get(
          `${API_ORIGIN}/api/dictionary/lookup?q=mitigate&dir=en-vi`,
          { headers: { Authorization: `Bearer ${student.token}` } }
        )
        expect(dictLockedRes.status()).toBe(403)
        const dictLockedJson = (await dictLockedRes.json()) as {
          error?: { code?: string }
        }
        expect(dictLockedJson.error?.code).toBe("PREMIUM_REQUIRED")

        const vocabLockedRes = await request.post(`${API_ORIGIN}/api/vocabulary`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${student.token}`,
          },
          data: { word: "mitigate", meaning: "làm giảm nhẹ" },
        })
        expect(vocabLockedRes.status()).toBe(403)

        await upgradeDialog.getByRole("link", { name: "Nâng cấp PRO ngay" }).click()
        await page.waitForURL(/\/student\/upgrade$/, { timeout: 15_000 })
      } else {
        await page.goto("/student/upgrade")
      }

      // 3. Trang /student/upgrade: tạo đơn VietQR gói PRO 1 tháng
      await expect(page.getByText("PRO 1 tháng").first()).toBeVisible({
        timeout: 20_000,
      })
      await assertNoHorizontalOverflow(page, "/student/upgrade [1440x900]")

      const createOrderResPromise = page.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          new URL(res.url()).pathname === "/api/billing/orders"
      )
      await page.getByRole("button", { name: "Thanh toán VietQR" }).first().click()
      const createOrderRes = await createOrderResPromise
      expect(createOrderRes.status()).toBe(201)
      const createdOrderEnvelope = (await createOrderRes.json()) as {
        data: CreatedOrderResponse
      }
      const order = createdOrderEnvelope.data
      expect(order.orderCode).toMatch(/^[A-Z0-9]{6,20}$/)

      const checkoutDialog = page.getByRole("dialog")
      await expect(
        checkoutDialog.getByText(`Mã đơn: ${order.orderCode}`)
      ).toBeVisible({ timeout: 10_000 })
      await expect(
        checkoutDialog.locator(`img[alt*="Mã QR thanh toán đơn ${order.orderCode}"]`)
      ).toBeVisible()
      await expect(
        checkoutDialog.getByText("Đang chờ xác nhận tự động…")
      ).toBeVisible()

      // 4. Fail-closed check: webhook thiếu chữ ký phải bị từ chối 401
      const unsignedWebhookRes = await request.post(
        `${API_ORIGIN}/api/billing/webhooks/sepay`,
        {
          headers: { "Content-Type": "application/json" },
          data: JSON.stringify({
            id: 9990001,
            transferType: "in",
            transferAmount: order.amountVnd,
            code: order.orderCode,
          }),
        }
      )
      expect(unsignedWebhookRes.status()).toBe(401)

      // 5. Gửi SePay HMAC-SHA256 webhook hợp lệ (+ kiểm tra idempotent duplicate replay)
      const sepayTxnId = Date.now()
      const webhookOutcome = await sendSignedSepayWebhook(request, {
        id: sepayTxnId,
        orderCode: order.orderCode,
        amountVnd: order.amountVnd,
        transferContent: order.bankInfo.transferContent,
        accountNumber: order.bankInfo.accountNumber,
      })
      expect(
        webhookOutcome.status,
        `Webhook SePay bị từ chối (${webhookOutcome.status}): hãy đảm bảo E2E_SEPAY_WEBHOOK_SECRET khớp SEPAY_WEBHOOK_SECRET trên backend`
      ).toBe(200)
      expect(webhookOutcome.body.success).toBe(true)

      const replayOutcome = await sendSignedSepayWebhook(request, {
        id: sepayTxnId,
        orderCode: order.orderCode,
        amountVnd: order.amountVnd,
        transferContent: order.bankInfo.transferContent,
        accountNumber: order.bankInfo.accountNumber,
      })
      expect(replayOutcome.status).toBe(200)
      expect(replayOutcome.body).toMatchObject({ success: true, duplicate: true })

      // 6. VietQrCheckoutDialog tự poll và hiển thị "Thanh toán thành công!"
      await expect(
        checkoutDialog.getByText("Thanh toán thành công!")
      ).toBeVisible({ timeout: 15_000 })
      await checkoutDialog.getByRole("button", { name: "Đóng" }).click()
      await expect(checkoutDialog).toHaveCount(0)

      // 7. Kiểm tra hasProAccess đã mở khóa + NotificationBellPopover nhận thông báo PRO
      const subAfter = await apiGet<{
        hasProAccess: boolean
        accountTier: string
        proExpiresAt: string | null
      }>(request, "/api/billing/subscription/me", student.token)
      expect(subAfter.hasProAccess).toBe(true)
      expect(subAfter.accountTier).toBe("premium")
      expect(subAfter.proExpiresAt).toBeTruthy()

      const bellButton = page
        .locator('[data-slot="workspace-header"] button[aria-label*="Thông báo"]')
        .first()
      await expect(bellButton).toBeVisible({ timeout: 15_000 })
      await bellButton.click()
      await expect(
        page.getByText("Kích hoạt gói PRO thành công")
      ).toBeVisible({ timeout: 15_000 })

      // 8. Kiểm tra Lesson steps, Dictionary lookup & Vocabulary save đã mở khóa cho học viên
      const preLessonAfter = await apiGet<{ steps: string[] }>(
        request,
        `/api/practice/exams/${practiceExam.id}/lesson/pre`,
        student.token
      )
      expect(preLessonAfter.steps).toContain("pre_vocabulary")

      const dictUnlockedRes = await request.get(
        `${API_ORIGIN}/api/dictionary/lookup?q=mitigate&dir=en-vi`,
        { headers: { Authorization: `Bearer ${student.token}` } }
      )
      expect(dictUnlockedRes.status()).toBe(200)

      await page.goto(`/exam/start/practice/${practiceExam.id}`)
      const step1 = page.locator('[data-slot="pre-lesson-step1"]')
      await expect(step1).toBeVisible({ timeout: 20_000 })
      const saveBtn = step1.getByRole("button", { name: "Lưu từ mitigate" })
      await expect(saveBtn).toBeVisible()
      await saveBtn.click()
      await expect(
        step1.getByRole("button", { name: "Đã lưu mitigate" })
      ).toBeVisible({ timeout: 15_000 })

      monitor.assertClean()
    } finally {
      for (const examId of createdExamIds) {
        await apiDelete(request, `/api/exams/${examId}?force=true`, admin.token).catch(
          () => undefined
        )
      }
    }
  })

  test("Course LMS: Teacher tạo khóa học (isFreePreview, sequential, PDF, practiceExam) -> Student ghi danh -> ProtectedPdfViewer <canvas> (không download) -> mở khóa bài 2 -> NotificationBell -> Book Teacher Grading", async ({
    browser,
    request,
  }) => {
    test.setTimeout(240_000)
    const suffix = uid("lms-e2e")

    const admin = await loginViaApi(
      request,
      ACCOUNTS.admin.email,
      ACCOUNTS.admin.password
    )
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    await apiPatch(
      request,
      `/api/users/${teacher.user.id}/teacher-profile`,
      admin.token,
      {
        mode: "full",
        assignedClassIds: [],
        assignedStudentIds: [],
        canGradeWriting: true,
        canGradeSpeaking: true,
      }
    )

    const createdExamIds: string[] = []
    const uploadedMediaIds: string[] = []
    let createdCourseId: string | null = null

    try {
      // 1. Teacher chuẩn bị PDF tài liệu khóa học (SeaweedFS) và 1 đề Writing Practice để gắn vào bài học
      const pdfMediaId = await uploadTestPdf(
        request,
        teacher.token,
        `course-lesson-${suffix}.pdf`,
        `Protected Lesson Sheet ${suffix}`
      )
      uploadedMediaIds.push(pdfMediaId)

      const writingExam = await apiPost<{ id: string }>(
        request,
        "/api/exams",
        teacher.token,
        {
          title: `E2E Course Linked Writing ${suffix}`,
          description: "Đề Writing gắn vào bài học khóa video để test Practice + Book Grading.",
          kind: "practice",
          scoringMode: "raw",
          durationMinutes: 40,
          sections: [
            {
              skill: "writing",
              part: 2,
              title: "Writing Task 2",
              instructions: "Write an academic essay.",
              mediaIds: [],
              questionGroups: [
                {
                  groupType: "writing_task_2",
                  instructions: "Discuss both views.",
                  config: { minWords: 250, writingTaskType: "discussion" },
                  questions: [
                    {
                      questionNumber: 1,
                      prompt: `COURSE_WRITING_${suffix}: Online courses complement classroom instruction. Discuss both views.`,
                      acceptedAnswers: [],
                      points: 1,
                    },
                  ],
                },
              ],
            },
          ],
        }
      )
      createdExamIds.push(writingExam.id)
      await apiPatch(request, `/api/exams/${writingExam.id}/publish`, teacher.token)

      // 2. Teacher tạo khóa học mới qua /teacher/courses -> mở Course Builder thêm chương, bài học & xuất bản
      const teacherCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const teacherPage = await teacherCtx.newPage()
      const teacherMonitor = attachPageMonitors(teacherPage)

      const courseTitle = `E2E IELTS Course ${suffix}`
      const courseSlug = `e2e-ielts-course-${suffix}`.toLowerCase()

      await openAs(teacherPage, teacher, "/teacher/courses")
      await assertSingleWorkspaceHeader(teacherPage, "/teacher/courses")
      await teacherPage.getByRole("button", { name: "Tạo khóa học mới" }).first().click()

      const createModal = teacherPage.getByRole("dialog")
      await expect(
        createModal.getByRole("heading", { name: "Tạo khóa học video mới" })
      ).toBeVisible()
      await createModal.locator("#new-course-title").fill(courseTitle)
      await createModal.locator("#new-course-slug").fill(courseSlug)

      // Chọn mô hình bán lẻ qua VietQR + chế độ mở bài học tuần tự
      const selectTriggers = createModal.locator('[data-slot="select-trigger"]')
      await selectTriggers.nth(0).click()
      await teacherPage.getByRole("option", { name: "Bán lẻ qua VietQR" }).click()
      await createModal.locator("#new-course-price").fill("490000")

      await selectTriggers.nth(1).click()
      await teacherPage
        .getByRole("option", { name: "Học tuần tự (hoàn thành bài trước)" })
        .click()

      await createModal.getByRole("button", { name: "Tạo & Mở Builder" }).click()
      await teacherPage.waitForURL(/\/teacher\/courses\/[0-9a-f]{24}\/edit$/, {
        timeout: 20_000,
      })

      const builderUrlMatch = teacherPage.url().match(/\/teacher\/courses\/([0-9a-f]{24})\/edit$/)
      expect(builderUrlMatch?.[1]).toBeTruthy()
      createdCourseId = builderUrlMatch![1]

      // Tạo Chương 1 trên UI Course Builder
      await teacherPage.getByPlaceholder("Tên chương mới...").fill("Chương 1: Nền tảng cốt lõi")
      const createChapterResPromise = teacherPage.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          new URL(res.url()).pathname ===
            `/api/teacher/courses/${createdCourseId}/chapters`
      )
      await teacherPage.getByRole("button", { name: "Thêm chương" }).click()
      const createChapterRes = await createChapterResPromise
      expect(createChapterRes.status()).toBe(201)
      const chapterJson = (await createChapterRes.json()) as {
        data: { id?: string; _id?: string }
      }
      const chapterId = chapterJson.data.id ?? chapterJson.data._id
      expect(chapterId).toBeTruthy()

      // Tạo Bài 1 (isFreePreview, có PDF bảo mật & đề thực hành) và Bài 2 (bị khóa tuần tự)
      const lesson1 = await apiPost<{ id?: string; _id?: string }>(
        request,
        `/api/teacher/courses/${createdCourseId}/lessons`,
        teacher.token,
        {
          chapterId,
          title: `Bài 1: Mở đầu & Tài liệu (${suffix})`,
          order: 0,
          isFreePreview: true,
          video: {
            sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            durationSec: 120,
            completionThresholdPct: 80,
          },
          documents: [
            {
              title: `Tài liệu Bài 1 (${suffix})`,
              category: "class_material",
              mediaId: pdfMediaId,
              pageCount: 1,
            },
          ],
          practiceExamId: writingExam.id,
          requirePracticeSubmit: false,
          status: "published",
        }
      )
      const lesson1Id = lesson1.id ?? lesson1._id
      expect(lesson1Id).toBeTruthy()

      const lesson2 = await apiPost<{ id?: string; _id?: string }>(
        request,
        `/api/teacher/courses/${createdCourseId}/lessons`,
        teacher.token,
        {
          chapterId,
          title: `Bài 2: Kỹ thuật nâng cao (${suffix})`,
          order: 1,
          isFreePreview: false,
          video: {
            sourceUrl: "https://www.youtube.com/watch?v=9bZkp7q19f0",
            durationSec: 180,
            completionThresholdPct: 80,
          },
          documents: [],
          requirePracticeSubmit: false,
          status: "published",
        }
      )
      const lesson2Id = lesson2.id ?? lesson2._id
      expect(lesson2Id).toBeTruthy()

      // Xuất bản khóa học
      await apiPatch(
        request,
        `/api/teacher/courses/${createdCourseId}`,
        teacher.token,
        { status: "published" }
      )

      await teacherPage.reload()
      await expect(
        teacherPage.getByText(`Bài 1: Mở đầu & Tài liệu (${suffix})`)
      ).toBeVisible({ timeout: 20_000 })
      await expect(teacherPage.getByText("Học thử", { exact: true })).toBeVisible()
      await expect(teacherPage.getByText("1 PDF", { exact: true })).toBeVisible()
      await expect(
        teacherPage.getByText("Có bài thực hành", { exact: true })
      ).toBeVisible()

      teacherMonitor.assertClean()
      await teacherCtx.close()

      // 3. Học viên mới (FREE tường minh): xem catalog -> Học thử miễn phí Bài 1 -> mua VietQR -> mở Lesson 1 -> Ghi chú & Hỏi đáp -> hoàn thành mở Lesson 2
      const student = await registerStudentViaApi(
        request,
        `${suffix}-stu@e2e.test`,
        "Student@123",
        `Course Student ${suffix}`,
        { tier: "free" }
      )

      const studentCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const studentPage = await studentCtx.newPage()
      const studentMonitor = attachPageMonitors(studentPage)
      await disableFullscreenGate(studentPage)

      await openAs(studentPage, student, "/student/courses")
      await assertSingleWorkspaceHeader(studentPage, "/student/courses")
      await expect(studentPage.getByText(courseTitle).first()).toBeVisible({
        timeout: 20_000,
      })

      await studentPage.goto(`/student/courses/${courseSlug}`)
      await expect(
        studentPage.getByRole("heading", { name: courseTitle })
      ).toBeVisible({ timeout: 20_000 })
      await expect(
        studentPage.getByText("Học thử miễn phí").first()
      ).toBeVisible()

      // Kiểm tra API khóa bài 2 trước khi ghi danh & hoàn thành bài 1
      const lockedBeforeEnrollRes = await request.get(
        `${API_ORIGIN}/api/courses/${courseSlug}/lessons/${lesson2Id}`,
        { headers: { Authorization: `Bearer ${student.token}` } }
      )
      expect([401, 403]).toContain(lockedBeforeEnrollRes.status())

      // Học thử miễn phí Bài 1 (isFreePreview=true) TRƯỚC khi mua khóa học
      await studentPage.goto(`/student/courses/${courseSlug}/learn/${lesson1Id}`)
      await expect(studentPage.getByText("Học thử miễn phí").first()).toBeVisible({
        timeout: 20_000,
      })
      await expect(
        studentPage.locator('[data-slot="protected-pdf-surface"] canvas')
      ).toBeVisible({ timeout: 25_000 })
      // Quay lại trang giới thiệu khóa học để thanh toán VietQR
      await studentPage.goto(`/student/courses/${courseSlug}`)
      await expect(
        studentPage.getByRole("button", { name: /Đăng ký khóa học/ })
      ).toBeVisible({ timeout: 20_000 })

      // Mua khóa học bằng VietQR
      const courseOrderResPromise = studentPage.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          new URL(res.url()).pathname === "/api/billing/orders"
      )
      await studentPage
        .getByRole("button", { name: /Đăng ký khóa học/ })
        .click()
      const courseOrderRes = await courseOrderResPromise
      expect(courseOrderRes.status()).toBe(201)
      const courseOrder = (
        (await courseOrderRes.json()) as { data: CreatedOrderResponse }
      ).data

      const courseCheckoutDialog = studentPage.getByRole("dialog")
      await expect(
        courseCheckoutDialog.getByText(`Mã đơn: ${courseOrder.orderCode}`)
      ).toBeVisible({ timeout: 10_000 })

      const courseWebhookOutcome = await sendSignedSepayWebhook(request, {
        id: Date.now() + 1,
        orderCode: courseOrder.orderCode,
        amountVnd: courseOrder.amountVnd,
        transferContent: courseOrder.bankInfo.transferContent,
        accountNumber: courseOrder.bankInfo.accountNumber,
      })
      expect(courseWebhookOutcome.status).toBe(200)
      expect(courseWebhookOutcome.body.success).toBe(true)

      await expect(
        courseCheckoutDialog.getByText("Thanh toán thành công!")
      ).toBeVisible({ timeout: 15_000 })
      await courseCheckoutDialog.getByRole("button", { name: "Đóng" }).click()

      // Vào Lesson 1 từ nút "Bắt đầu học ngay"
      await studentPage.getByRole("link", { name: "Bắt đầu học ngay" }).click()
      await studentPage.waitForURL(
        new RegExp(`/student/courses/${courseSlug}/learn/${lesson1Id}$`),
        { timeout: 20_000 }
      )

      // Kiểm tra CourseSyllabusSidebar khóa Bài 2 theo chế độ sequential
      const desktopSidebar = studentPage.locator('aside[aria-label="Mục lục khóa học"]')
      await expect(desktopSidebar).toBeVisible({ timeout: 20_000 })
      const lockedLesson2Btn = desktopSidebar.locator(
        `button[disabled][aria-label*="Bài 2: Kỹ thuật nâng cao (${suffix}) (Bị khóa)"]`
      )
      await expect(lockedLesson2Btn).toBeVisible()

      // Kiểm tra ProtectedPdfViewer: render <canvas> từ Bearer proxy, có watermark động, KHÔNG có <a download>
      const pdfSurface = studentPage.locator('[data-slot="protected-pdf-surface"]')
      await expect(pdfSurface).toBeVisible({ timeout: 25_000 })
      const pdfCanvas = pdfSurface.locator("canvas")
      await expect(pdfCanvas).toBeVisible({ timeout: 25_000 })
      await expect
        .poll(async () => {
          return pdfCanvas.evaluate((el) => {
            const c = el as HTMLCanvasElement
            return c.width > 0 && c.height > 0
          })
        })
        .toBe(true)

      await expect(
        pdfSurface.getByText(`${student.user.email} · ${student.user.id}`).first()
      ).toBeVisible()
      await expect(pdfSurface.locator("a[download]")).toHaveCount(0)
      await expect(studentPage.locator("a[download]")).toHaveCount(0)

      // Kiểm tra Tab Thực hành gắn đề Writing Practice
      await studentPage.getByRole("tab", { name: "Thực hành" }).click()
      await expect(
        studentPage.getByText(`E2E Course Linked Writing ${suffix}`)
      ).toBeVisible()
      const practiceLink = studentPage.getByRole("link", {
        name: "Làm bài thực hành ngay",
      })
      await expect(practiceLink).toBeVisible()
      const practiceHref = await practiceLink.getAttribute("href")
      expect(practiceHref).toContain(`/exam/start/practice/${writingExam.id}`)
      expect(practiceHref).toContain("returnToCourse=")

      // Kiểm tra Tab Tóm tắt & Ghi chú + Tab Hỏi đáp bài học
      await studentPage.getByRole("tab", { name: /Tóm tắt & Ghi chú/i }).click()
      const noteInput = studentPage.locator("textarea").first()
      await expect(noteInput).toBeVisible({ timeout: 10_000 })
      await noteInput.fill(`Ghi chú bài 1 ${suffix}`)
      const saveNoteBtn = studentPage.getByRole("button", { name: /Lưu ghi chú/i })
      if (await saveNoteBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await saveNoteBtn.click()
      }

      await studentPage.getByRole("tab", { name: "Hỏi đáp" }).click()
      const qaInput = studentPage.locator("textarea").first()
      if (await qaInput.isVisible({ timeout: 10_000 }).catch(() => false)) {
        await qaInput.fill(`Câu hỏi bài 1 ${suffix}?`)
        const postQaBtn = studentPage.getByRole("button", { name: /Gửi câu hỏi|Đăng/i }).first()
        if (await postQaBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
          await postQaBtn.click()
          await expect(studentPage.getByText(`Câu hỏi bài 1 ${suffix}?`)).toBeVisible({
            timeout: 15_000,
          })
        }
      }

      // Đạt ngưỡng xem video >= 80% (100/120s) theo chuẩn #10.10 rồi hoàn thành Lesson 1 -> mở khóa Lesson 2
      await apiPatch(
        request,
        `/api/courses/${courseSlug}/lessons/${lesson1Id}/progress`,
        student.token,
        { watchedSec: 100, markCompleted: true }
      )
      await studentPage.reload()
      await expect(
        studentPage.getByText("Đã hoàn thành", { exact: true })
      ).toBeVisible({ timeout: 15_000 })

      const unlockedLesson2Link = desktopSidebar.locator(
        `a[href="/student/courses/${courseSlug}/learn/${lesson2Id}"]`
      )
      await expect(unlockedLesson2Link).toBeVisible({ timeout: 15_000 })
      await studentPage.getByRole("link", { name: "Bài tiếp theo" }).click()
      await studentPage.waitForURL(
        new RegExp(`/student/courses/${courseSlug}/learn/${lesson2Id}$`),
        { timeout: 20_000 }
      )
      await expect(
        studentPage.getByRole("heading", {
          name: `Bài 2: Kỹ thuật nâng cao (${suffix})`,
        })
      ).toBeVisible({ timeout: 15_000 })

      // Kiểm tra NotificationBellPopover trên WorkspaceHeaderBar
      const bellBtn = studentPage
        .locator('[data-slot="workspace-header"] button[aria-label*="Thông báo"]')
        .first()
      await expect(bellBtn).toBeVisible()
      await bellBtn.click()
      await expect(
        studentPage.getByText("Mở khóa khóa học thành công")
      ).toBeVisible({ timeout: 15_000 })
      await studentPage
        .getByRole("button", { name: "Đánh dấu đã đọc tất cả" })
        .click()

      // 4. Thực hành Writing liên kết khóa học -> nộp bài -> Đặt Giáo viên chấm (BookTeacherGradingButton)
      await studentPage.goto(practiceHref!)
      await studentPage.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
      await waitForExamEngine(studentPage)
      const attemptId = currentAttemptId(studentPage)

      await studentPage
        .getByPlaceholder(/Bắt đầu gõ bài viết Task 2/)
        .fill(
          `Essay ${suffix}: Online video courses combined with teacher feedback help learners progress steadily.`
        )
      await expect(
        studentPage.getByText("Đã lưu", { exact: true }).first()
      ).toBeVisible({ timeout: 20_000 })
      await submitAttempt(studentPage)

      await expect(studentPage).toHaveURL(
        new RegExp(`/student/results/${attemptId}`),
        { timeout: 20_000 }
      )

      const bookBtn = studentPage.getByRole("button", {
        name: "Gửi giáo viên chấm",
      })
      await expect(bookBtn).toBeVisible({ timeout: 20_000 })
      await bookBtn.click()

      const buyPackDialog = studentPage.getByRole("dialog")
      await expect(
        buyPackDialog.getByRole("heading", {
          name: "Mua lượt Giáo viên chấm bài",
        })
      ).toBeVisible({ timeout: 10_000 })

      const gradingOrderResPromise = studentPage.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          new URL(res.url()).pathname === "/api/billing/orders"
      )
      await buyPackDialog
        .getByRole("button", { name: "Chọn gói này" })
        .first()
        .click()
      const gradingOrderRes = await gradingOrderResPromise
      expect(gradingOrderRes.status()).toBe(201)
      const gradingOrder = (
        (await gradingOrderRes.json()) as { data: CreatedOrderResponse }
      ).data

      const gradingCheckoutDialog = studentPage.getByRole("dialog")
      await expect(
        gradingCheckoutDialog.getByText(`Mã đơn: ${gradingOrder.orderCode}`)
      ).toBeVisible({ timeout: 10_000 })

      const gradingWebhookOutcome = await sendSignedSepayWebhook(request, {
        id: Date.now() + 2,
        orderCode: gradingOrder.orderCode,
        amountVnd: gradingOrder.amountVnd,
        transferContent: gradingOrder.bankInfo.transferContent,
        accountNumber: gradingOrder.bankInfo.accountNumber,
      })
      expect(gradingWebhookOutcome.status).toBe(200)
      expect(gradingWebhookOutcome.body.success).toBe(true)

      await expect(
        gradingCheckoutDialog.getByText("Thanh toán thành công!")
      ).toBeVisible({ timeout: 15_000 })
      await gradingCheckoutDialog.getByRole("button", { name: "Đóng" }).click()

      // Xác nhận UI & API có TeacherGradingRequest ở trạng thái queued
      await expect(
        studentPage.getByText("Đã gửi giáo viên chấm").first()
      ).toBeVisible({ timeout: 15_000 })
      await expect(
        studentPage.getByRole("button", { name: "Hủy yêu cầu" })
      ).toBeVisible()

      const myGradingRequests = await apiGet<
        Array<{ attemptId: string; skill: string; status: string }>
      >(request, `/api/grading-requests/me?attemptId=${attemptId}`, student.token)
      expect(myGradingRequests).toHaveLength(1)
      expect(myGradingRequests[0]).toMatchObject({
        attemptId,
        skill: "writing",
        status: "queued",
      })

      // 5. Giáo viên chấm bài Writing qua API -> TeacherGradingRequest chuyển sang completed & bắn thông báo grading_done
      await apiPost(request, "/api/writing-reviews", teacher.token, {
        attemptId,
        task2: {
          score: 7.0,
          comment: `Nhận xét khóa học E2E ${suffix}: Lập luận mạch lạc.`,
        },
        generalFeedback: `Hoàn thành tốt ${suffix}.`,
      })

      const completedRequests = await apiGet<
        Array<{ attemptId: string; status: string }>
      >(request, `/api/grading-requests/me?attemptId=${attemptId}`, student.token)
      expect(completedRequests[0]?.status).toBe("completed")

      await studentPage.reload()
      const bellAfterGrading = studentPage
        .locator('[data-slot="workspace-header"] button[aria-label*="Thông báo"]')
        .first()
      await expect(bellAfterGrading).toBeVisible({ timeout: 15_000 })
      await bellAfterGrading.click()
      await expect(
        studentPage.getByText(/đã được giáo viên chấm/i).first()
      ).toBeVisible({ timeout: 15_000 })

      await assertNoHorizontalOverflow(
        studentPage,
        `/student/results/${attemptId} [1440x900]`
      )
      studentMonitor.assertClean()
      await studentCtx.close()
    } finally {
      if (createdCourseId) {
        await apiDelete(
          request,
          `/api/teacher/courses/${createdCourseId}`,
          admin.token
        ).catch(() => undefined)
      }
      for (const examId of createdExamIds) {
        await apiDelete(request, `/api/exams/${examId}?force=true`, admin.token).catch(
          () => undefined
        )
      }
      for (const mediaId of uploadedMediaIds) {
        await apiDelete(request, `/api/media/${mediaId}`, admin.token).catch(
          () => undefined
        )
      }
    }
  })
})
