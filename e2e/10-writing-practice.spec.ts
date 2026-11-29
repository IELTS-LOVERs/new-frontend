import { test, expect } from "@playwright/test"
import { apiGet, apiPatch, apiPost, loginViaApi, registerStudentViaApi } from "./support/api"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs, startExamViaDialog, submitAttempt } from "./support/exam"

/**
 * Flow 10 — Luyện tập Writing đầu-cuối (giáo viên chấm, không chấm tự động).
 *
 * 1. Giáo viên tạo bài luyện tập Writing (kind=practice) và xuất bản.
 * 2. Học sinh lọc tab Writing (`role="radio"`), mở `PracticeHistoryDrawer`,
 *    kiểm tra lobby `/exam/start/practice/[id]` (`/\d+ bài viết/`),
 *    mở `<StartExamDialog />` từ nút `"Luyện ngay"`, dùng `Khung 4 đoạn` (serialize `\n\n`), & nộp.
 * 3. Trang `/student/results/[attemptId]?justSubmitted=1` hiển thị banner &
 *    trạng thái `"Bài Writing đang chờ giáo viên chấm"`, KHÔNG hiện 0/0.
 * 4. Bài nộp xuất hiện trong `"Chờ chấm Writing"`; giáo viên chấm bằng `"Lưu & Chuyển bài kế"`; HS thấy điểm.
 */

const TEACHER = { email: "teacher@ielts.com", password: "Teacher@123" } as const

let seq = 0
function uniqueSuffix(): string {
  seq += 1
  return `e2e-writing-${Date.now().toString(36)}-${seq}`
}

