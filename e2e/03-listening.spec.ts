import { test, expect } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import { apiPatch, loginViaApi, uploadSilentWavMedia } from "./support/api"
import { createScenario } from "./support/scenario"
import {
  fillTextAnswer,
  openAs,
  startAttemptFromLobby,
  startExamViaDialog,
  submitAttempt,
} from "./support/exam"

/**
 * Flow 3 (frontend-spec §12.2) — Listening.
 * HS vào lobby, tick đồng ý quy chế, bắt đầu làm bài, trả lời câu Listening,
 * chờ autosave "Đã lưu" rồi nộp bài → điều hướng thẳng về /student/results/<id>?justSubmitted=1.
 * Đồng thời kiểm chứng điều khiển audio ở chế độ mock (ẩn tua/tốc độ) vs practice (hiện -5s/+5s/Skip Intro/Tốc độ).
 */
test.describe("Flow 3 — Listening", () => {
  test("lobby → trả lời → autosave Đã lưu → nộp bài (mock ẩn tua/tốc độ)", async ({
    page,
    request,
  }) => {
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const audioId = await uploadSilentWavMedia(request, teacher.token, `e2e-mock-${Date.now()}.wav`)

    const scenario = await createScenario(request, {
      titlePrefix: "E2E Listening",
      listeningAudioMediaId: audioId,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          instructions: "Answer questions 1-2.",
          questions: [
            {
              skill: "listening",
              type: "form_completion",
              part: 1,
              prompt: "The city is",
              acceptedAnswers: ["london"],
            },
          ],
          // Multiple choice cần nhóm riêng (group type mới render danh sách lựa chọn).
          extraGroups: [
            {
              type: "multiple_choice_single",
              config: {
                options: [
                  { id: "A", text: "9:00" },
                  { id: "B", text: "10:30" },
                  { id: "C", text: "14:00" },
                ],
              },
              questions: [
                {
                  skill: "listening",
                  type: "multiple_choice_single",
                  part: 1,
                  prompt: "What time does the tour start?",
                  acceptedAnswers: ["B"],
                },
              ],
            },
          ],
        },
      ],
    })

    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")

    // Lobby: tick đồng ý quy chế rồi bắt đầu.
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)

    // Ở chế độ thi thật (mock): các nút tua & tốc độ của practice phải bị ẩn.
    await expect(page.getByText(`e2e-mock-`).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("button", { name: "Tua lùi 5 giây" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Tua tới 5 giây" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Skip Intro" })).toHaveCount(0)
    await expect(page.getByRole("combobox", { name: "Tốc độ phát" })).toHaveCount(0)

    // Trả lời câu 1 (text) → chờ autosave "Đã lưu".
    await fillTextAnswer(page, 0, "london")
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })

    // Trả lời câu 2 (multiple choice).
    await page.getByText("10:30", { exact: true }).click()

    // Nộp bài → /student/results/[attemptId]?justSubmitted=1 với banner & thẻ điểm.
    await submitAttempt(page)
    expect(page.url()).toContain(`/student/results/${attemptId}`)
    await expect(page.locator('[data-slot="just-submitted-banner"]')).toContainText(
      "Đã nộp bài thi thành công!"
    )
    await expect(page.getByText("TỔNG ĐIỂM BAND")).toBeVisible({ timeout: 20_000 })
  })

  test("chế độ practice Listening hiển thị điều khiển -5s, +5s, Skip Intro và Tốc độ phát", async ({
    page,
    request,
  }) => {
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const audioId = await uploadSilentWavMedia(
      request,
      teacher.token,
      `e2e-practice-${Date.now()}.wav`
    )

    const scenario = await createScenario(request, {
      titlePrefix: "E2E Practice Listening",
      kind: "practice",
      listeningAudioMediaId: audioId,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          instructions: "Practice audio controls check.",
          questions: [
            {
              skill: "listening",
              type: "form_completion",
              part: 1,
              prompt: "Speaker name is",
              acceptedAnswers: ["alice"],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${scenario.examId}/lesson`, scenario.teacher.token, {
      practiceFlow: {
        listeningIntroEndSeconds: 15,
      },
    })

    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student/practice")
    await page.getByRole("radio", { name: "Listening", exact: true }).click()
    await page.getByPlaceholder("Tìm đề luyện tập...").fill(scenario.examTitle)

    const card = page.locator('[data-slot="practice-card"]', { hasText: scenario.examTitle }).first()
    await expect(card).toBeVisible({ timeout: 20_000 })
    await startExamViaDialog(page, card.getByRole("button", { name: "Luyện ngay" }))

    // Practice mode exposes -5s, +5s, Skip Intro, and playback rate selector.
    await expect(page.getByRole("button", { name: "Tua lùi 5 giây" })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("button", { name: "Tua tới 5 giây" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Skip Intro" })).toBeVisible()
    const rateSelect = page.getByRole("combobox", { name: "Tốc độ phát" })
    await expect(rateSelect).toBeVisible()
    await rateSelect.click()
    await page.getByRole("option", { name: "1.25×" }).click()
    await expect(rateSelect).toContainText("1.25×")
  })
})
