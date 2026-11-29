import { test, expect } from "@playwright/test"
import type { APIRequestContext, BrowserContext } from "@playwright/test"
import { disableFullscreenGate } from "./helpers"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import { createScenario, type Scenario } from "./support/scenario"
import { openAs, startAttemptFromLobby, submitAttempt } from "./support/exam"

/**
 * Flow 6 (frontend-spec §12.2) — Chấm Writing & Continuous Grading Workspace.
 *
 * GV mở Writing Review Studio cho bài Writing đã nộp, chọn band + nhận xét và
 * lưu. HS thấy band đã chấm ở trang "đã nộp" deep-link và nhận xét chi tiết ở `/student/results/<attemptId>`.
 * Ngoài ra kiểm thử Hàng đợi chấm Writing, Máy tính 4 tiêu chí (TA/CC/LR/GRA) và Lưu nhanh không hỏi lại.
 */

async function setupSubmittedWriting(
  context: BrowserContext,
  request: APIRequestContext,
  titlePrefix = "E2E Grading"
): Promise<{ scenario: Scenario; attemptId: string; studentPage: Awaited<ReturnType<BrowserContext["newPage"]>> }> {
  const scenario = await createScenario(request, {
    titlePrefix,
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
            prompt: "The chart shows the number of international students in three countries.",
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
  await studentPage
    .getByPlaceholder(/Bắt đầu gõ bài viết/)
    .fill(
      "The chart illustrates the number of international students in three countries. " +
        "Overall, the figures increased steadily over the period."
    )
  await submitAttempt(studentPage)
  await expect(
    studentPage.locator('[data-slot="just-submitted-banner"]').getByText("Đã nộp bài thi thành công!")
  ).toBeVisible()

  return { scenario, attemptId, studentPage }
}

async function gradeViaStudio(
  context: BrowserContext,
  scenario: Scenario,
  attemptId: string
): Promise<void> {
  const teacherPage = await context.newPage()
  await teacherPage.setViewportSize(DESKTOP_VIEWPORT)
  await openAs(teacherPage, scenario.teacher, "/teacher")
  await teacherPage.goto(`/teacher/grading/${attemptId}`)
  await expect(teacherPage.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
    timeout: 20_000,
  })

  // Chọn band Task 1 = 6.5 (grid Task 1 nằm trước grid Task 2 trong DOM).
  await teacherPage.getByRole("button", { name: "6.5", exact: true }).first().click()
  await teacherPage.getByPlaceholder(/Task Achievement/).fill("Nhận xét Task 1 E2E: bố cục rõ ràng.")
  await teacherPage
    .getByPlaceholder(/Lời nhắn động viên/)
    .fill("Nhận xét tổng quan E2E: tiếp tục phát huy.")

  await teacherPage.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
  const confirm = teacherPage.getByRole("dialog")
  await expect(confirm.getByText("Xác nhận lưu điểm?")).toBeVisible()
  await confirm.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
  await expect(teacherPage.getByText(/Đã lưu điểm cho/)).toBeVisible({ timeout: 20_000 })
}

test.describe("Flow 6 — Chấm Writing", () => {
  test("GV lưu band → HS thấy bài đã được chấm điểm", async ({ context, request }) => {
    const { scenario, attemptId, studentPage } = await setupSubmittedWriting(context, request)
    await gradeViaStudio(context, scenario, attemptId)

    // HS thấy điểm Writing đã chấm ở trang deep-link "đã nộp".
    await studentPage.goto(`/exam/${attemptId}/submitted`)
    await expect(
      studentPage.getByRole("heading", { name: /Bạn đã nộp bài thành công/ })
    ).toBeVisible({ timeout: 20_000 })
    await expect(studentPage.getByText(/Bài Writing đã được chấm/)).toBeVisible()
    // Band Writing = 6.5 cùng Overall = 6.5.
    await expect(studentPage.getByText("6.5").first()).toBeVisible()
  })

  /**
   * Regression test cho defect đã sửa: `buildCandidateExam` thiếu `skill` trên
   * từng câu hỏi khiến `rowsBySkill[q.skill]` undefined → crash trang kết quả.
   * Nay BE trả `skill` (fallback `section.skill`) và FE phòng vệ `q.skill ?? sec.skill`.
   */
  test(
    "HS thấy nhận xét chi tiết của GV ở trang kết quả",
    async ({ context, request }) => {
      const { scenario, attemptId, studentPage } = await setupSubmittedWriting(context, request)
      await gradeViaStudio(context, scenario, attemptId)

      await studentPage.goto(`/student/results/${attemptId}`)
      await expect(
        studentPage.getByText("Nhận xét & Đánh giá Writing từ Giáo viên")
      ).toBeVisible({ timeout: 20_000 })
      await expect(
        studentPage.getByText("Nhận xét Task 1 E2E: bố cục rõ ràng.").first()
      ).toBeVisible()
      await expect(
        studentPage.getByText("Nhận xét tổng quan E2E: tiếp tục phát huy.").first()
      ).toBeVisible()
      await expect(studentPage.getByText("Band 6.5", { exact: true }).first()).toBeVisible()
    }
  )

  test("Continuous Grading: Queue Rail, tính 4 tiêu chí, Lưu nhanh không hỏi lại & tự chuyển bài kế", async ({
    context,
    request,
  }) => {
    const uniqueTag = `Continuous-${Date.now().toString(36)}`
    const sub1 = await setupSubmittedWriting(context, request, `E2E ${uniqueTag} A`)
    await sub1.studentPage.close()
    const sub2 = await setupSubmittedWriting(context, request, `E2E ${uniqueTag} B`)
    await sub2.studentPage.close()

    const teacherPage = await context.newPage()
    await teacherPage.setViewportSize(DESKTOP_VIEWPORT)
    await openAs(teacherPage, sub1.scenario.teacher, `/teacher/grading/${sub1.attemptId}`)
    await expect(teacherPage.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
      timeout: 20_000,
    })

    // 1. GradingQueueRail hiển thị và lọc tìm được cả 2 bài chờ chấm.
    const queueRail = teacherPage.locator('aside[aria-label="Hàng đợi chấm Writing"]')
    await expect(queueRail).toBeVisible()
    await queueRail.locator("#queue-search").fill(uniqueTag)
    await expect(queueRail.getByText(sub1.scenario.student.user.fullName)).toBeVisible({
      timeout: 15_000,
    })
    await expect(queueRail.getByText(sub2.scenario.student.user.fullName)).toBeVisible({
      timeout: 15_000,
    })

    // 2. Mở máy tính 4 tiêu chí (TA, CC, LR, GRA) và chọn 6.0 / 6.5 / 7.0 / 6.5 → TB 6.5.
    await teacherPage.getByRole("button", { name: /Tính theo 4 tiêu chí/ }).click()
    for (const [label, val] of [
      ["Task 1 TA", "6.0"],
      ["Task 1 CC", "6.5"],
      ["Task 1 LR", "7.0"],
      ["Task 1 GRA", "6.5"],
    ] as const) {
      await teacherPage.getByRole("combobox", { name: label }).click()
      await teacherPage.getByRole("option", { name: val, exact: true }).click()
    }
    await expect(teacherPage.getByText("TB 6.5")).toBeVisible()

    // 3. Bật "Lưu nhanh không hỏi lại" (#quick-save-toggle) → bấm "Lưu & Chuyển bài kế" không hiện dialog xác nhận.
    const quickSave = teacherPage.locator("#quick-save-toggle")
    await quickSave.check()
    await expect(quickSave).toBeChecked()

    const reviewPromise = teacherPage.waitForResponse(
      (res) =>
        res.url().includes("/api/writing-reviews") && res.request().method() === "POST"
    )
    await teacherPage.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
    await expect(teacherPage.getByRole("dialog")).toHaveCount(0)

    const reviewRes = await reviewPromise
    expect(reviewRes.status()).toBe(201)
    const reviewJson = (await reviewRes.json()) as {
      data?: { nextPendingAttemptId?: string | null }
    }
    const nextId = reviewJson.data?.nextPendingAttemptId
    expect(nextId).toBeTruthy()
    await teacherPage.waitForURL(new RegExp(`/teacher/grading/${nextId}$`), { timeout: 20_000 })
  })
})
