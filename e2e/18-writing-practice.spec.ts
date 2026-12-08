import { test, expect } from "@playwright/test"
import { disableFullscreenGate } from "./helpers"
import { apiGet, apiPatch, apiPost, loginViaApi, registerStudentViaApi } from "./support/api"
import { DESKTOP_VIEWPORT } from "./support/assertions"
import {
  currentAttemptId,
  dispatchPaste,
  openAs,
  submitAttempt,
  waitForExamEngine,
} from "./support/exam"

const TEACHER = { email: "teacher@ielts.com", password: "Teacher@123" } as const

let seq = 0
function uniqueSuffix(): string {
  seq += 1
  return `e2e-w5-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 18 — Writing Practice Studio, Outline Builder, Sample & Curriculum Reorder", () => {
  test("học viên lập dàn ý Counter Argument → viết cấu trúc → chèn collocation → chặn paste → F5 khôi phục → nộp → GV nhận outline & telemetry", async ({
    page,
    request,
  }) => {
    const suffix = uniqueSuffix()
    const teacher = await loginViaApi(request, TEACHER.email, TEACHER.password)

    // 1. Tạo đề Task 2 Practice có Sample during_practice + writingDiscipline + topicTags + collocations
    const exam = await apiPost<{ id: string; title: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Writing Studio ${suffix}`,
      description: "Writing Practice Studio E2E",
      kind: "practice",
      durationMinutes: 40,
      topicTags: ["education"],
      writingDiscipline: {
        blockClipboard: true,
        timeLimitMinutes: 40,
      },
      sections: [
        {
          skill: "writing",
          part: 2,
          title: "Writing Task 2",
          instructions: "Give reasons for your answer.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "writing_task_2",
              instructions: "Give reasons for your answer.",
              config: {
                minWords: 250,
                writingTaskType: "discussion",
                sampleVisibility: "during_practice",
                sampleAnswer: `SAMPLE_FOR_${suffix}: A balanced curriculum is essential.`,
              },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `PROMPT_${suffix}: Some people believe university education should focus on practical skills rather than theory. Discuss both views.`,
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })

    await apiPatch(request, `/api/exams/${exam.id}/lesson`, teacher.token, {
      lessonContent: {
        writingSupport: {
          collocations: [
            {
              phrase: "foster critical thinking",
              meaningVi: "nuôi dưỡng tư duy phản biện",
              topic: "Education",
            },
          ],
          outlineTips: {
            task2: ["Xác định rõ lập trường trước khi viết."],
          },
        },
      },
    })
    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `E2E Student ${suffix}`
    )

    await page.setViewportSize({ width: 1366, height: 860 })
    await openAs(page, student, `/exam/start/practice/${exam.id}`)

    // Bắt đầu từ lobby (ExamLobbyBody variant="page", không dùng Dialog)
    const startBtn = page.getByRole("button", { name: "Bắt đầu luyện tập" })
    await expect(startBtn).toBeVisible({ timeout: 20_000 })
    await startBtn.click()
    await waitForExamEngine(page)
    const attemptId = currentAttemptId(page)

    // Đảm bảo Studio 3 cột hiển thị đầy đủ
    await expect(page.getByText(new RegExp(`PROMPT_${suffix}`))).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole("tab", { name: "Dàn ý" })).toBeVisible()
    await expect(page.getByRole("tab", { name: "Collocations" })).toBeVisible()

    // Bật Xem bài mẫu → thấy cảnh báo nhẹ & sample text
    await page.getByRole("switch", { name: /Xem bài mẫu/i }).click()
    await expect(
      page.getByText(/Đọc bài mẫu trước khi viết sẽ giảm hiệu quả luyện tập/i)
    ).toBeVisible()
    await expect(page.getByText(new RegExp(`SAMPLE_FOR_${suffix}`))).toBeVisible()

    // 2. Chuyển sang tab Dàn ý, chọn Counter Argument & điền PEEL + Body 3
    await page.getByRole("tab", { name: "Dàn ý" }).click()
    await expect(page.getByText("Phân tích đề & Lập dàn ý")).toBeVisible()
    await page.getByLabel(/Position/i).fill(`Position_${suffix}: Both theory and practice matter.`)
    await page.getByRole("radio", { name: /Counter Argument/i }).click()
    await page.getByLabel(/^Point/i).first().fill(`Concession_${suffix}: Theory builds depth.`)
    await page.getByLabel(/^Point/i).nth(1).fill(`Rebuttal_${suffix}: Practice ensures readiness.`)
    await page.getByRole("button", { name: /Thêm đoạn Body 3/i }).click()
    await page.getByLabel(/^Point/i).nth(2).fill(`Synthesis_${suffix}: Integrated degrees work best.`)

    // Chờ Outline autosave "Đã lưu"
    await expect(page.getByText("Đã lưu", { exact: true }).first()).toBeVisible({ timeout: 15_000 })

    // 3. Chuyển sang Bài viết, bật Khung 4 đoạn (Body 3 tự bật) & kiểm tra gợi ý dàn ý
    await page.getByRole("button", { name: /Bắt đầu viết/i }).click()
    const modeGroup = page.getByRole("radiogroup", { name: "Chế độ viết" })
    await modeGroup.getByRole("radio", { name: "Khung 4 đoạn", exact: true }).click()

    await expect(page.getByLabel("4. Body 3")).toBeVisible()
    await page.getByLabel("1. Introduction").fill(`Intro_${suffix}: Universities serve diverse goals.`)
    await page.getByLabel("2. Body 1").fill(`Body1_${suffix}: Theoretical frameworks remain vital.`)
    await page.getByLabel("3. Body 2").fill(`Body2_${suffix}: Practical training boosts employability.`)
    await page.getByLabel("4. Body 3").fill(`Body3_${suffix}: Blended curricula deliver both.`)
    await page.getByLabel("5. Conclusion").fill(`Conclusion_${suffix}: Balance is essential.`)

    // Chèn collocation không qua clipboard vào cuối Introduction
    await page.getByLabel("1. Introduction").focus()
    await page.getByRole("tab", { name: "Collocations" }).click()
    await page.getByRole("button", { name: /Chèn/i }).first().click()
    await expect(page.getByLabel("1. Introduction")).toHaveValue(/foster critical thinking/)

    // Chặn paste trong editor
    const beforePaste = await page.getByLabel("2. Body 1").inputValue()
    await dispatchPaste(page, 'textarea[id^="writing-slot-"][id$="-1"]', "BLOCKED_PASTE")
    await expect(page.getByLabel("2. Body 1")).toHaveValue(beforePaste)

    // Chờ autosave hoàn tất
    await expect(page.getByText("Đã lưu", { exact: true }).first()).toBeVisible({ timeout: 20_000 })

    // 4. F5 khôi phục: dàn ý & bài viết vẫn còn nguyên
    await page.reload()
    await expect(page.getByText(new RegExp(`PROMPT_${suffix}`))).toBeVisible({ timeout: 30_000 })
    await page.getByRole("tab", { name: "Dàn ý" }).click()
    await expect(page.getByLabel(/Position/i)).toHaveValue(
      `Position_${suffix}: Both theory and practice matter.`
    )
    await page.getByRole("button", { name: /Bắt đầu viết/i }).click()
    const freeArea = page.getByPlaceholder(/Bắt đầu gõ bài viết Task 2/)
    await expect(freeArea).toHaveValue(new RegExp(`Intro_${suffix}`))
    await expect(freeArea).toHaveValue(/foster critical thinking/)

    // 5. Nộp bài & kiểm tra GV nhận writingOutlines + writingTelemetry qua API
    await submitAttempt(page)

    const gradingView = await apiGet<{
      writingOutlines?: Array<{
        task: number
        task2?: { organisation?: string; paragraphs?: Array<{ point?: string }> }
      }>
      writingTelemetry?: Array<{
        activeWritingMs: number
        blockedPasteCount?: number
      }>
    }>(request, `/api/attempts/${attemptId}/grading`, teacher.token)

    expect(gradingView.writingOutlines?.length).toBe(1)
    expect(gradingView.writingOutlines?.[0].task2?.organisation).toBe("counter_argument")
    expect(gradingView.writingOutlines?.[0].task2?.paragraphs?.length).toBe(3)
    expect(gradingView.writingTelemetry?.length).toBe(1)
    expect(gradingView.writingTelemetry?.[0].blockedPasteCount ?? 0).toBeGreaterThanOrEqual(1)

    // 6. Mở UI Studio giáo viên (/teacher/grading/[attemptId]) xác nhận hiển thị dàn ý & telemetry
    const teacherCtx = await page.context().browser()!.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherCtx.newPage()
    try {
      await openAs(teacherPage, teacher, `/teacher/grading/${attemptId}`)
      await expect(
        teacherPage.getByText(`Position_${suffix}: Both theory and practice matter.`)
      ).toBeVisible({ timeout: 25_000 })
      await expect(teacherPage.getByText(/dán|paste/i).first()).toBeVisible({
        timeout: 10_000,
      })
    } finally {
      await teacherCtx.close()
    }
  })

  test("Mock Writing ẩn hoàn toàn tab Dàn ý, Collocations, Tra từ và công tắc Xem bài mẫu", async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000)
    const suffix = uniqueSuffix()
    const teacher = await loginViaApi(request, TEACHER.email, TEACHER.password)

    const mockExam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Mock Writing Strict ${suffix}`,
      kind: "mock",
      durationMinutes: 40,
      sections: [
        {
          skill: "writing",
          part: 2,
          title: "Writing Task 2",
          questionGroups: [
            {
              groupType: "writing_task_2",
              instructions: "Write at least 250 words.",
              config: {
                minWords: 250,
                writingTaskType: "opinion",
                sampleVisibility: "during_practice",
                sampleAnswer: "SECRET_MOCK_SAMPLE_SHOULD_STAY_HIDDEN",
              },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `MOCK_PROMPT_${suffix}: Strict mock writing prompt.`,
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${mockExam.id}/publish`, teacher.token)

    const klass = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
      name: `Mock Writing Class ${suffix}`,
    })
    const student = await registerStudentViaApi(
      request,
      `mock-writing-${suffix}@e2e.test`,
      "Student@123",
      `Mock Writing Student ${suffix}`
    )
    await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
      email: student.user.email,
    })
    const assignment = await apiPost<{ id: string }>(request, "/api/assignments", teacher.token, {
      examId: mockExam.id,
      classId: klass.id,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      maxAttempts: 1,
      showScoreAfterSubmit: true,
    })

    await disableFullscreenGate(page)
    await openAs(page, student, `/exam/start/${assignment.id}`)
    await page.getByRole("checkbox").check()
    await page.getByRole("button", { name: "Bắt đầu làm bài thi" }).click()
    await page.waitForURL(/\/exam\/(?!start\/)([^/?#]+)$/, { timeout: 30_000 })

    await expect(page.getByText(new RegExp(`MOCK_PROMPT_${suffix}`))).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByRole("tab", { name: "Dàn ý" })).toHaveCount(0)
    await expect(page.getByRole("tab", { name: "Collocations" })).toHaveCount(0)
    await expect(page.getByRole("tab", { name: "Tra từ" })).toHaveCount(0)
    await expect(page.getByText("Xem bài mẫu")).toHaveCount(0)
    await expect(page.getByText("SECRET_MOCK_SAMPLE_SHOULD_STAY_HIDDEN")).toHaveCount(0)
  })

  test("API hỗ trợ dạng Rare questions cho Task 1 và PATCH /api/exams/curriculum/reorder", async ({
    request,
  }) => {
    const suffix = uniqueSuffix()
    const teacher = await loginViaApi(request, TEACHER.email, TEACHER.password)

    const examA = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `Rare Task1 A ${suffix}`,
      kind: "practice",
      durationMinutes: 20,
      curriculum: { collectionName: `Col ${suffix}`, orderIndex: 0 },
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          questionGroups: [
            {
              groupType: "writing_task_1",
              instructions: "Summarise.",
              config: { minWords: 150, writingTaskType: "rare" },
              questions: [{ questionNumber: 1, prompt: "Rare chart prompt", acceptedAnswers: [], points: 1 }],
            },
          ],
        },
      ],
    })
    const examB = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `Rare Task1 B ${suffix}`,
      kind: "practice",
      durationMinutes: 20,
      curriculum: { collectionName: `Col ${suffix}`, orderIndex: 1 },
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          questionGroups: [
            {
              groupType: "writing_task_1",
              instructions: "Summarise.",
              config: { minWords: 150, writingTaskType: "dynamic" },
              questions: [{ questionNumber: 1, prompt: "Dynamic chart prompt", acceptedAnswers: [], points: 1 }],
            },
          ],
        },
      ],
    })

    const reorderRes = await apiPatch<{ updated: number }>(
      request,
      "/api/exams/curriculum/reorder",
      teacher.token,
      {
        items: [
          { examId: examB.id, orderIndex: 0 },
          { examId: examA.id, orderIndex: 1 },
        ],
      }
    )
    expect(reorderRes.updated).toBe(2)

    const detailA = await apiGet<{ curriculum?: { orderIndex?: number } }>(
      request,
      `/api/exams/${examA.id}`,
      teacher.token
    )
    expect(detailA.curriculum?.orderIndex).toBe(1)
  })
})
