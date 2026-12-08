import { test, expect, type Page } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN, disableFullscreenGate } from "./helpers"
import {
  apiGet,
  apiPatch,
  apiPost,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs, submitAttempt } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  },
})

async function passMicCheck(page: Page) {
  const continueBtn = page.getByRole("button", {
    name: "Micro hoạt động tốt, vào bài",
  })
  await expect(continueBtn).toBeVisible({ timeout: 20_000 })
  await expect(continueBtn).toBeEnabled({ timeout: 20_000 })
  await continueBtn.click()
  await expect(continueBtn).toHaveCount(0, { timeout: 10_000 })
}

async function createSpeakingExamViaApi(
  request: Parameters<typeof apiPost>[0],
  token: string,
  opts: {
    title: string
    kind: "practice" | "mock"
    parts: Array<1 | 2 | 3>
    withBuilderSupport?: boolean
  }
) {
  const sections = opts.parts.map((part) => {
    if (part === 2) {
      return {
        skill: "speaking",
        part: 2,
        title: "Speaking Part 2",
        instructions: "Talk about the topic for 1 to 2 minutes.",
        mediaIds: [],
        questionGroups: [
          {
            groupType: "speaking_part_2",
            instructions: "Cue Card",
            config: {
              prepTimeSeconds: 15,
              speakTimeSeconds: 30,
              cueCard: `Describe a memorable trip (${opts.title}).`,
              bulletPoints: [
                "where you went",
                "who you went with",
                "why it was memorable",
              ],
            },
            questions: [
              {
                questionNumber: 1,
                prompt: `Describe a memorable trip (${opts.title}).`,
                acceptedAnswers: [],
                points: 1,
                ...(opts.withBuilderSupport
                  ? {
                      speakingSupport: {
                        sampleAnswerText:
                          "Two years ago I visited Da Lat with my close friends, and the cool weather left a lasting impression on me.",
                        builder: {
                          directAnswer: "State the place and time clearly.",
                          reason: "Explain why you chose that destination.",
                          example: "Share one specific activity you enjoyed.",
                          conclusion: "Summarize how it made you feel.",
                        },
                        suggestedVocabulary: ["breathtaking", "unforgettable"],
                      },
                    }
                  : {}),
              },
            ],
          },
        ],
      }
    }

    return {
      skill: "speaking",
      part,
      title: `Speaking Part ${part}`,
      instructions:
        part === 1
          ? "Answer short personal questions."
          : "Discuss abstract follow-up questions.",
      mediaIds: [],
      questionGroups: [
        {
          groupType: `speaking_part_${part}`,
          instructions: `Speaking Part ${part} questions`,
          config: { answerTimeSeconds: part === 3 ? 45 : 20 },
          questions: [
            {
              questionNumber: 1,
              prompt:
                part === 1
                  ? `Do you enjoy travelling? (${opts.title})`
                  : `How does tourism affect local communities? (${opts.title})`,
              acceptedAnswers: [],
              points: 1,
              ...(opts.withBuilderSupport
                ? {
                    speakingSupport: {
                      sampleAnswerText:
                        "Yes, travelling helps me unwind and broaden my cultural horizons.",
                      builder: {
                        directAnswer: "Give a clear yes/no and main preference.",
                        reason: "Explain one clear benefit.",
                        example: "Mention a recent trip or routine.",
                        conclusion: "Wrap up with a concise takeaway.",
                      },
                      suggestedVocabulary: ["unwind", "broaden horizons"],
                    },
                  }
                : {}),
            },
          ],
        },
      ],
    }
  })

  const created = await apiPost<{ id: string }>(request, "/api/exams", token, {
    title: opts.title,
    description: `E2E Speaking ${opts.kind} (${opts.parts.join("+")})`,
    kind: opts.kind,
    scoringMode: opts.kind === "practice" ? "raw" : "band",
    durationMinutes: 15,
    ...(opts.kind === "practice" && opts.parts.length === 1
      ? { curriculum: { part: opts.parts[0] } }
      : {}),
    sections,
  })
  await apiPatch(request, `/api/exams/${created.id}/publish`, token)

  const detail = await apiGet<{
    id: string
    sections: Array<{
      part: number
      questionGroups: Array<{ questions: Array<{ id: string }> }>
    }>
  }>(request, `/api/exams/${created.id}`, token)

  const questionIds = detail.sections.flatMap((s) =>
    s.questionGroups.flatMap((g) => g.questions.map((q) => q.id))
  )
  return { examId: created.id, questionIds }
}

