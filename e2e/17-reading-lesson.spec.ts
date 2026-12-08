import { expect, test } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import {
  apiGet,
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
import { fillTextAnswer, openAs, submitAttempt, waitForExamEngine } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Phase 3 E2E — Reading 4-Step Practice Lesson", () => {
  test("Lead-in → warm-up → Reading vocab popover & highlight → Follow-up (swapped) → Summary 110w → hoàn thành", async ({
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
    const suffix = uid("read4")

    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Reading 4-Step ${suffix}`,
      description: "Đề Reading 4 bước E2E.",
      kind: "practice",
      scoringMode: "raw",
      durationMinutes: 25,
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          instructions: "Read the passage and answer.",
          passageText:
            "Urban microforests improve biodiversity and mitigate heat islands rapidly.",
          passageDoc: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", text: "Urban " },
                  { type: "text", text: "microforests", marks: [{ type: "bold" }] },
                  {
                    type: "text",
                    text: " improve biodiversity and mitigate heat islands rapidly.",
                  },
                ],
              },
            ],
          },
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Short answer",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "What do microforests improve?",
                  acceptedAnswers: ["biodiversity"],
                  explanation: "Passage states microforests improve biodiversity.",
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })

    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      practiceFlow: {
        swapStep3And4: true,
      },
      lessonContent: {
        preVocabulary: {
          introText: "Khám phá mô hình microforests trước khi đọc bài.",
          cards: [
            {
              word: "microforests",
              phonetic: "/ˈmaɪkrəʊˌfɒrɪsts/",
              partOfSpeech: "noun",
              meaning: "rừng thu nhỏ đô thị",
              meaningEn: "dense compact urban forests",
            },
          ],
          warmupGroups: [
            {
              groupType: "multiple_choice_single",
              instructions: "Chọn nghĩa đúng của từ microforests",
              config: {
                options: [
                  { id: "A", text: "Rừng thu nhỏ đô thị" },
                  { id: "B", text: "Nhà máy điện gió" },
                ],
              },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Microforests nghĩa là gì?",
                  acceptedAnswers: ["A"],
                  points: 1,
                },
              ],
            },
          ],
        },
        postVocabulary: {
          exerciseGroups: [
            {
              groupType: "sentence_completion",
              instructions: "Hoàn thành câu sau",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Dense urban trees help ___ heat islands.",
                  acceptedAnswers: ["mitigate"],
                  points: 1,
                },
              ],
            },
          ],
          summaryWriting: {
            promptText: "Tóm tắt bài đọc bằng 100–120 từ.",
            minWords: 100,
            maxWords: 120,
            outlineHints: ["Nêu lợi ích chính của rừng thu nhỏ đô thị."],
            targetCardIds: [],
          },
        },
      },
    })

    // Read back card ID and attach to summaryWriting.targetCardIds
    const builderExam = await apiGet<{
      lessonContent?: {
        preVocabulary?: { cards?: Array<{ _id?: string; id?: string }> }
      }
    }>(request, `/api/exams/${exam.id}`, teacher.token)
    const cardId =
      builderExam.lessonContent?.preVocabulary?.cards?.[0]?._id ??
      builderExam.lessonContent?.preVocabulary?.cards?.[0]?.id
    expect(cardId).toBeTruthy()

    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      practiceFlow: {
        swapStep3And4: true,
      },
      lessonContent: {
        preVocabulary: {
          introText: "Khám phá mô hình microforests trước khi đọc bài.",
          cards: [
            {
              _id: cardId,
              word: "microforests",
              phonetic: "/ˈmaɪkrəʊˌfɒrɪsts/",
              partOfSpeech: "noun",
              meaning: "rừng thu nhỏ đô thị",
              meaningEn: "dense compact urban forests",
            },
          ],
          warmupGroups: [
            {
              groupType: "multiple_choice_single",
              instructions: "Chọn nghĩa đúng của từ microforests",
              config: {
                options: [
                  { id: "A", text: "Rừng thu nhỏ đô thị" },
                  { id: "B", text: "Nhà máy điện gió" },
                ],
              },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Microforests nghĩa là gì?",
                  acceptedAnswers: ["A"],
                  points: 1,
                },
              ],
            },
          ],
        },
        postVocabulary: {
          exerciseGroups: [
            {
              groupType: "sentence_completion",
              instructions: "Hoàn thành câu sau",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Dense urban trees help ___ heat islands.",
                  acceptedAnswers: ["mitigate"],
                  points: 1,
                },
              ],
            },
          ],
          summaryWriting: {
            promptText: "Tóm tắt bài đọc bằng 100–120 từ.",
            minWords: 100,
            maxWords: 120,
            outlineHints: ["Nêu lợi ích chính của rừng thu nhỏ đô thị."],
            targetCardIds: [cardId!],
          },
        },
      },
    })

    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Reading Lesson ${suffix}`,
      { tier: "premium" }
    )

    await disableFullscreenGate(page)
    await openAs(page, student, `/exam/start/practice/${exam.id}`)

    // Step 1: Lead-in + card + Warm-up
    const step1 = page.locator('[data-slot="pre-lesson-step1"]')
    await expect(step1).toBeVisible({ timeout: 20_000 })
    await expect(
      step1.locator('[data-slot="vocabulary-card"]').getByText("rừng thu nhỏ đô thị", { exact: true })
    ).toBeVisible()

    await step1
      .locator('[data-slot="warmup-exercise"]')
      .getByText("Rừng thu nhỏ đô thị", { exact: true })
      .click()
    await step1.getByRole("button", { name: "Kiểm tra" }).click()
    await expect(step1.getByText("1/1 đúng")).toBeVisible({ timeout: 15_000 })

    // Enter Step 2 Reading room
    await page.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await waitForExamEngine(page)
    const attemptId = page.url().match(/\/exam\/([^/?#]+)/)![1]

    // Click decorated vocab word in passage to open VocabularyCardPopover
    const vocabSpan = page.locator(`[data-vocab-card-id="${cardId}"]`).first()
    await expect(vocabSpan).toBeVisible({ timeout: 15_000 })
    await vocabSpan.click()
    await expect(page.getByText("rừng thu nhỏ đô thị").first()).toBeVisible({
      timeout: 10_000,
    })
    await page.keyboard.press("Escape")

    // Answer Reading question and submit
    await fillTextAnswer(page, 0, "biodiversity")
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({
      timeout: 20_000,
    })
    await submitAttempt(page)

    // /submitted CTA lands on post_vocabulary first (swapStep3And4 = true)
    await page.goto(`/exam/${attemptId}/submitted`)
    const lessonCta = page.getByRole("link", {
      name: /Tiếp tục bài học sau khi nộp/i,
    })
    await expect(lessonCta).toBeVisible({ timeout: 20_000 })
    await lessonCta.click()

    await page.waitForURL(
      new RegExp(`/exam/${attemptId}/lesson\\?step=post_vocabulary`),
      { timeout: 20_000 }
    )

    // Follow-up exercise check
    const followUpInput = page.getByPlaceholder("Nhập câu trả lời...").first()
    await followUpInput.fill("mitigate")
    await page.getByRole("button", { name: "Kiểm tra" }).click()
    await expect(page.getByText("1/1 đúng")).toBeVisible({ timeout: 15_000 })

    // Summary writing: 110 words including "microforests"
    const summaryWords = [
      "microforests",
      ...Array.from({ length: 109 }, (_, i) => `word${i}`),
    ].join(" ")
    const summaryTextarea = page.getByLabel("Nội dung bài tóm tắt")
    await summaryTextarea.fill(summaryWords)

    await expect(page.getByTestId("word-range-meter")).toHaveAttribute(
      "data-zone",
      "in_range"
    )
    await expect(page.getByTestId(`target-card-${cardId}`)).toHaveAttribute(
      "data-vocab-detected",
      "true"
    )

    await page.getByRole("checkbox", { name: /microforests/i }).check()
    await page.getByRole("button", { name: "Đánh dấu hoàn thành" }).click()

    // Advances to swapped next step (resources)
    await page.waitForURL(
      new RegExp(`/exam/${attemptId}/lesson\\?step=resources`),
      { timeout: 15_000 }
    )
    await assertNoHorizontalOverflow(page, `/exam/${attemptId}/lesson`)
    monitor.assertClean()
  })
})
