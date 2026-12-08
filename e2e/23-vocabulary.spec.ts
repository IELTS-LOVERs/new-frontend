import { expect, test } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import {
  apiPatch,
  apiPost,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import {
  assertNoHorizontalOverflow,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { openAs } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Phase 4 E2E — Personal Vocabulary & SM-2 Flashcards", () => {
  test("lưu 3 từ từ Bước 1 → vào Sổ từ vựng thấy 3 → ôn tập Quên / Nhớ / Dễ → thống kê cập nhật", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const suffix = uid("vocab")

    const exam = await apiPost<{ id: string }>(
      request,
      "/api/exams",
      teacher.token,
      {
        title: `E2E Vocab Flow ${suffix}`,
        description: "Đề luyện Reading có 3 thẻ từ vựng cho E2E Sổ từ vựng.",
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
              "Resilient ecosystems mitigate climate shifts and sustain biodiversity.",
            mediaIds: [],
            questionGroups: [
              {
                groupType: "short_answer",
                instructions: "Answer in one word.",
                config: {},
                questions: [
                  {
                    questionNumber: 1,
                    prompt: "What do resilient ecosystems sustain?",
                    acceptedAnswers: ["biodiversity"],
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      }
    )

    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      lessonContent: {
        preVocabulary: {
          introText: "Ôn nhanh 3 từ trọng tâm trước khi đọc bài.",
          cards: [
            {
              word: "mitigate",
              phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
              partOfSpeech: "verb",
              meaning: "làm giảm nhẹ, xoa dịu",
              contextSentence: "Resilient ecosystems mitigate climate shifts.",
            },
            {
              word: "resilient",
              phonetic: "/rɪˈzɪl.i.ənt/",
              partOfSpeech: "adjective",
              meaning: "kiên cường, phục hồi nhanh",
              contextSentence: "Resilient cities adapt to heat waves.",
            },
            {
              word: "biodiversity",
              phonetic: "/ˌbaɪ.əʊ.daɪˈvɜː.sə.ti/",
              partOfSpeech: "noun",
              meaning: "đa dạng sinh học",
              contextSentence: "Urban trees sustain biodiversity.",
            },
          ],
        },
      },
    })

    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Vocab Student ${suffix}`,
      { tier: "premium" }
    )

    await disableFullscreenGate(page)
    await openAs(page, student, `/exam/start/practice/${exam.id}`)

    // 1. Save 3 words in Step 1
    const step1 = page.locator('[data-slot="pre-lesson-step1"]')
    await expect(step1).toBeVisible({ timeout: 20_000 })

    for (const word of ["mitigate", "resilient", "biodiversity"]) {
      const saveBtn = step1.getByRole("button", { name: `Lưu từ ${word}` })
      await expect(saveBtn).toBeVisible()
      await saveBtn.click()
      await expect(
        step1.getByRole("button", { name: `Đã lưu ${word}` })
      ).toBeVisible({ timeout: 15_000 })
    }

    // 2. Visit /student/vocabulary and confirm all 3 words + stats
    await page.goto("/student/vocabulary")
    const metricStrip = page.locator('[data-slot="vocabulary-metric-strip"]')
    await expect(metricStrip).toBeVisible({ timeout: 20_000 })
    await expect(metricStrip).toContainText("3")

    for (const word of ["mitigate", "resilient", "biodiversity"]) {
      await expect(page.getByText(word).first()).toBeVisible({ timeout: 10_000 })
    }
    await assertNoHorizontalOverflow(page, "/student/vocabulary")

    // 3. Review flashcards: Quên (first card) -> Nhớ -> Dễ -> re-queued card Nhớ
    await page.getByRole("link", { name: /Ôn tập ngay \(3\)/i }).click()
    await page.waitForURL(/\/student\/vocabulary\/review/, { timeout: 15_000 })

    // Card 1: flip + Quên (re-queued)
    await expect(page.locator('[data-slot="flashcard-surface"]')).toBeVisible({
      timeout: 15_000,
    })
    await page.keyboard.press("Space")
    await page.getByRole("button", { name: /Quên/i }).click()

    // Card 2: flip + Nhớ
    await page.keyboard.press("Space")
    await page.getByRole("button", { name: /Nhớ/i }).click()

    // Card 3: flip + Dễ
    await page.keyboard.press("Space")
    await page.getByRole("button", { name: /Dễ/i }).click()

    // Re-queued Card 1 returns: flip + Nhớ
    await page.keyboard.press("Space")
    await page.getByRole("button", { name: /Nhớ/i }).click()

    // Session summary
    const summary = page.locator('[data-slot="review-session-summary"]')
    await expect(summary).toBeVisible({ timeout: 15_000 })
    await expect(summary.getByText("Hoàn thành phiên ôn tập")).toBeVisible()
    await assertNoHorizontalOverflow(page, "/student/vocabulary/review")

    // 4. Return to /student/vocabulary and verify dueToday updated to 0
    await summary.getByRole("link", { name: /Về Sổ từ vựng/i }).click()
    await page.waitForURL(/\/student\/vocabulary$/, { timeout: 15_000 })

    const updatedMetrics = page.locator('[data-slot="vocabulary-metric-strip"]')
    await expect(updatedMetrics).toBeVisible({ timeout: 15_000 })
    await expect(updatedMetrics).toContainText("0")

    monitor.assertClean()
  })
})
