import { test, expect } from "@playwright/test"
import { apiFetch, disableFullscreenGate } from "./helpers"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import { createScenario } from "./support/scenario"
import {
  fillTextAnswer,
  openAs,
  readTextAnswers,
  readTimerSeconds,
  startAttemptFromLobby,
  waitForExamEngine,
} from "./support/exam"

/**
 * Flow 7 (frontend-spec §12.2) — Recovery & ExamBottomPalette filter.
 * Trả lời 3 câu → kiểm tra filter "Chưa làm" → trả lời hết 5 câu → F5 →
 * đáp án còn nguyên, đồng hồ lệch ≤ 2s, dữ liệu vẫn đồng bộ.
 */
test.describe("Flow 7 — Recovery sau F5", () => {
  test("F5 giữ nguyên 5 đáp án, đồng hồ ±2s & palette Chưa làm", async ({ page, request }) => {
    const answers = ["ans-1", "ans-2", "ans-3", "ans-4", "ans-5"]

    const scenario = await createScenario(request, {
      titlePrefix: "E2E Recovery",
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          questions: answers.map((answer, index) => ({
            skill: "listening" as const,
            type: "form_completion",
            part: 1,
            prompt: `Recovery question ${index + 1}`,
            acceptedAnswers: [answer],
          })),
        },
      ],
    })

    await page.setViewportSize(DESKTOP_VIEWPORT)
    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)

    // Trả lời 3 câu đầu → kiểm tra ExamBottomPalette bộ lọc "Chưa làm" chỉ giữ câu 4 & 5.
    for (let i = 0; i < 3; i++) {
      await fillTextAnswer(page, i, answers[i])
    }
    const filterGroup = page.getByRole("radiogroup", { name: "Lọc câu hỏi" })
    await filterGroup.getByRole("radio", { name: "Chưa làm", exact: true }).click()
    await expect(page.locator("footer").getByRole("button", { name: "1", exact: true })).toHaveCount(0)
    await expect(page.locator("footer").getByRole("button", { name: "4", exact: true })).toBeVisible()
    await expect(page.locator("footer").getByRole("button", { name: "5", exact: true })).toBeVisible()

    // Chuyển lại "Tất cả", điền nốt câu 4 & 5 và chờ autosave xác nhận.
    await filterGroup.getByRole("radio", { name: "Tất cả", exact: true }).click()
    for (let i = 3; i < answers.length; i++) {
      await fillTextAnswer(page, i, answers[i])
    }
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })

    // Ghi lại đồng hồ + thời điểm trước khi F5.
    const timerBefore = await readTimerSeconds(page)
    const wallBefore = Date.now()

    await page.reload()
    await waitForExamEngine(page)

    const timerAfter = await readTimerSeconds(page)
    const wallAfter = Date.now()

    // 1) Toàn bộ 5 đáp án còn nguyên.
    expect(await readTextAnswers(page)).toEqual(answers)

    // 2) Đồng hồ tiếp tục đúng trong sai số ±2s so với thời gian thực đã trôi.
    const elapsedSeconds = (wallAfter - wallBefore) / 1000
    const timerDelta = timerBefore - timerAfter
    expect(
      Math.abs(timerDelta - elapsedSeconds),
      `timer lệch quá 2s (trước=${timerBefore}, sau=${timerAfter}, trôi=${elapsedSeconds.toFixed(2)}s)`
    ).toBeLessThanOrEqual(2)

    // 3) Đáp án vẫn đồng bộ lên server sau khi khôi phục.
    await expect
      .poll(
        async () => {
          const res = await apiFetch(page, "GET", `/api/attempts/${attemptId}`)
          const json = await res.json()
          const values = (json?.data?.answers ?? []).map((a: { value: string }) => a.value)
          return values.sort()
        },
        { timeout: 15_000 }
      )
      .toEqual([...answers].sort())
  })
})