/** Tạo bài luyện Writing đã xuất bản + một học sinh mới (chưa cần lớp). */
async function setupWritingPractice(request: Parameters<typeof apiGet>[0]) {
  const suffix = uniqueSuffix()
  const teacher = await loginViaApi(request, TEACHER.email, TEACHER.password)

  const exam = await apiPost<{ id: string; title: string }>(request, "/api/exams", teacher.token, {
    title: `E2E Writing Practice ${suffix}`,
    description: "Bài luyện Writing E2E (giáo viên chấm).",
    kind: "practice",
    durationMinutes: 40,
    sections: [
      {
        skill: "writing",
        part: 2,
        title: "Writing Task 2",
        instructions: "Write at least 250 words.",
        mediaIds: [],
        questionGroups: [
          {
            groupType: "writing_task_2",
            instructions: "Write at least 250 words.",
            config: { minWords: 250 },
            questions: [
              {
                questionNumber: 1,
                prompt: `E2E_WRITING_PROMPT ${suffix} Some people think technology isolates us. Discuss both views.`,
                acceptedAnswers: [],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
  })
  await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

  const student = await registerStudentViaApi(
    request,
    `${suffix}@e2e.test`,
    "Student@123",
    `E2E Writing Student ${suffix}`
  )

  return { teacher, student, examId: exam.id as string, examTitle: exam.title as string, suffix }
}

test.describe("Flow 10 — Luyện tập Writing (giáo viên chấm)", () => {
  test("HS lọc Writing, mở StartExamDialog, Khung 4 đoạn, nộp; kết quả không 0/0; GV chấm", async ({
    page,
    request,
  }) => {
    const scenario = await setupWritingPractice(request)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    // ── 1. Học sinh mở /student/practice, chọn radio "Writing", lọc & mở Lịch sử ──
    await openAs(page, scenario.student, "/student/practice")
    await page.getByRole("radio", { name: "Writing", exact: true }).click()

    // Kiểm tra bộ lọc search & PracticeHistoryDrawer.
    await page.getByPlaceholder("Tìm đề luyện tập...").fill(scenario.examTitle)
    const row = page.locator('[data-slot="practice-writing-row"]', {
      hasText: scenario.examTitle,
    }).first()
    await expect(row).toBeVisible({ timeout: 30_000 })
    await expect(row.getByText("Task 2", { exact: true })).toBeVisible()

    // Kiểm tra PracticeHistoryDrawer mở từ "Lịch sử luyện tập".
    await page.getByRole("button", { name: "Lịch sử luyện tập" }).click()
    const historySheet = page.getByRole("dialog")
    await expect(historySheet.getByText("Lịch sử luyện tập · Writing")).toBeVisible()
    await expect(historySheet.getByRole("link", { name: /Xem toàn bộ lịch sử/ })).toHaveAttribute(
      "href",
      "/student/progress?tab=history"
    )
    await page.keyboard.press("Escape")

    // ── 2. Kiểm tra deep-link lobby hiển thị đúng cấu trúc /\d+ bài viết/ ──
    await page.goto(`/exam/start/practice/${scenario.examId}`)
    await expect(page.getByText("Writing", { exact: true }).first()).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText(/\d+\s+bài viết/)).toBeVisible()
    await expect(page.getByText(/được giáo viên chấm/i)).toBeVisible()

    // Quay lại /student/practice để test mở <StartExamDialog /> tại chỗ từ "Luyện ngay".
    await page.goto("/student/practice")
    await page.getByRole("radio", { name: "Writing", exact: true }).click()
    await page.getByPlaceholder("Tìm đề luyện tập...").fill(scenario.examTitle)
    await expect(row).toBeVisible({ timeout: 20_000 })

    const attemptId = await startExamViaDialog(page, row.getByRole("button", { name: "Luyện ngay" }))

    // ── 3. Trong chế độ practice: kiểm tra toggle Khung 4 đoạn nối đoạn bằng \n\n ──
    await expect(page.getByText(/E2E_WRITING_PROMPT/)).toBeVisible({ timeout: 45_000 })
    const modeGroup = page.getByRole("radiogroup", { name: "Chế độ viết" })
    await expect(modeGroup).toBeVisible()
    await modeGroup.getByRole("radio", { name: "Khung 4 đoạn", exact: true }).click()

    await page
      .getByPlaceholder(/Nhập nội dung mở bài/)
      .fill("Technology has changed the way people interact.")
    await page
      .getByPlaceholder(/Nhập nội dung tổng quan/)
      .fill("On the one hand, it connects distant families.")
    await page
      .getByPlaceholder(/Nhập nội dung thân bài 2/)
      .fill("On the other hand, excessive screen time can isolate individuals.")
    await page
      .getByPlaceholder(/Nhập nội dung kết luận/)
      .fill("In conclusion, balanced usage is essential.")

    // Chuyển lại Viết tự do để kiểm chứng serialize "\n\n".
    await modeGroup.getByRole("radio", { name: "Viết tự do", exact: true }).click()
    const editor = page.getByPlaceholder(/Bắt đầu gõ bài viết/)
    await expect(editor).toHaveValue(
      "Technology has changed the way people interact.\n\n" +
        "On the one hand, it connects distant families.\n\n" +
        "On the other hand, excessive screen time can isolate individuals.\n\n" +
        "In conclusion, balanced usage is essential."
    )
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })

    // Nộp bài → /student/results/[attemptId]?justSubmitted=1.
    await submitAttempt(page)
    expect(page.url()).toContain(`/student/results/${attemptId}`)
    await expect(page.locator('[data-slot="just-submitted-banner"]')).toContainText(
      "Đã nộp bài thi thành công!"
    )

    // ── 4. Kết quả: không 0/0, hiện trạng thái chờ giáo viên chấm ────────
    await expect(page.getByText("Bài Writing đang chờ giáo viên chấm")).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText("Phần thi Writing đang trong hàng đợi chấm điểm")).toBeVisible()
    await expect(page.getByText("SỐ CÂU ĐÚNG")).toHaveCount(0)
    await expect(page.getByText("0/0")).toHaveCount(0)

    // Mở Bảng chi tiết đáp án để kiểm tra badge "Giáo viên chấm".
    await page.getByRole("button", { name: "Bảng chi tiết đáp án" }).click()
    await expect(page.getByText("Giáo viên chấm").first()).toBeVisible()

    // ── 5. Bài nộp nằm trong "Chờ chấm Writing" ───────────────────────────
    // Hàng đợi chấm là teacher-scoped → phải gọi bằng session giáo viên.
    const queue = await apiGet<Array<{ attemptId: string }>>(
      request,
      "/api/grading/pending",
      scenario.teacher.token
    )
    const queued = queue ?? []
    expect(queued.map((item) => item.attemptId)).toContain(attemptId)

    // Giáo viên chấm qua trang Chấm bài Writing (bài luyện chỉ có Task 2).
    await openAs(page, scenario.teacher, "/teacher/submissions")
    await page.goto(`/teacher/grading/${attemptId}`)
    await expect(page.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
      timeout: 30_000,
    })
    // Nút band hiển thị dạng "7.0"/"8.5" (BAND_OPTIONS); bài chỉ có Task 2 nên chỉ render 1 lưới band.
    const bandSeven = page.getByRole("button", { name: "7.0", exact: true })
    await expect(bandSeven).toHaveCount(1)
    await bandSeven.first().click()
    await page.getByPlaceholder(/Task Response, Cohesion/).fill("Nhận xét Task 2 E2E.")
    await page.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByText("Xác nhận lưu điểm?")).toBeVisible()
    await dialog.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
    await expect(page.getByText(/Đã lưu điểm cho/)).toBeVisible({ timeout: 20_000 })

    // ── 6. HS thấy điểm đã chấm ───────────────────────────────────────────
    await openAs(page, scenario.student, `/student/results/${attemptId}`)
    await expect(page.getByText(/Bài Writing đã được giáo viên chấm/)).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText("Nhận xét Task 2 E2E.").first()).toBeVisible()
  })

  test("catalog Writing hỗ trợ lọc skill, questionType và status", async ({ request }) => {
    const scenario = await setupWritingPractice(request)

    const catalog = await apiGet<{
      items: Array<{ title: string; skills: string[]; progress: { status: string } }>
    }>(
      request,
      "/api/practice/catalog?skill=writing&status=not_started",
      scenario.student.token
    )
    const items = catalog.items

    expect(items.length).toBeGreaterThan(0)
    // Mọi bài trả về cho tab Writing phải thực sự có skill writing & chưa làm.
    for (const item of items) {
      expect(item.skills).toContain("writing")
      expect(item.progress.status).toBe("not_started")
    }
    expect(items.some((i) => i.title === scenario.examTitle)).toBe(true)
  })
})
