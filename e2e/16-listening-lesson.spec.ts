import { expect, test } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import {
  apiGet,
  apiPatch,
  apiPost,
  buildSilentWavBuffer,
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

async function uploadLongSilentWav(
  request: Parameters<typeof apiPost>[0],
  token: string,
  durationMs = 12_000
): Promise<string> {
  const wavBytes = buildSilentWavBuffer(durationMs)
  const presign = await apiPost<{ mediaId: string; uploadUrl: string }>(
    request,
    "/api/media/presign",
    token,
    {
      filename: `e2e-lesson-${Date.now()}.wav`,
      mimeType: "audio/wav",
      type: "audio",
      size: wavBytes.length,
    }
  )
  const putRes = await request.put(presign.uploadUrl, {
    headers: { "Content-Type": "audio/wav" },
    data: wavBytes,
  })
  expect(putRes.ok()).toBeTruthy()
  await apiPost(request, `/api/media/${presign.mediaId}/confirm`, token)
  return presign.mediaId
}

test.describe("Phase 3 E2E — Listening 5-Step Practice Lesson", () => {
  test("Step 1 lobby → Step 2 Skip Intro & 0.5–2.0× → /submitted CTA → Dictation check → swapStep3And4", async ({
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
    const audioId = await uploadLongSilentWav(request, teacher.token, 12_000)

    const suffix = uid("listen5")
    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Listening 5-Step ${suffix}`,
      description: "Đề Listening 5 bước E2E.",
      kind: "practice",
      scoringMode: "raw",
      durationMinutes: 20,
      listeningAudioMediaId: audioId,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          instructions: "Answer the question.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "form_completion",
              instructions: "Complete the form.",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Meeting room name",
                  acceptedAnswers: ["oakwood"],
                  explanation: "The speaker mentions Oakwood room at 0:08.",
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })

    const detail = await apiGet<{
      sections: Array<{ id: string }>
    }>(request, `/api/exams/${exam.id}`, teacher.token)
    const sectionId = detail.sections[0].id

    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      practiceFlow: {
        swapStep3And4: false,
        listeningIntroEndSeconds: 5,
      },
      lessonContent: {
        preVocabulary: {
          introText: "Trước khi nghe, hãy nắm vững từ oakwood và auditorium.",
          cards: [
            {
              word: "auditorium",
              phonetic: "/ˌɔːdɪˈtɔːriəm/",
              partOfSpeech: "noun",
              meaning: "hội trường",
              meaningEn: "a large hall for public events",
            },
          ],
        },
        dictation: {
          segments: [
            {
              sectionId,
              order: 1,
              speaker: "Guide",
              startSec: 1,
              endSec: 8,
              clozeText: "Welcome to the {{b1}} in the main {{b2}}.",
              blanks: [
                { key: "b1", acceptedAnswers: ["oakwood"] },
                { key: "b2", acceptedAnswers: ["auditorium"] },
              ],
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
      `Listening Lesson ${suffix}`,
      { tier: "premium" }
    )

    await disableFullscreenGate(page)
    await openAs(page, student, `/exam/start/practice/${exam.id}`)

    // Step 1 lobby renders automatically with NO mode chooser UI
    const step1Card = page.locator('[data-slot="pre-lesson-step1"]')
    await expect(step1Card).toBeVisible({ timeout: 20_000 })
    await expect(
      step1Card.getByRole("heading", { name: "auditorium", exact: true })
    ).toBeVisible()
    await expect(
      step1Card.locator('[data-slot="vocabulary-card"]').getByText("hội trường", { exact: true })
    ).toBeVisible()
    await expect(page.getByText("Chọn chế độ")).toHaveCount(0)

    // Start exam → Step 2
    await page.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await waitForExamEngine(page)
    const attemptId = page.url().match(/\/exam\/([^/?#]+)/)![1]

    // Verify Skip Intro and expanded 0.5–2.0× playback rates
    await expect(page.getByRole("button", { name: "Skip Intro" })).toBeVisible({
      timeout: 15_000,
    })
    const rateSelect = page.getByRole("combobox", { name: "Tốc độ phát" })
    await rateSelect.click()
    await expect(page.getByRole("option", { name: "0.5×" })).toBeVisible()
    await expect(page.getByRole("option", { name: "2×" })).toBeVisible()
    await page.getByRole("option", { name: "1.5×" }).click()
    await expect(rateSelect).toContainText("1.5×")

    // Answer and submit
    await fillTextAnswer(page, 0, "oakwood")
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({
      timeout: 20_000,
    })
    await submitAttempt(page)

    // Visit /submitted and click primary lesson CTA
    await page.goto(`/exam/${attemptId}/submitted`)
    const lessonCta = page.getByRole("link", {
      name: /Tiếp tục bài học sau khi nộp/i,
    })
    await expect(lessonCta).toBeVisible({ timeout: 20_000 })
    await lessonCta.click()

    await page.waitForURL(new RegExp(`/exam/${attemptId}/lesson`), {
      timeout: 20_000,
    })
    await expect(
      page.getByRole("heading", { name: /Nghe điền lời thoại/i })
    ).toBeVisible({ timeout: 20_000 })

    // Complete Dictation (1 right, 1 wrong)
    const inputs = page.locator("input[data-blank-key]")
    await expect(inputs).toHaveCount(2)
    await inputs.nth(0).fill("oakwood")
    await inputs.nth(1).fill("wrongword")
    await page.getByRole("button", { name: "Kiểm tra" }).click()

    await expect(inputs.nth(0)).toHaveAttribute("data-status", "correct", {
      timeout: 15_000,
    })
    await expect(inputs.nth(1)).toHaveAttribute("data-status", "wrong")
    await expect(page.getByText("1/2").first()).toBeVisible()
    await expect(page.getByText("auditorium").first()).toBeVisible()

    // Swap Step 3 and 4 via PATCH lesson, reload and verify order changed
    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      practiceFlow: {
        swapStep3And4: true,
        listeningIntroEndSeconds: 5,
      },
    })
    await page.reload()
    const stepItems = page.locator('nav[aria-label="Tiến trình bài học"] ol li button')
    await expect(stepItems.first()).toBeVisible({ timeout: 15_000 })
    const labels = await stepItems.allInnerTexts()
    const resIdx = labels.findIndex((t) => t.includes("Học liệu"))
    const dictIdx = labels.findIndex((t) => t.includes("Nghe điền lời thoại"))
    expect(resIdx).toBeGreaterThan(-1)
    expect(dictIdx).toBeGreaterThan(-1)
    expect(resIdx).toBeLessThan(dictIdx)

    await assertNoHorizontalOverflow(page, `/exam/${attemptId}/lesson`)
    monitor.assertClean()
  })

  test("đề practice cũ không có lessonContent/resources không hiện CTA lesson trên /submitted", async ({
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
    const audioId = await uploadLongSilentWav(request, teacher.token, 1000)
    const suffix = uid("legacy-listen")

    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Legacy Practice ${suffix}`,
      kind: "practice",
      scoringMode: "raw",
      durationMinutes: 15,
      listeningAudioMediaId: audioId,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Part 1",
          instructions: "Answer.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "form_completion",
              instructions: "Fill.",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Name",
                  acceptedAnswers: ["tom"],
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
      `Legacy Student ${suffix}`
    )
    const started = await apiPost<{ attemptId: string }>(
      request,
      "/api/attempts",
      student.token,
      { examId: exam.id }
    )
    await apiPost(request, `/api/attempts/${started.attemptId}/submit`, student.token)

    await disableFullscreenGate(page)
    await openAs(page, student, `/exam/${started.attemptId}/submitted`)
    await expect(
      page.getByRole("heading", { name: /Bạn đã hoàn thành bài luyện tập/i })
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page.getByRole("link", { name: /Tiếp tục bài học sau khi nộp/i })
    ).toHaveCount(0)

    monitor.assertClean()
  })
})