test.describe("Flow 21 — Speaking End-to-End (Authoring, Practice, Mock, Grading & Privacy)", () => {
  test("Giáo viên tạo & xuất bản đề Speaking (Part 1 + Part 2 Cue Card) qua trình soạn đề", async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const suffix = uid("spk-author")
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )

    await openAs(page, teacher, "/teacher/exams/new")
    await page.getByRole("button", { name: /Tuỳ chỉnh/ }).click()
    await page.getByRole("button", { name: "Tạo đề thi" }).click()
    await page.waitForURL(/\/teacher\/exams\/[^/]+\/edit$/, { timeout: 20_000 })

    // Đổi tiêu đề đề thi
    const titleInput = page.locator("header input").first()
    await expect(titleInput).toBeVisible({ timeout: 15_000 })
    await titleInput.fill(`E2E Speaking Builder ${suffix}`)

    // Thêm phần Speaking Part 1
    await page.getByRole("button", { name: "Speaking", exact: true }).click()
    await expect(page.getByText("Part 1 — Phỏng vấn")).toBeVisible({ timeout: 10_000 })
    const p1Editor = page.getByLabel("Nội dung câu hỏi Speaking 1")
    await p1Editor.click()
    await p1Editor.fill(`What is your favorite hobby? (${suffix})`)

    // Thêm phần Speaking Part 2 (Cue Card)
    await page.getByRole("button", { name: "Speaking", exact: true }).click()
    await expect(page.getByText("Part 2 — Cue Card")).toBeVisible({ timeout: 10_000 })
    const p2Editor = page.getByLabel("Nội dung Cue Card")
    await p2Editor.click()
    await p2Editor.fill(`Describe a skill you want to learn (${suffix}).`)

    // Thêm ý gợi ý vào Cue Card
    const bullet1 = page.getByRole("textbox", { name: "Ý gợi ý 1", exact: true })
    await bullet1.fill("what the skill is")

    // Chờ debounce editor + autosave ổn định
    await page.waitForTimeout(500)

    // Xuất bản đề thi
    await page.getByRole("button", { name: "Xuất bản đề" }).click()
    const forcePublishBtn = page.getByRole("button", { name: "Vẫn xuất bản" })
    if (await forcePublishBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await forcePublishBtn.click()
    }

    await expect(page.getByText("Xuất bản đề thi thành công!")).toBeVisible({
      timeout: 20_000,
    })
    await page.getByRole("button", { name: "Để sau" }).click()
    await expect(page.getByText("Đã xuất bản").first()).toBeVisible()

    monitor.assertClean()
  })

  test("Practice Speaking: lọc catalog (Part 1/2/3/Full đề), multi-take (take 2 → chọn take 1), Builder 4 bước, AI Speaking feedback & SaveWordButton", async ({
    page,
    request,
  }) => {
    test.setTimeout(150_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const suffix = uid("spk-prac")
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Speaking Practice ${seq}`,
      { tier: "premium" }
    )

    // Tạo đủ 4 dạng trong catalog: Part 1, Part 2, Part 3, Full đề (1+2+3)
    const p1Title = `E2E Spk Part1 ${suffix}`
    const p2Title = `E2E Spk Part2 ${suffix}`
    const p3Title = `E2E Spk Part3 ${suffix}`
    const fullTitle = `E2E Spk Full ${suffix}`

    const [p1Exam] = await Promise.all([
      createSpeakingExamViaApi(request, teacher.token, {
        title: p1Title,
        kind: "practice",
        parts: [1],
        withBuilderSupport: true,
      }),
      createSpeakingExamViaApi(request, teacher.token, {
        title: p2Title,
        kind: "practice",
        parts: [2],
      }),
      createSpeakingExamViaApi(request, teacher.token, {
        title: p3Title,
        kind: "practice",
        parts: [3],
      }),
      createSpeakingExamViaApi(request, teacher.token, {
        title: fullTitle,
        kind: "practice",
        parts: [1, 2, 3],
      }),
    ])

    await openAs(page, student, "/student/practice")

    // Chọn tab Speaking & lọc theo search suffix để cô lập đề vừa tạo
    await page
      .getByRole("radiogroup", { name: "Chọn kỹ năng luyện tập" })
      .getByRole("radio", { name: "Speaking" })
      .click()

    const searchInput = page.getByLabel("Tìm đề luyện tập")
    await searchInput.fill(suffix)
    await searchInput.press("Enter")

    await expect(page.getByRole("heading", { name: p1Title })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("heading", { name: p2Title })).toBeVisible()
    await expect(page.getByRole("heading", { name: p3Title })).toBeVisible()
    await expect(page.getByRole("heading", { name: fullTitle })).toBeVisible()

    const partFilterGroup = page.getByRole("group", {
      name: "Chọn phần Speaking",
    })

    // Lọc Part 1
    await partFilterGroup.getByRole("button", { name: "Part 1" }).click()
    await expect(page.getByRole("heading", { name: p1Title })).toBeVisible()
    await expect(page.getByRole("heading", { name: p2Title })).toHaveCount(0)
    await expect(page.getByRole("heading", { name: p3Title })).toHaveCount(0)

    // Lọc Part 2
    await partFilterGroup.getByRole("button", { name: "Part 2" }).click()
    await expect(page.getByRole("heading", { name: p2Title })).toBeVisible()
    await expect(page.getByRole("heading", { name: p1Title })).toHaveCount(0)

    // Lọc Part 3
    await partFilterGroup.getByRole("button", { name: "Part 3" }).click()
    await expect(page.getByRole("heading", { name: p3Title })).toBeVisible()
    await expect(page.getByRole("heading", { name: p2Title })).toHaveCount(0)

    // Lọc Full đề
    await partFilterGroup.getByRole("button", { name: "Full đề" }).click()
    await expect(page.getByRole("heading", { name: fullTitle })).toBeVisible()
    await expect(page.getByRole("heading", { name: p1Title })).toHaveCount(0)

    // Quay về Part 1 và mở bài luyện Speaking Part 1
    await partFilterGroup.getByRole("button", { name: "Part 1" }).click()
    const p1Card = page
      .locator('[data-slot="practice-card"]')
      .filter({ hasText: p1Title })
      .first()
    await expect(p1Card).toBeVisible()
    await p1Card.getByRole("button", { name: "Luyện ngay" }).click()

    const startDialog = page.getByRole("dialog")
    await expect(startDialog).toBeVisible()
    await startDialog.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await page.waitForURL(/\/exam\/[^/]+$/, { timeout: 20_000 })
    const attemptId = page.url().match(/\/exam\/([^/?#]+)/)![1]

    // 1. Mic Check pass với fake audio stream
    await passMicCheck(page)

    // 2. Multi-take: Thu Lần 1 → Lần 2 → chọn lại Lần 1
    const recordBtn = page.getByRole("button", { name: "Bắt đầu ghi âm" })
    await expect(recordBtn).toBeVisible({ timeout: 15_000 })

    // Take 1
    await recordBtn.click()
    await page.waitForTimeout(1_300)
    await page.getByRole("button", { name: "Dừng ghi âm" }).click()
    const take1Row = page
      .locator("div.rounded-lg.border")
      .filter({ has: page.getByText("Lần 1", { exact: true }) })
      .first()
    await expect(take1Row).toBeVisible({ timeout: 25_000 })
    await expect(take1Row.getByText("Bản đang chọn")).toBeVisible({
      timeout: 25_000,
    })

    // Take 2
    await page.getByRole("button", { name: "Bắt đầu ghi âm" }).click()
    await page.waitForTimeout(1_300)
    await page.getByRole("button", { name: "Dừng ghi âm" }).click()
    const take2Row = page
      .locator("div.rounded-lg.border")
      .filter({ has: page.getByText("Lần 2", { exact: true }) })
      .first()
    await expect(take2Row).toBeVisible({ timeout: 25_000 })
    await expect(take2Row.getByText("Bản đang chọn")).toBeVisible({
      timeout: 25_000,
    })

    // Chọn lại Lần 1
    await take1Row.getByRole("button", { name: "Dùng bản này" }).click()
    await expect(take1Row.getByText("Bản đang chọn")).toBeVisible({
      timeout: 15_000,
    })
    await expect(take2Row.getByRole("button", { name: "Dùng bản này" })).toBeVisible()

    // 3. Builder 4 bước: điền đủ 4/4 rồi bấm ↻ Chọn lại
    await page.getByLabel("Trả lời").fill("Yes, I really love travelling.")
    await page.getByLabel("Lý do").fill("It helps me relax after exams.")
    await page.getByLabel("Ví dụ").fill("Last summer I went to Hoi An.")
    await page.getByLabel("Kết luận").fill("Overall, travelling refreshes my mind.")

    await expect(page.getByText("4/4 bước")).toBeVisible()
    await expect(
      page.getByText(/Câu trả lời đã hoàn chỉnh/)
    ).toBeVisible()

    await page.getByRole("button", { name: /Chọn lại/ }).click()
    await expect(page.getByText("0/4 bước")).toBeVisible()

    // Mock endpoint AI Speaking feedback trước khi nộp & mở tab AI chấm Speaking
    const vocabWord = `serendipity_${seq}`
    let aiRequested = false
    const mockFeedback = {
      id: "65f000000000000000000101",
      attemptId,
      studentId: student.user.id,
      examId: p1Exam.examId,
      requestedBy: student.user.id,
      status: "succeeded",
      promptVersion: "speaking.feedback.v2",
      overallBand: 7.0,
      criteria: { fc: 7.0, lr: 7.5, gra: 6.5, p: 7.0 },
      criteriaComments: {
        fc: "Trôi chảy tốt, ít ngập ngừng.",
        lr: "Từ vựng tự nhiên.",
        gra: "Câu phức tương đối ổn.",
        p: "Phát âm rõ ràng.",
      },
      overallCommentVi: "Câu trả lời tự nhiên và bám sát câu hỏi.",
      perQuestion: [
        {
          questionId: p1Exam.questionIds[0],
          recordingId: "rec-mock-1",
          part: 1,
          transcript: {
            text: "Yes, I really enjoy travelling because it helps me unwind.",
            segments: [
              {
                start: 0,
                end: 2.5,
                text: "Yes, I really enjoy travelling because it helps me unwind.",
              },
            ],
            hasNativeTimestamps: true,
          },
          metrics: {
            wpm: 132,
            speakingSec: 2.5,
            wordCount: 10,
            longPauses: [],
            fillers: { total: 0, byWord: {} },
            fillersPerMinute: 0,
          },
          prosody: {
            pronunciationBand: 7.0,
            intonationVi: "Ngữ điệu lên xuống tự nhiên.",
            stressVi: "Nhấn trọng âm từ khóa chính xác.",
            endingSoundsVi: "Âm cuối rõ ràng.",
            rhythmVi: "Nhịp nói đều và dễ nghe.",
            audioIssues: [
              {
                quote: "helps",
                issueType: "ending_sound",
                startSec: 1.4,
                explanationVi: "Âm cuối /s/ chưa bật rõ khi nối câu.",
                tipVi: "Giữ nhẹ luồng hơi ở cuối từ để rõ âm /s/.",
              },
            ],
          },
          strengths: ["Mở đầu trực tiếp vào trọng tâm"],
          issues: [
            {
              category: "vocabulary",
              quote: "really enjoy",
              better: "thoroughly relish",
              explanationVi: "Nâng cấp cụm động từ giúp tăng điểm từ vựng học thuật.",
            },
          ],
          improvedAnswer:
            "Absolutely, travelling is one of my favorite ways to unwind and discover new cultures.",
          improvedVocab: "broaden my horizons, recharge my batteries",
          improvedIdea: "Thêm một ví dụ cụ thể về chuyến đi gần đây.",
          upgradedVocabulary: [
            {
              word: vocabWord,
              ipa: "/ˌser.ənˈdɪp.ə.ti/",
              meaningVi: "sự tình cờ may mắn",
            },
          ],
        },
      ],
      runCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    await page.route("**/api/ai-feedback/speaking", async (route) => {
      if (route.request().method() === "POST") {
        aiRequested = true
        await route.fulfill({
          status: 202,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              jobId: "65f000000000000000000202",
              status: "queued",
              quota: {
                tier: "FREE",
                daily: { used: 1, limit: 5 },
                monthly: { used: 1, limit: 20 },
                resetAt: new Date(Date.now() + 86_400_000).toISOString(),
              },
            },
          }),
        })
        return
      }
      await route.continue()
    })

    await page.route(`**/api/ai-feedback/speaking/${attemptId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            feedback: aiRequested ? mockFeedback : null,
          },
        }),
      })
    })

    // 4. Nộp bài & kiểm tra AI Speaking feedback + SaveWordButton
    await submitAttempt(page)

    await page.getByRole("tab", { name: "AI chấm Speaking" }).click()
    await page.getByRole("button", { name: "Chấm bằng AI" }).click()

    await expect(page.getByText("Nhận xét AI Speaking")).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByText("132")).toBeVisible()
    await expect(
      page.getByText("Yes, I really enjoy travelling because it helps me unwind.")
    ).toBeVisible()

    // Kiểm tra 3 tab lọc lỗi trên Transcript Player (Tất cả / Trôi chảy & Phát âm / Từ vựng & Ngữ pháp)
    const transcriptFilter = page.getByRole("tablist", {
      name: "Lọc lỗi trong transcript",
    })
    await expect(page.getByText("Lỗi phát âm & ngữ điệu cần chú ý:")).toBeVisible()
    await expect(page.getByText("Từ vựng & Ngữ pháp cần cải thiện:")).toBeVisible()

    await transcriptFilter
      .getByRole("tab", { name: "Trôi chảy, Ngữ điệu & Phát âm" })
      .click()
    await expect(page.getByText("Lỗi phát âm & ngữ điệu cần chú ý:")).toBeVisible()
    await expect(page.getByText("Từ vựng & Ngữ pháp cần cải thiện:")).toHaveCount(0)

    await transcriptFilter.getByRole("tab", { name: "Từ vựng & Ngữ pháp" }).click()
    await expect(page.getByText("Từ vựng & Ngữ pháp cần cải thiện:")).toBeVisible()
    await expect(page.getByText("Lỗi phát âm & ngữ điệu cần chú ý:")).toHaveCount(0)

    await transcriptFilter.getByRole("tab", { name: /Tất cả/ }).click()
    await expect(page.getByText("Lỗi phát âm & ngữ điệu cần chú ý:")).toBeVisible()
    await expect(page.getByText("Từ vựng & Ngữ pháp cần cải thiện:")).toBeVisible()

    await expect(page.getByText(vocabWord)).toBeVisible()

    // Lưu từ vựng qua SaveWordButton (gọi POST /api/vocabulary thật)
    const saveWordBtn = page.getByRole("button", {
      name: `Lưu từ ${vocabWord}`,
    })
    await saveWordBtn.click()
    await expect(
      page.getByRole("button", { name: `Đã lưu ${vocabWord}` })
    ).toBeVisible({ timeout: 15_000 })

    monitor.assertClean()
  })

  test("Mock Speaking: state machine tuần tự (không quay lại/thu lại), GV chấm trên /teacher/grading/speaking/[attemptId] & showScoreAfterSubmit=false ẩn điểm/AI/ghi âm", async ({
    browser,
    request,
  }) => {
    test.setTimeout(180_000)

    const suffix = uid("spk-mock")
    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )

    const mockExam = await createSpeakingExamViaApi(request, teacher.token, {
      title: `E2E Mock Speaking ${suffix}`,
      kind: "mock",
      parts: [1, 2, 3],
    })

    const klass = await apiPost<{ id: string }>(
      request,
      "/api/classes",
      teacher.token,
      { name: `Speaking Mock Class ${suffix}` }
    )

    const studentVisible = await registerStudentViaApi(
      request,
      `${suffix}-vis@e2e.test`,
      "Student@123",
      `Speaking Visible ${seq}`
    )
    const studentHidden = await registerStudentViaApi(
      request,
      `${suffix}-hid@e2e.test`,
      "Student@123",
      `Speaking Hidden ${seq}`
    )

    await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
      email: studentVisible.user.email,
    })
    await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
      email: studentHidden.user.email,
    })

    const assignmentVisible = await apiPost<{ id: string }>(
      request,
      "/api/assignments",
      teacher.token,
      {
        examId: mockExam.examId,
        classId: klass.id,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxAttempts: 1,
        showScoreAfterSubmit: true,
      }
    )

    const assignmentHidden = await apiPost<{ id: string }>(
      request,
      "/api/assignments",
      teacher.token,
      {
        examId: mockExam.examId,
        classId: klass.id,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxAttempts: 1,
        showScoreAfterSubmit: false,
      }
    )

    // Helper chạy trọn state machine Mock Speaking tuần tự (MicCheck -> Part 1 -> Part 2 -> Submit)
    async function runSequentialMockSpeaking(
      page: Page,
      assignmentId: string
    ): Promise<string> {
      await page.goto(`/exam/start/${assignmentId}`)
      const startButton = page.getByRole("button", { name: "Bắt đầu làm bài thi" })
      await expect(startButton).toBeVisible({ timeout: 30_000 })
      await expect(startButton).toBeDisabled()
      await page.getByRole("checkbox").check()
      await expect(startButton).toBeEnabled()
      await startButton.click()
      await page.waitForURL(/\/exam\/(?!start\/)([^/?#]+)$/, { timeout: 30_000 })
      const attemptId = page.url().match(/\/exam\/([^/?#]+)/)![1]

      // Step 1: Mic Check (modal mở ngay khi vào phòng thi Mock Speaking)
      await passMicCheck(page)

      // Không có bottom palette hay nút thu lại trong phòng thi Mock Speaking
      await expect(page.getByText("Speaking Mock · Thi tuần tự")).toBeVisible({
        timeout: 20_000,
      })
      await expect(page.getByRole("button", { name: "Dùng bản này" })).toHaveCount(0)

      // Step 2: Part 1 Intro -> QuestionShow -> Recording
      await expect(
        page.getByText("Chế độ thi thật: không tạm dừng, không quay lại câu trước hoặc thu lại.")
      ).toBeVisible()
      await page.getByRole("button", { name: "Bắt đầu Part 1" }).click()

      const startP1Answer = page.getByRole("button", {
        name: "Bắt đầu trả lời ngay",
      })
      if (await startP1Answer.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await startP1Answer.click()
      }
      await expect(page.getByText(/Đang thu ·/)).toBeVisible({ timeout: 15_000 })
      await page.waitForTimeout(1_300)
      await page.getByRole("button", { name: "Kết thúc câu trả lời" }).click()

      // Step 3: Part 2 Intro -> Part2Prep -> Part2Speak -> FlushQueue -> Submit
      const startP2Btn = page.getByRole("button", { name: "Bắt đầu Part 2" })
      await expect(startP2Btn).toBeVisible({ timeout: 15_000 })
      // Xác nhận không có nút quay lại Part 1
      await expect(page.getByRole("button", { name: /Quay lại/i })).toHaveCount(0)
      await startP2Btn.click()

      await expect(page.getByText("Cue Card · Part 2")).toBeVisible()
      await expect(page.getByText("where you went")).toBeVisible()
      await page.getByLabel("Ghi chú chuẩn bị Part 2").fill("Da Lat trip notes")
      await page.getByRole("button", { name: "Bắt đầu nói ngay" }).click()

      await expect(page.getByText("Đang ghi âm Part 2")).toBeVisible({
        timeout: 15_000,
      })
      await page.waitForTimeout(1_300)
      await page.getByRole("button", { name: "Kết thúc Part 2" }).click()

      // Step 4: Part 3 Intro -> QuestionShow -> Recording -> FlushQueue -> Submit
      const startP3Btn = page.getByRole("button", { name: "Bắt đầu Part 3" })
      await expect(startP3Btn).toBeVisible({ timeout: 15_000 })
      await expect(page.getByRole("button", { name: /Quay lại/i })).toHaveCount(0)
      await startP3Btn.click()

      const startP3Answer = page.getByRole("button", {
        name: "Bắt đầu trả lời ngay",
      })
      if (await startP3Answer.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await startP3Answer.click()
      }
      await expect(page.getByText(/Đang thu ·/)).toBeVisible({ timeout: 15_000 })
      await page.waitForTimeout(1_300)
      await page.getByRole("button", { name: "Kết thúc câu trả lời" }).click()

      // Tự động FlushQueue -> Submit -> chuyển tới /student/results/[attemptId]?justSubmitted=1
      await page.waitForURL(
        new RegExp(`/student/results/${attemptId}(?:\\?.*justSubmitted=1)?`),
        { timeout: 45_000 }
      )
      await expect(
        page.locator('[data-slot="just-submitted-banner"]')
      ).toBeVisible({ timeout: 20_000 })
      return attemptId
    }

    // === A. Luồng hiển thị điểm + GV chấm trên /teacher/grading/speaking/[attemptId] ===
    const visCtx = await browser.newContext({
      viewport: DESKTOP_VIEWPORT,
      permissions: ["microphone"],
    })
    const visPage = await visCtx.newPage()
    const visMonitor = attachPageMonitors(visPage)
    await disableFullscreenGate(visPage)
    await openAs(visPage, studentVisible, "/student")

    const visibleAttemptId = await runSequentialMockSpeaking(
      visPage,
      assignmentVisible.id
    )
    await expect(visPage.getByText("Chờ chấm Speaking")).toBeVisible({
      timeout: 15_000,
    })

    // GV mở /teacher/grading/speaking/[attemptId] chấm bài
    const teacherCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherCtx.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)
    await openAs(
      teacherPage,
      teacher,
      `/teacher/grading/speaking/${visibleAttemptId}`
    )
    await expect(
      teacherPage.getByText("Bảng điểm Speaking (IELTS)")
    ).toBeVisible({ timeout: 20_000 })

    // Chọn 4 tiêu chí: FC=7.0, LR=7.5, GRA=7.0, P=7.0 -> Overall = 7.0
    const criteriaBands: Array<[string, string]> = [
      ["#speaking-criterion-fc", "Band 7.0"],
      ["#speaking-criterion-lr", "Band 7.5"],
      ["#speaking-criterion-gra", "Band 7.0"],
      ["#speaking-criterion-p", "Band 7.0"],
    ]
    for (const [triggerId, optionName] of criteriaBands) {
      await teacherPage.locator(triggerId).click()
      await teacherPage.getByRole("option", { name: optionName, exact: true }).click()
    }

    const teacherNote = `Nhận xét Speaking E2E ${suffix}`
    await teacherPage.getByLabel("Nhận xét tổng quan").fill(teacherNote)
    await teacherPage
      .getByLabel("Trọng tâm cần cải thiện")
      .fill("Mở rộng ví dụ Part 2 thêm chi tiết.")

    await teacherPage.getByRole("button", { name: "Lưu điểm" }).click()
    await expect(teacherPage.getByText(/Đã chấm \(7\.0\)/)).toBeVisible({
      timeout: 15_000,
    })
    teacherMonitor.assertClean()
    await teacherCtx.close()

    // Học viên F5 kết quả thấy điểm + nhận xét GV
    await visPage.reload()
    await expect(
      visPage.getByText("Đánh giá Speaking từ Giáo viên")
    ).toBeVisible({ timeout: 20_000 })
    await expect(visPage.getByText("Band tổng 7.0").first()).toBeVisible()
    await expect(visPage.getByText(teacherNote).first()).toBeVisible()
    visMonitor.assertClean()
    await visCtx.close()

    // === B. Luồng showScoreAfterSubmit === false ẩn điểm, evaluation, recordings & AI transcript ===
    const hidCtx = await browser.newContext({
      viewport: DESKTOP_VIEWPORT,
      permissions: ["microphone"],
    })
    const hidPage = await hidCtx.newPage()
    const hidMonitor = attachPageMonitors(hidPage)
    await disableFullscreenGate(hidPage)
    await openAs(hidPage, studentHidden, "/student")

    const hiddenAttemptId = await runSequentialMockSpeaking(
      hidPage,
      assignmentHidden.id
    )

    // GV chấm bài qua API
    await apiPost(request, "/api/speaking-evaluations", teacher.token, {
      attemptId: hiddenAttemptId,
      criteria: { fc: 7.5, lr: 7.5, gra: 7.5, p: 7.5 },
      overallBand: 7.5,
      notes: `SECRET_SPEAKING_NOTE_${suffix}`,
      nextFocus: `SECRET_NEXT_FOCUS_${suffix}`,
    })

    // Trên UI /student/results/[attemptId]: ẩn hoàn toàn Speaking score, evaluation, AI tab và recordings
    await hidPage.goto(`/student/results/${hiddenAttemptId}`)
    await expect(
      hidPage.getByText(/Giáo viên chưa công bố điểm cho bài này/).first()
    ).toBeVisible({ timeout: 20_000 })

    const hiddenMainText = await hidPage.locator("main").innerText()
    expect(hiddenMainText).not.toContain(`SECRET_SPEAKING_NOTE_${suffix}`)
    expect(hiddenMainText).not.toContain(`SECRET_NEXT_FOCUS_${suffix}`)
    expect(hiddenMainText).not.toContain("Đánh giá Speaking từ Giáo viên")
    expect(hiddenMainText).not.toContain("AI chấm Speaking")
    expect(hiddenMainText).not.toContain("Bản ghi âm đã nộp")
    expect(hiddenMainText).not.toContain("7.5")

    // Trên API phía studentHidden: result, speaking/me, recordings và ai-feedback/speaking đều bị ẩn/chặn
    const hiddenResult = await apiGet<Record<string, unknown>>(
      request,
      `/api/attempts/${hiddenAttemptId}/result`,
      studentHidden.token
    )
    expect(hiddenResult.showScore).toBe(false)
    expect(hiddenResult.speakingEvaluation ?? null).toBeNull()
    expect(Object.keys((hiddenResult.scores as object | null) ?? {})).toEqual([])

    const hiddenSpeakingList = await apiGet<{ items: unknown[] }>(
      request,
      `/api/speaking-evaluations/me?attemptId=${hiddenAttemptId}`,
      studentHidden.token
    )
    expect(hiddenSpeakingList.items).toEqual([])

    const recRes = await request.get(
      `${API_ORIGIN}/api/attempts/${hiddenAttemptId}/recordings`,
      {
        headers: { Authorization: `Bearer ${studentHidden.token}` },
      }
    )
    expect(recRes.status()).toBe(403)

    const aiRes = await request.get(
      `${API_ORIGIN}/api/ai-feedback/speaking/${hiddenAttemptId}`,
      {
        headers: { Authorization: `Bearer ${studentHidden.token}` },
      }
    )
    expect(aiRes.status()).toBe(403)

    hidMonitor.assertClean()
    await hidCtx.close()
  })
})
