import { test, expect } from "@playwright/test"
import { ACCOUNTS, loginAs } from "./helpers"
import { apiPatch, apiPost, loginViaApi, registerStudentViaApi } from "./support/api"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import { createScenario } from "./support/scenario"
import { openAs } from "./support/exam"

/**
 * Flow 2 (frontend-spec §12.2) — Giao bài (1 lớp & nhiều lớp qua POST /api/assignments/bulk).
 * GV giao đề đã xuất bản cho lớp qua AssignDialog; HS thấy bài tập ở
 * trang Tổng quan (/student) và danh sách Đề thi (/student/exams).
 */
test.describe("Flow 2 — Giao bài cho lớp", () => {
  test("GV giao qua dialog → HS thấy ở Tổng quan và Bài tập", async ({
    page,
    context,
    request,
  }) => {
    const scenario = await createScenario(request, {
      titlePrefix: "E2E Giao bài",
      classPrefix: "E2E Assign Class",
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          questions: [
            {
              skill: "listening",
              type: "form_completion",
              part: 1,
              prompt: "Giao bài câu 1",
              acceptedAnswers: ["a"],
            },
          ],
        },
      ],
    })

    // ── GV: mở lớp và giao bài qua dialog ────────────────────────────────
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")
    await page.goto(`/teacher/classes/${scenario.classId}`)
    await expect(page.getByRole("heading", { name: scenario.className })).toBeVisible({
      timeout: 20_000,
    })

    await page.getByRole("button", { name: /Giao bài cho lớp/ }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()

    // Combobox đầu tiên trong dialog là "Đề thi" → chọn đề vừa tạo.
    await dialog.getByRole("combobox").first().click()
    await page.getByRole("option", { name: scenario.examTitle }).click()

    // Lớp đã được điền sẵn qua initialClassId.
    await dialog.getByRole("button", { name: "Giao bài", exact: true }).click()
    await expect(page.getByText("Đã giao bài!", { exact: true })).toBeVisible({ timeout: 15_000 })

    // ── HS: thấy bài tập ở trang Tổng quan ───────────────────────────────
    const studentPage = await context.newPage()
    await openAs(studentPage, scenario.student, "/student")
    await expect(studentPage.getByText(scenario.examTitle).first()).toBeVisible({ timeout: 20_000 })

    // ── HS: thấy bài tập ở danh sách Đề thi (tab "Cần làm") ─────────────
    await studentPage.goto("/student/exams")
    await expect(studentPage.getByText(scenario.examTitle).first()).toBeVisible({ timeout: 20_000 })
  })

  test("GV giao nhiều lớp cùng lúc (POST /api/assignments/bulk) từ /teacher/classes", async ({
    page,
    context,
    request,
  }) => {
    const suffix = `bulk-${Date.now().toString(36)}`
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)

    // Tạo đề thi published.
    const examTitle = `E2E Bulk Exam ${suffix}`
    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: examTitle,
      description: "Đề kiểm tra giao bài nhiều lớp.",
      durationMinutes: 30,
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "Bulk assignment passage content.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Short answer",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: `Bulk question ${suffix}`,
                  acceptedAnswers: ["bulk"],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    // Tạo 2 lớp + 2 học sinh.
    const class1Name = `E2E Bulk Class A ${suffix}`
    const class2Name = `E2E Bulk Class B ${suffix}`
    const [cls1, cls2, stu1, stu2] = await Promise.all([
      apiPost<{ id: string }>(request, "/api/classes", teacher.token, { name: class1Name }),
      apiPost<{ id: string }>(request, "/api/classes", teacher.token, { name: class2Name }),
      registerStudentViaApi(request, `s1-${suffix}@e2e.test`, "Student@123", `Bulk Student 1 ${suffix}`),
      registerStudentViaApi(request, `s2-${suffix}@e2e.test`, "Student@123", `Bulk Student 2 ${suffix}`),
    ])
    await Promise.all([
      apiPost(request, `/api/classes/${cls1.id}/students`, teacher.token, { email: stu1.user.email }),
      apiPost(request, `/api/classes/${cls2.id}/students`, teacher.token, { email: stu2.user.email }),
    ])

    // GV mở /teacher/classes, bấm nút "Giao bài" trên hàng của Class A.
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")
    await page.goto("/teacher/classes")
    const classRow = page.locator("tr", { hasText: class1Name }).first()
    await expect(classRow).toBeVisible({ timeout: 20_000 })
    await classRow.getByRole("button", { name: "Giao bài", exact: true }).click()

    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()

    // Chọn đề thi trong combobox đầu tiên.
    await dialog.getByRole("combobox").first().click()
    await page.getByRole("option", { name: examTitle }).click()

    // Class A đã được chọn sẵn qua initialClassId; chọn thêm Class B.
    const cb1 = dialog.getByRole("checkbox", { name: new RegExp(class1Name) })
    const cb2 = dialog.getByRole("checkbox", { name: new RegExp(class2Name) })
    await expect(cb1).toBeChecked()
    await cb2.check()
    await expect(cb2).toBeChecked()

    // Theo dõi request thật POST /api/assignments/bulk.
    const bulkResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/assignments/bulk") && res.request().method() === "POST"
    )
    await dialog.getByRole("button", { name: "Giao bài", exact: true }).click()
    const bulkRes = await bulkResponsePromise
    expect(bulkRes.status()).toBe(201)
    await expect(page.getByText("Đã giao bài!", { exact: true })).toBeVisible({ timeout: 15_000 })

    // Cả 2 học sinh ở 2 lớp đều thấy đề thi trong /student/exams.
    const page1 = await context.newPage()
    await openAs(page1, stu1, "/student/exams")
    await expect(page1.getByText(examTitle).first()).toBeVisible({ timeout: 20_000 })

    const page2 = await context.newPage()
    await openAs(page2, stu2, "/student/exams")
    await expect(page2.getByText(examTitle).first()).toBeVisible({ timeout: 20_000 })
  })
})
