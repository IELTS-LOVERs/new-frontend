import { test, expect } from "@playwright/test"
import { API_ORIGIN, apiFetch, disableFullscreenGate } from "./helpers"
import { apiGet, apiPatch, apiPost, apiPut, type ApiSession } from "./support/api"
import { createScenario, type Scenario } from "./support/scenario"
import { fillTextAnswer, openAs, startAttemptFromLobby, submitAttempt } from "./support/exam"

/**
 * Flow 9 — Chính sách sửa đề đã xuất bản & bảo toàn snapshot (BE-HIGH-04).
 *
 * Kỳ vọng:
 *  - Đề `published` CHƯA có bài làm cho phép sửa nội dung (tăng `contentRevision`).
 *  - Đề `published` hoặc `closed` ĐÃ có bài làm chặn sửa sections/nội dung (`400 EXAM_CANNOT_EDIT_PUBLISHED`),
 *    nhưng cho phép nhân bản (`POST /api/exams/:id/clone`) thành bản nháp mới, và cho phép sửa metadata (`title`).
 *  - Kết quả đã chấm/đã nộp của học sinh luôn đọc từ snapshot bất biến dù đề gốc đổi metadata hay nhân bản.
 */

interface ExamSections {
  sections: Array<{
    id: string
    skill: string
    part: number
    title: string
    instructions?: string
    passageText?: string
    mediaIds?: string[]
    questionGroups: Array<{
      id: string
      groupType: string
      instructions?: string
      config?: Record<string, unknown>
      questions: Array<{
        id: string
        questionNumber: number
        prompt: string
        acceptedAnswers: string[]
        points: number
      }>
    }>
  }>
}

export type { ExamSections }

/** Marker of a question created by `readingScenario` (the first one). */
const FIRST_QUESTION_MARKERS = ["LIVE_EDIT_QUESTION_OLD", "LIVE_EDIT_QUESTION_FRESH"]

/**
 * Đọc đề hiện tại rồi thay nội dung câu hỏi đầu tiên (giữ nguyên cấu trúc).
 *
 * QUAN TRỌNG: phải gửi lại `_id` của section/group/question (API trả về ở
 * trường `id`, còn payload dùng `_id` — đúng như editor map ở
 * `toUpdatePayload`). Nếu bỏ `_id`, BE sinh id mới cho câu hỏi và hệ thống sẽ
 * coi đó là "xoá câu cũ + thêm câu mới" (đáp án của HS bị bỏ, đúng thiết kế).
 */
async function buildEditedSectionsPayload(
  request: Parameters<typeof apiGet>[0],
  teacher: ApiSession,
  examId: string,
  newPrompt: string
) {
  const detail = await apiGet<ExamSections>(request, `/api/exams/${examId}`, teacher.token)
  return detail.sections.map((section) => ({
    _id: section.id,
    skill: section.skill,
    part: section.part,
    title: section.title,
    instructions: section.instructions ?? "",
    passageText: section.passageText ?? "",
    mediaIds: section.mediaIds ?? [],
    questionGroups: section.questionGroups.map((group) => ({
      _id: group.id,
      groupType: group.groupType,
      instructions: group.instructions ?? "",
      config: group.config ?? {},
      questions: group.questions.map((q) => ({
        _id: q.id,
        questionNumber: q.questionNumber,
        prompt: FIRST_QUESTION_MARKERS.some((m) => q.prompt.startsWith(m))
          ? newPrompt
          : q.prompt,
        acceptedAnswers: q.acceptedAnswers ?? [],
        points: q.points ?? 1,
      })),
    })),
  }))
}

async function editFirstQuestionPrompt(
  request: Parameters<typeof apiGet>[0],
  teacher: ApiSession,
  examId: string,
  newPrompt: string
): Promise<void> {
  const sections = await buildEditedSectionsPayload(request, teacher, examId, newPrompt)
  await apiPut(request, `/api/exams/${examId}`, teacher.token, { sections })
}

async function rawPutExamSections(
  request: Parameters<typeof apiGet>[0],
  teacher: ApiSession,
  examId: string,
  newPrompt: string
): Promise<{ status: number; code?: string }> {
  const sections = await buildEditedSectionsPayload(request, teacher, examId, newPrompt)
  const res = await request.put(`${API_ORIGIN}/api/exams/${examId}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${teacher.token}`,
    },
    data: { sections },
  })
  const body = (await res.json()) as { error?: { code?: string } }
  return { status: res.status(), code: body?.error?.code }
}

async function getExamStatus(
  request: Parameters<typeof apiGet>[0],
  teacher: ApiSession,
  examId: string
): Promise<{ status: string; contentRevision: number }> {
  const detail = await apiGet<{ status: string; contentRevision: number }>(
    request,
    `/api/exams/${examId}`,
    teacher.token
  )
  return { status: detail.status, contentRevision: detail.contentRevision }
}

function readingScenario(
  request: Parameters<typeof createScenario>[0],
  titlePrefix: string,
  firstPrompt = "LIVE_EDIT_QUESTION_OLD"
): Promise<Scenario> {
  return createScenario(request, {
    titlePrefix,
    sections: [
      {
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "LIVE_EDIT_PASSAGE gốc do giáo viên soạn.",
        questions: [
          {
            skill: "reading",
            type: "form_completion",
            part: 1,
            prompt: firstPrompt,
            acceptedAnswers: ["old"],
          },
        ],
      },
      {
        skill: "reading",
        part: 2,
        title: "Reading Passage 2",
        passageText: "LIVE_EDIT_PASSAGE_2.",
        questions: [
          {
            skill: "reading",
            type: "form_completion",
            part: 1,
            prompt: "LIVE_EDIT_QUESTION_2",
            acceptedAnswers: ["two"],
          },
        ],
      },
    ],
  })
}

