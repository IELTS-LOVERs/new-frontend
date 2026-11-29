import { test, expect } from "@playwright/test"
import { apiFetch, disableFullscreenGate } from "./helpers"
import {
  assertNoHorizontalOverflow,
  DESKTOP_VIEWPORT,
  MOBILE_VIEWPORT,
} from "./support/assertions"
import { createScenario } from "./support/scenario"
import { dispatchPaste, openAs, startAttemptFromLobby } from "./support/exam"

/**
 * Flow 5 (frontend-spec §12.2) — Writing.
 * Đếm từ cập nhật đúng khi gõ; thao tác dán bị chặn và được ghi nhận thành
 * sự kiện PASTE; autosave hoạt động; mock ẩn Khung 4 đoạn; mobile 390x844 tabs Đề bài | Bài viết.
 */
test.describe("Flow 5 — Writing editor", () => {
  test("đếm từ, chặn paste & ghi event, autosave, mock ẩn Khung 4 đoạn & mobile pane tabs", async ({
    page,
    request,
  }) => {
    const scenario = await createScenario(request, {
      titlePrefix: "E2E Writing",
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

    await page.setViewportSize(DESKTOP_VIEWPORT)
    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)

    // Trong chế độ thi thật (mock): không hiển thị nút "Viết tự do | Khung 4 đoạn".
    await expect(page.getByRole("radiogroup", { name: "Chế độ viết" })).toHaveCount(0)
    await expect(page.getByRole("radio", { name: "Khung 4 đoạn" })).toHaveCount(0)

    const editor = page.getByPlaceholder(/Bắt đầu gõ bài viết/)
    await expect(editor).toBeVisible()

    // Đếm từ cập nhật theo nội dung gõ.
    await editor.fill("Hello world")
    await expect(page.getByText("2 từ", { exact: true })).toBeVisible()
    await editor.fill("Hello world this is a test")
    await expect(page.getByText("6 từ", { exact: true })).toBeVisible()

    // Dán nội dung → bị chặn (giá trị không đổi).
    const before = await editor.inputValue()
    await dispatchPaste(page, "textarea", "INJECTED PASTE TEXT")
    await expect(editor).toHaveValue(before)
    await expect(page.getByText("6 từ", { exact: true })).toBeVisible()

    // Autosave báo "Đã lưu".
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })

    // Sự kiện PASTE được ghi vào nhật ký anti-cheat.
    await expect
      .poll(
        async () => {
          const res = await apiFetch(page, "GET", `/api/attempts/${attemptId}/events`)
          const json = await res.json()
          return json?.data?.summary?.paste ?? 0
        },
        { timeout: 15_000, message: "Chờ sự kiện PASTE được ghi nhận" }
      )
      .toBeGreaterThanOrEqual(1)

    // Mobile 390x844: chuyển tab Đề bài | Bài viết & 0 horizontal overflow.
    await page.setViewportSize(MOBILE_VIEWPORT)
    const mobileTabs = page.getByRole("radiogroup", { name: "Chuyển khung Writing" })
    await expect(mobileTabs).toBeVisible()
    await mobileTabs.getByRole("radio", { name: "Đề bài", exact: true }).click()
    await expect(page.getByText("The chart shows the number of international students")).toBeVisible()
    await assertNoHorizontalOverflow(page, "/exam/[id] Writing mobile prompt [390x844]")

    await mobileTabs.getByRole("radio", { name: "Bài viết", exact: true }).click()
    await expect(editor).toBeVisible()
    await assertNoHorizontalOverflow(page, "/exam/[id] Writing mobile editor [390x844]")
  })
})
