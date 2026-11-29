import { test, expect } from "@playwright/test"
import { disableFullscreenGate } from "./helpers"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import { createScenario } from "./support/scenario"
import {
  dispatchPaste,
  installVisibilityProbe,
  openAs,
  startAttemptFromLobby,
  submitAttempt,
  triggerVisibilityChange,
} from "./support/exam"

/**
 * Flow 8 (frontend-spec §12.2) — Anti-cheat.
 * Chuyển tab → toast cảnh báo; vượt ngưỡng → GV thấy sự kiện ở nhật ký bài nộp,
 * ở tab "Cần kiểm tra" (/teacher/submissions?tab=suspicious) và bấm "Chấm ngay" tới /teacher/grading/[id].
 */
test.describe("Flow 8 — Anti-cheat", () => {
  test("đổi tab → toast cảnh báo; GV thấy sự kiện ở Cần kiểm tra & mở Chấm ngay", async ({
    page,
    context,
    request,
  }) => {
    const scenario = await createScenario(request, {
      titlePrefix: "E2E AntiCheat",
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          instructions: "Write a short response.",
          questions: [
            {
              skill: "writing",
              type: "writing_task_1",
              part: 1,
              prompt: "Anti-cheat writing prompt",
              acceptedAnswers: [],
            },
          ],
        },
      ],
    })

    await disableFullscreenGate(page)
    await installVisibilityProbe(page)
    await openAs(page, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)

    // Lần rời tab đầu tiên → toast cảnh báo.
    const firstTabPromise = page.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await triggerVisibilityChange(page, true)
    await expect(page.getByText("Đã ghi nhận bạn rời phòng thi")).toBeVisible()
    await firstTabPromise

    // Thuật toán gộp cụm 5s: kết hợp thêm 1 lần đổi tab + 1 lần dán bài Writing
    // (PASTE Writing = 35đ + cụm rời tab = 8đ → riskScore = 43 >= 30, mức Trung bình).
    await page.waitForTimeout(1200)
    const secondTabPromise = page.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await triggerVisibilityChange(page, true)
    await secondTabPromise

    const pastePromise = page.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await dispatchPaste(page, "textarea", "Pasted essay content for E2E medium risk scoring")
    await pastePromise

    await submitAttempt(page)
    await expect(
      page.locator('[data-slot="just-submitted-banner"]').getByText("Đã nộp bài thi thành công!")
    ).toBeVisible()

    // ── GV: nhật ký hành vi của bài nộp ──────────────────────────────────
    const teacherPage = await context.newPage()
    await teacherPage.setViewportSize(DESKTOP_VIEWPORT)
    await openAs(teacherPage, scenario.teacher, "/teacher")
    await teacherPage.goto(`/teacher/submissions/${attemptId}?tab=log`)
    await expect(teacherPage.getByText("Rời tab / chuyển cửa sổ").first()).toBeVisible({
      timeout: 20_000,
    })
    await expect(teacherPage.getByText("Rời tab", { exact: true })).toBeVisible()
    await expect(teacherPage.getByText("Dán văn bản", { exact: true }).first()).toBeVisible()

    // ── GV: tab "Cần kiểm tra" kích hoạt đúng tab & bấm "Chấm ngay" ──────
    await teacherPage.goto("/teacher/submissions?tab=suspicious")
    const suspiciousTab = teacherPage.getByRole("tab", { name: /Cần kiểm tra/ })
    await expect(suspiciousTab).toHaveAttribute("aria-selected", "true", { timeout: 15_000 })

    const row = teacherPage.locator("tr", { hasText: scenario.student.user.fullName }).first()
    await expect(row).toBeVisible({ timeout: 20_000 })
    await row.getByRole("link", { name: "Chấm ngay" }).click()
    await teacherPage.waitForURL(new RegExp(`/teacher/grading/${attemptId}$`), { timeout: 20_000 })
  })
})