test.describe("Flow 9 — Chính sách chỉnh sửa đề đã xuất bản (BE-HIGH-04)", () => {
  test("sửa đề published khi chưa có lượt làm bài → giữ published, tăng revision, HS thấy nội dung mới", async ({
    page,
    request,
  }) => {
    const scenario = await readingScenario(request, "E2E Live Edit Pre-Attempt")
    expect(scenario.questionIds).toHaveLength(2)

    // Chưa có lượt làm bài → sửa nội dung đề published thành công và tăng contentRevision.
    await editFirstQuestionPrompt(
      request,
      scenario.teacher,
      scenario.examId,
      "LIVE_EDIT_QUESTION_NEW"
    )
    const after = await getExamStatus(request, scenario.teacher, scenario.examId)
    expect(after.status).toBe("published")
    expect(after.contentRevision).toBeGreaterThanOrEqual(1)

    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)

    await expect(page.getByText("LIVE_EDIT_QUESTION_NEW")).toBeVisible()
    await expect(page.getByText("LIVE_EDIT_QUESTION_OLD")).toHaveCount(0)
    await fillTextAnswer(page, 0, "câu trả lời mới")
    await submitAttempt(page)

    await page.goto(`/student/results/${attemptId}`)
    await expect(page.getByText("LIVE_EDIT_QUESTION_NEW")).toHaveCount(1, { timeout: 20_000 })
    await expect(page.getByText("câu trả lời mới")).toBeVisible()
  })

  test("đề đã có lượt làm bài (published/closed) chặn sửa nội dung, giữ snapshot & cho phép nhân bản", async ({
    page,
    request,
  }) => {
    const scenario = await readingScenario(request, "E2E Live Edit Locked")

    // HS làm bài và nộp.
    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)
    await expect(page.getByText("LIVE_EDIT_QUESTION_OLD")).toBeVisible()
    await fillTextAnswer(page, 0, "old")
    await submitAttempt(page)

    // Đề published đã có lượt làm bài → chặn sửa nội dung với EXAM_CANNOT_EDIT_PUBLISHED.
    const blockedPublished = await rawPutExamSections(
      request,
      scenario.teacher,
      scenario.examId,
      "LIVE_EDIT_QUESTION_BLOCKED"
    )
    expect(blockedPublished.status).toBe(400)
    expect(blockedPublished.code).toBe("EXAM_CANNOT_EDIT_PUBLISHED")

    // Đóng đề → vẫn giữ nguyên trạng thái closed và tiếp tục chặn sửa nội dung.
    await apiPatch(request, `/api/exams/${scenario.examId}/close`, scenario.teacher.token)
    expect((await getExamStatus(request, scenario.teacher, scenario.examId)).status).toBe("closed")

    const blockedClosed = await rawPutExamSections(
      request,
      scenario.teacher,
      scenario.examId,
      "LIVE_EDIT_QUESTION_CLOSED"
    )
    expect(blockedClosed.status).toBe(400)
    expect(blockedClosed.code).toBe("EXAM_CANNOT_EDIT_PUBLISHED")

    // Nhân bản đề → tạo bản nháp mới có thể sửa bình thường.
    const cloned = await apiPost<{ id: string; status: string }>(
      request,
      `/api/exams/${scenario.examId}/clone`,
      scenario.teacher.token
    )
    expect(cloned.status).toBe("draft")
    await editFirstQuestionPrompt(
      request,
      scenario.teacher,
      cloned.id,
      "LIVE_EDIT_QUESTION_CLONED"
    )

    // Kết quả đã nộp dùng snapshot → vẫn là nội dung cũ, không bị viết lại.
    const result = await apiFetch(page, "GET", `/api/attempts/${attemptId}/result`)
    const json = await result.json()
    const prompts = (json?.data?.details ?? []).map((d: { prompt?: string }) => d.prompt ?? "")
    expect(prompts.join(" ")).toContain("LIVE_EDIT_QUESTION_OLD")
    expect(prompts.join(" ")).not.toContain("LIVE_EDIT_QUESTION_CLOSED")

    await page.goto(`/student/results/${attemptId}`)
    await expect(page.getByText("LIVE_EDIT_QUESTION_OLD")).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText("LIVE_EDIT_QUESTION_CLOSED")).toHaveCount(0)
  })

  test("chỉ đổi metadata (tiêu đề) không làm HS bị thông báo cập nhật", async ({
    page,
    request,
  }) => {
    const scenario = await readingScenario(request, "E2E Live Edit Meta")

    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    await startAttemptFromLobby(page, scenario.assignmentId)
    await expect(page.getByText("LIVE_EDIT_QUESTION_OLD")).toBeVisible()

    const before = await getExamStatus(request, scenario.teacher, scenario.examId)
    await apiPut(request, `/api/exams/${scenario.examId}`, scenario.teacher.token, {
      title: `${scenario.examTitle} (đổi tên)`,
    })
    const after = await getExamStatus(request, scenario.teacher, scenario.examId)

    expect(after.contentRevision).toBe(before.contentRevision)
    expect(after.status).toBe("published")
    // Chờ quá 1 chu kỳ poll: nội dung không đổi nên không có banner.
    await page.waitForTimeout(15_000)
    await expect(
      page.locator("p", { hasText: "Giáo viên vừa cập nhật đề lúc" })
    ).toHaveCount(0)
    await expect(page.getByText("LIVE_EDIT_QUESTION_OLD")).toBeVisible()
  })
})
