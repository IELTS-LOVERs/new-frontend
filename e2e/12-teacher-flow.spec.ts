import { test, expect } from "@playwright/test"
import { loginAs, ACCOUNTS, disableFullscreenGate } from "./helpers"
import { apiPost, loginViaApi } from "./support/api"
import {
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  assertSingleWorkspaceHeader,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { createScenario } from "./support/scenario"
import { openAs, startAttemptFromLobby, submitAttempt } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 12 — Teacher Authoring, Management & Sequential Grading", () => {
  test("ngân hàng câu hỏi: redirect /teacher/questions → /teacher/materials/bank?tab=questions + tạo RichDoc, sửa, nhân bản", async ({
    page,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")

    await page.goto("/teacher/questions")
    await expect(page).toHaveURL(/\/teacher\/materials\/bank\?.*tab=questions/, {
      timeout: 20_000,
    })
    await expect(page.getByRole("heading", { name: "Ngân hàng & Kho tệp" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByRole("tab", { name: /Ngân hàng câu hỏi/ })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    // Tạo nhóm câu hỏi Reading (True / False / Not Given)
    await page.getByRole("button", { name: "Tạo nhóm câu hỏi" }).first().click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByRole("heading", { name: "Tạo nhóm câu hỏi" })).toBeVisible()

    await sheet.getByRole("button", { name: "Chọn dạng câu hỏi" }).click()
    const pickerDialog = page.getByRole("dialog").last()
    await pickerDialog.getByText("True / False / Not Given", { exact: true }).first().click()

    const instrText = `E2E_RICHDOC_INSTR ${uid("qbank")}`
    const instrEditor = sheet.locator('.ProseMirror[aria-label="Hướng dẫn nhóm"]')
    await instrEditor.click()
    await page.keyboard.type(instrText)

    await sheet.getByRole("button", { name: "Thêm câu hỏi" }).click()
    const qPrompt = `E2E_QBANK_PROMPT ${uid("q")}`
    await sheet.getByPlaceholder("Nội dung câu hỏi / nhận định...").fill(qPrompt)
    await sheet.getByRole("button", { name: "TRUE", exact: true }).click()

    await sheet.getByRole("button", { name: "Tạo nhóm câu hỏi" }).click()
    await expect(page.getByText("Đã tạo nhóm câu hỏi")).toBeVisible({ timeout: 15_000 })

    // Sửa nhóm vừa tạo via menu "Thao tác" -> "Sửa nhóm"
    const row = page.locator("tr", { hasText: instrText }).first()
    await expect(row).toBeVisible({ timeout: 15_000 })
    await row.getByRole("button", { name: "Thao tác" }).click()
    await page.getByRole("menuitem", { name: "Sửa nhóm" }).click()
    const editSheet = page.getByRole("dialog")
    await expect(editSheet.getByRole("heading", { name: "Chi tiết nhóm câu hỏi" })).toBeVisible()
    const updatedPrompt = `${qPrompt} EDITED`
    await editSheet.getByPlaceholder("Nội dung câu hỏi / nhận định...").fill(updatedPrompt)
    await editSheet.getByRole("button", { name: "Cập nhật" }).click()
    await expect(page.getByText("Đã cập nhật nhóm câu hỏi")).toBeVisible({ timeout: 15_000 })

    // Nhân bản nhóm câu hỏi
    await row.getByRole("button", { name: "Thao tác" }).click()
    await page.getByRole("menuitem", { name: "Nhân bản" }).click()
    await expect(page.getByText("Đã nhân bản nhóm câu hỏi")).toBeVisible({ timeout: 15_000 })
    await expect(page.locator("tr", { hasText: instrText })).toHaveCount(2, { timeout: 15_000 })

    await assertNoHorizontalOverflow(page, "/teacher/materials/bank?tab=questions [1440x900]")
    monitor.assertClean()
  })

  test("soạn đề Tuỳ chỉnh (RichDoc + questionGroups) → Preview → Publish", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    // Chuẩn bị media PNG qua API để kiểm tra đính kèm mediaIds nếu cần
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const pngBytes = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=",
      "base64"
    )
    const presign = await apiPost<{ mediaId: string; uploadUrl: string }>(
      request,
      "/api/media/presign",
      teacher.token,
      {
        filename: "e2e-exam-diagram.png",
        mimeType: "image/png",
        type: "image",
        size: pngBytes.length,
      }
    )
    const putRes = await request.put(presign.uploadUrl, {
      headers: { "Content-Type": "image/png" },
      data: pngBytes,
    })
    expect(putRes.ok()).toBeTruthy()
    await apiPost(request, `/api/media/${presign.mediaId}/confirm`, teacher.token)

    await loginAs(page, "teacher")
    await page.goto("/teacher/exams/new")
    await expect(page.getByRole("heading", { name: "Tạo đề thi mới" })).toBeVisible()

    const customTitle = `E2E Authoring ${uid("exam")}`
    await page.getByRole("button", { name: /Tuỳ chỉnh/ }).click()
    await page.getByRole("button", { name: /^Tạo đề thi/ }).click()
    await page.waitForURL(/\/teacher\/exams\/[0-9a-fA-F]{24}\/edit/, { timeout: 30_000 })
    const examId = page.url().match(/\/teacher\/exams\/([0-9a-fA-F]{24})\/edit/)![1]

    // Đổi tiêu đề đề thi trong trình soạn đề
    const titleInput = page.locator("main input").first()
    await expect(titleInput).toBeVisible({ timeout: 15_000 })
    await titleInput.fill(customTitle)

    // Thêm phần Reading trong sidebar
    await page.getByRole("button", { name: "Reading" }).last().click()
    const passageEditor = page.locator('.ProseMirror[aria-label="Nội dung bài đọc"]')
    await expect(passageEditor).toBeVisible({ timeout: 15_000 })
    await passageEditor.click()
    await page.keyboard.type("Paragraph A: Solar panels convert sunlight directly into electricity.")

    // Đính kèm ảnh minh hoạ từ thư viện
    await page.getByRole("button", { name: /Chọn ảnh minh hoạ/ }).click()
    const mediaDialog = page.getByRole("dialog")
    await expect(mediaDialog).toBeVisible({ timeout: 10_000 })
    await mediaDialog.getByText("e2e-exam-diagram.png").first().click()
    await mediaDialog.getByRole("button", { name: "Chọn tệp" }).click()

    // Thêm nhóm câu hỏi Trả lời ngắn (short_answer)
    await page.getByRole("button", { name: "Thêm nhóm câu hỏi" }).click()
    const groupPicker = page.getByRole("dialog")
    await groupPicker.getByRole("button", { name: /Short-answer questions/ }).click()
    await page.getByRole("button", { name: "Thêm câu hỏi" }).click()
    await page.getByPlaceholder("Nội dung câu hỏi / nhận định...").fill("What do solar panels convert?")
    await page.getByRole("textbox", { name: "Đáp án 1", exact: true }).fill("sunlight")

    // Chờ autosave hoàn tất trước khi xem trước
    await expect(page.getByText(/Đã lưu \d{2}:\d{2}/)).toBeVisible({ timeout: 15_000 })
    await page.goto(`/teacher/exams/${examId}/preview`)
    await expect(page.getByText("Chế độ xem trước — không lưu kết quả")).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByText("What do solar panels convert?")).toBeVisible()
    await page.getByRole("button", { name: "Hiện đáp án đúng" }).click()
    await expect(page.getByText("sunlight").first()).toBeVisible()

    // Quay lại sửa và Xuất bản đề
    await page.goto(`/teacher/exams/${examId}/edit`)
    const publishBtn = page.getByRole("button", { name: /Xuất bản đề/ })
    await expect(publishBtn).toBeVisible({ timeout: 20_000 })
    await publishBtn.click()
    const publishedDialog = page.getByRole("dialog")
    await expect(
      publishedDialog.getByRole("heading", { name: "Xuất bản đề thi thành công!" })
    ).toBeVisible({ timeout: 20_000 })
    await publishedDialog.getByRole("button", { name: "Để sau" }).click()
    await expect(page.getByRole("button", { name: /Lưu thay đổi/ })).toBeVisible({ timeout: 15_000 })

    monitor.assertClean()
  })

  test("collections, classes (?action=create + reports), assignments (?action=assign + [id]), analytics KPI tabs, settings", async ({
    page,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")

    // 1. Tạo lớp via ?action=create deep-link → [classId] → reports
    const className = `E2E Class ${uid("cls")}`
    await page.goto("/teacher/classes?action=create")
    const classDialog = page.getByRole("dialog")
    await expect(classDialog.getByRole("heading", { name: "Tạo lớp học mới" })).toBeVisible({
      timeout: 15_000,
    })
    await classDialog.locator("#c-name").fill(className)
    await classDialog.locator("#c-desc").fill("Lớp kiểm thử E2E")
    await classDialog.getByRole("button", { name: "Tạo lớp" }).click()
    await page.waitForURL(/\/teacher\/classes\/[0-9a-fA-F]{24}$/, { timeout: 20_000 })
    const classId = page.url().match(/\/teacher\/classes\/([0-9a-fA-F]{24})$/)![1]
    await expect(page.getByRole("heading", { name: className })).toBeVisible()

    await assertResponsiveAtBothViewports(page, `/teacher/classes/${classId}/reports`, async () => {
      await expect(page.getByRole("heading", { name: /Báo cáo/i })).toBeVisible({
        timeout: 20_000,
      })
    })

    // 2. Tạo bộ đề gốc + bộ đề con trong /teacher/collections → /teacher/materials/exams?tab=collections
    const rootColName = `E2E Collection ${uid("col")}`
    const childColName = `Child ${uid("sub")}`
    await page.goto("/teacher/collections")
    await expect(page).toHaveURL(/\/teacher\/materials\/exams\?.*tab=collections/, {
      timeout: 15_000,
    })
    await expect(page.getByRole("heading", { name: "Đề thi & Bộ đề" })).toBeVisible()

    await page.getByRole("button", { name: "Bộ đề gốc", exact: true }).click()
    const colDialog = page.getByRole("dialog")
    await colDialog.locator("#col-name").fill(rootColName)
    await colDialog.getByRole("button", { name: "Tạo mới" }).click()
    await expect(page.getByText("Tạo bộ đề thành công")).toBeVisible({ timeout: 15_000 })

    // Tạo bộ đề con thuộc root vừa tạo
    await page.getByRole("button", { name: "Bộ đề gốc", exact: true }).click()
    const childDialog = page.getByRole("dialog")
    await childDialog.locator("#col-name").fill(childColName)
    await childDialog.locator("#col-parent").click()
    await page.getByRole("option", { name: rootColName }).click()
    await childDialog.getByRole("button", { name: "Tạo mới" }).click()
    await expect(page.getByText("Tạo bộ đề thành công").last()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(childColName).first()).toBeVisible()

    // 3. Giao bài via ?action=assign deep-link → chọn Checkbox lớp mới → mở trang tiến độ [id]
    await page.goto("/teacher/assignments?action=assign")
    const assignDialog = page.getByRole("dialog")
    await expect(assignDialog.getByRole("heading", { name: "Giao bài cho học sinh" })).toBeVisible({
      timeout: 15_000,
    })
    // Chờ cả danh sách đề thi và danh sách lớp tải xong trước khi đếm/bỏ chọn lớp mặc định.
    const classCheckboxes = assignDialog.locator('button[role="checkbox"][id^="assign-class-"]')
    await expect(assignDialog.locator("#assign-exam-select")).toBeVisible({ timeout: 15_000 })
    await expect(assignDialog.locator("#assign-exam-select")).not.toHaveText("Chọn đề thi đã xuất bản")
    await expect(classCheckboxes.first()).toBeVisible({ timeout: 15_000 })
    const cbCount = await classCheckboxes.count()
    for (let i = 0; i < cbCount; i++) {
      const cb = classCheckboxes.nth(i)
      if (await cb.isChecked()) await cb.uncheck()
    }
    const targetClassCb = assignDialog.getByRole("checkbox", { name: new RegExp(className) })
    await targetClassCb.check()
    await expect(targetClassCb).toBeChecked()

    await assignDialog.getByRole("button", { name: "Giao bài", exact: true }).click()
    await expect(page.getByText("Đã giao bài!", { exact: true })).toBeVisible({ timeout: 15_000 })
    await page.getByRole("button", { name: "Xem tiến độ" }).click()
    await page.waitForURL(/\/teacher\/assignments\/[0-9a-fA-F]{24}$/, { timeout: 20_000 })
    await expect(page.getByText(className).first()).toBeVisible({ timeout: 15_000 })

    // 4. Analytics (welded KPI header tabs, zero duplicate StatCard row) & Settings responsive sweep
    await assertResponsiveAtBothViewports(page, "/teacher/analytics", async () => {
      await expect(page.getByRole("heading", { name: "Phân tích kết quả" })).toBeVisible({
        timeout: 20_000,
      })
      await assertSingleWorkspaceHeader(page, "/teacher/analytics")
      const trendChart = page.locator('[data-slot="area-trend-chart"]')
      if (await trendChart.isVisible().catch(() => false)) {
        await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(0)
        const kpiTabs = trendChart.getByRole("tablist", { name: "Chọn chỉ số biểu đồ" })
        for (const tabLabel of ["Listening", "Reading", "Writing", "Band tổng TB"]) {
          const tab = kpiTabs.getByRole("tab", { name: new RegExp(tabLabel) })
          await tab.click()
          await expect(tab).toHaveAttribute("aria-selected", "true")
        }
      }
    })
    await assertResponsiveAtBothViewports(page, "/teacher/settings", async () => {
      await expect(page.getByRole("heading", { name: "Cài đặt tài khoản" })).toBeVisible({
        timeout: 20_000,
      })
    })

    monitor.assertClean()
  })

  test("6 Teacher query-preserving redirects, 2 Materials Hubs, zero TeacherAuthoringNav & 4 Submissions tabs", async ({
    page,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")

    // TeacherSidebar tách Học liệu thành 2 mục, không còn TeacherAuthoringNav.
    const nav = page.getByRole("navigation", { name: "Điều hướng giáo viên" })
    await expect(nav.getByRole("link", { name: "Đề thi & Bộ đề" })).toBeVisible()
    await expect(nav.getByRole("link", { name: "Ngân hàng & Kho tệp" })).toBeVisible()
    await expect(page.locator('[data-slot="teacher-authoring-nav"]')).toHaveCount(0)

    // 6 redirects bảo toàn query params sang 2 canonical Hubs.
    const redirects: Array<{
      from: string
      expectedPath: RegExp
      expectedQuery: Record<string, string>
      expectedH1: string
      expectedTab: RegExp
    }> = [
      {
        from: "/teacher/exams?status=published&skill=reading&page=2",
        expectedPath: /\/teacher\/materials\/exams\?/,
        expectedQuery: { status: "published", skill: "reading", page: "2", tab: "mock" },
        expectedH1: "Đề thi & Bộ đề",
        expectedTab: /Đề thi thử/,
      },
      {
        from: "/teacher/practices?skill=listening&status=draft",
        expectedPath: /\/teacher\/materials\/exams\?/,
        expectedQuery: { skill: "listening", status: "draft", tab: "practice" },
        expectedH1: "Đề thi & Bộ đề",
        expectedTab: /Bài luyện tập/,
      },
      {
        from: "/teacher/collections?search=Cam",
        expectedPath: /\/teacher\/materials\/exams\?/,
        expectedQuery: { search: "Cam", tab: "collections" },
        expectedH1: "Đề thi & Bộ đề",
        expectedTab: /Cây bộ đề/,
      },
      {
        from: "/teacher/collections/650000000000000000000001?view=tree",
        expectedPath: /\/teacher\/materials\/exams\?/,
        expectedQuery: {
          view: "tree",
          tab: "collections",
          c: "650000000000000000000001",
        },
        expectedH1: "Đề thi & Bộ đề",
        expectedTab: /Cây bộ đề/,
      },
      {
        from: "/teacher/questions?skill=reading&q=climate",
        expectedPath: /\/teacher\/materials\/bank\?/,
        expectedQuery: { skill: "reading", q: "climate", tab: "questions" },
        expectedH1: "Ngân hàng & Kho tệp",
        expectedTab: /Ngân hàng câu hỏi/,
      },
      {
        from: "/teacher/media?type=image&page=1",
        expectedPath: /\/teacher\/materials\/bank\?/,
        expectedQuery: { type: "image", page: "1", tab: "media" },
        expectedH1: "Ngân hàng & Kho tệp",
        expectedTab: /Kho âm thanh & ảnh/,
      },
    ]

    for (const r of redirects) {
      await page.goto(r.from)
      await expect(page).toHaveURL(r.expectedPath, { timeout: 15_000 })
      const url = new URL(page.url())
      for (const [k, v] of Object.entries(r.expectedQuery)) {
        expect(url.searchParams.get(k), `${r.from} thiếu param ${k}`).toBe(v)
      }
      await expect(page.getByRole("heading", { name: r.expectedH1 })).toBeVisible({
        timeout: 15_000,
      })
      await expect(page.getByRole("tab", { name: r.expectedTab })).toHaveAttribute(
        "aria-selected",
        "true"
      )
      await assertSingleWorkspaceHeader(page, r.from)
    }

    // /teacher/submissions: kiểm tra đủ 4 tab (Tất cả, Chờ chấm Writing, Đã chấm, Cần kiểm tra).
    await page.goto("/teacher/submissions")
    await expect(page.getByRole("heading", { name: "Bài nộp & Chấm điểm" })).toBeVisible({
      timeout: 20_000,
    })
    for (const label of [/^Tất cả/, /^Chờ chấm Writing/, /^Đã chấm/, /^Cần kiểm tra/]) {
      const tab = page.getByRole("tab", { name: label })
      await tab.click()
      await expect(tab).toHaveAttribute("aria-selected", "true")
    }
    await assertNoHorizontalOverflow(page, "/teacher/submissions [1440x900]")
    monitor.assertClean()
  })

  test("chấm tuần tự Task 1 rồi Task 2 cập nhật đúng Overall Writing Band", async ({
    context,
    request,
  }) => {
    const scenario = await createScenario(request, {
      titlePrefix: "E2E Sequential Writing",
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          instructions: "Write at least 150 words.",
          questions: [
            {
              skill: "writing",
              type: "writing_task_1",
              part: 1,
              prompt: "Task 1 chart prompt.",
              acceptedAnswers: [],
            },
          ],
        },
        {
          skill: "writing",
          part: 2,
          title: "Writing Task 2",
          instructions: "Write at least 250 words.",
          questions: [
            {
              skill: "writing",
              type: "writing_task_2",
              part: 2,
              prompt: "Task 2 essay prompt.",
              acceptedAnswers: [],
            },
          ],
        },
      ],
    })

    const studentPage = await context.newPage()
    await disableFullscreenGate(studentPage)
    await openAs(studentPage, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(studentPage, scenario.assignmentId)

    await studentPage.getByPlaceholder(/Bắt đầu gõ bài viết/).fill("My Task 1 response for E2E.")
    await studentPage.getByRole("button", { name: "Phần tiếp theo" }).click()
    await studentPage.getByPlaceholder(/Bắt đầu gõ bài viết/).fill("My Task 2 essay response for E2E.")
    await submitAttempt(studentPage)
    await studentPage.close()

    const teacherPage = await context.newPage()
    const monitor = attachPageMonitors(teacherPage)
    await teacherPage.setViewportSize(DESKTOP_VIEWPORT)
    await openAs(teacherPage, scenario.teacher, `/teacher/grading/${attemptId}`)
    await expect(teacherPage.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
      timeout: 20_000,
    })

    // Bước 1: Chỉ chấm Task 1 = 6.0 và "Lưu & ở lại"
    await teacherPage.getByRole("button", { name: "6.0", exact: true }).first().click()
    await teacherPage.getByPlaceholder(/Task Achievement/).fill("Task 1 rõ ràng.")
    await teacherPage.getByRole("button", { name: /Lưu & ở lại/ }).first().click()
    let confirm = teacherPage.getByRole("dialog")
    await confirm.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
    await expect(teacherPage.getByText(/Writing Band chính thức: 6\.0/)).toBeVisible({
      timeout: 15_000,
    })

    // Bước 2: Chấm tiếp Task 2 = 7.5 → (6.0 + 7.5 * 2) / 3 = 7.0
    await teacherPage.getByRole("button", { name: "7.5", exact: true }).last().click()
    await teacherPage.getByPlaceholder(/Task Response, Cohesion/).fill("Task 2 lập luận chặt chẽ.")
    await teacherPage.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
    confirm = teacherPage.getByRole("dialog")
    await confirm.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
    await expect(teacherPage.getByText(/Writing Band chính thức: 7\.0/)).toBeVisible({
      timeout: 15_000,
    })

    monitor.assertClean()
  })
})
