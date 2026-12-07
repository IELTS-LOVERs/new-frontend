import { test, expect } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN, disableFullscreenGate } from "./helpers"
import {
  apiPatch,
  apiPost,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import {
  openAs,
  startAttemptFromLobby,
  submitAttempt,
  waitForExamEngine,
} from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

async function createAndPublishExam(
  request: Parameters<typeof apiPost>[0],
  token: string,
  opts: {
    title: string
    kind: "practice" | "mock"
    purpose?: "standard" | "placement"
  }
) {
  const created = await apiPost<{ id: string }>(request, "/api/exams", token, {
    title: opts.title,
    description: `E2E Discussions (${opts.kind}/${opts.purpose ?? "standard"})`,
    kind: opts.kind,
    ...(opts.purpose ? { purpose: opts.purpose } : {}),
    scoringMode: opts.kind === "practice" ? "raw" : "band",
    durationMinutes: 30,
    sections: [
      {
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        instructions: "Read the text and answer the question.",
        passage: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Urban forests reduce summer heat islands and filter airborne particulates across dense districts.",
                },
              ],
            },
          ],
        },
        mediaIds: [],
        questionGroups: [
          {
            groupType: "short_answer",
            instructions: "Write ONE WORD.",
            config: { maxWords: 2 },
            questions: [
              {
                questionNumber: 1,
                prompt: "What urban feature reduces summer heat islands?",
                acceptedAnswers: ["forests"],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
  })
  await apiPatch(request, `/api/exams/${created.id}/publish`, token)
  return created.id
}

test.describe("Flow 25 — Practice Exam Discussions & Privacy Guards", () => {
  test("Practice lobby khóa thảo luận trước khi nộp → mở khóa sau khi nộp → spoiler/upvote/reply/pin lời giải", async ({
    browser,
    request,
  }) => {
    test.setTimeout(180_000)
    const suffix = uid("disc-main")

    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)
    await apiPatch(request, `/api/users/${teacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const practiceTitle = `E2E Practice Discussion ${suffix}`
    const practiceExamId = await createAndPublishExam(request, teacher.token, {
      title: practiceTitle,
      kind: "practice",
    })

    const studentAName = `Discussion Student A ${suffix}`
    const studentA = await registerStudentViaApi(
      request,
      `${suffix}-a@e2e.test`,
      "Student@123",
      studentAName
    )
    const studentBName = `Discussion Student B ${suffix}`
    const studentB = await registerStudentViaApi(
      request,
      `${suffix}-b@e2e.test`,
      "Student@123",
      studentBName
    )

    // 1. Trước khi nộp bài: lobby /exam/start/practice/[examId] hiển thị Thảo luận đang khóa
    const ctxA = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const pageA = await ctxA.newPage()
    const monitorA = attachPageMonitors(pageA)
    await disableFullscreenGate(pageA)

    await openAs(pageA, studentA, `/exam/start/practice/${practiceExamId}`)
    const lobbyPanel = pageA.locator('[data-slot="discussion-panel"]')
    await expect(lobbyPanel).toBeVisible({ timeout: 20_000 })
    await expect(lobbyPanel.getByText("Thảo luận đang được khóa")).toBeVisible({
      timeout: 15_000,
    })
    await expect(
      lobbyPanel.getByText(/Nộp bài \(và được công bố kết quả\) để xem 0 thảo luận/)
    ).toBeVisible()

    // Kiểm tra API trả 403 DISCUSSION_LOCKED trước khi nộp
    const lockedRes = await request.get(
      `${API_ORIGIN}/api/discussions/exam/${practiceExamId}`,
      { headers: { Authorization: `Bearer ${studentA.token}` } }
    )
    expect(lockedRes.status()).toBe(403)
    const lockedJson = (await lockedRes.json()) as { error?: { code?: string } }
    expect(lockedJson.error?.code).toBe("DISCUSSION_LOCKED")

    // Bắt đầu làm & nộp bài Practice
    await pageA.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await waitForExamEngine(pageA)
    await pageA.getByPlaceholder("Tối đa 2 từ").first().fill("forests")
    await submitAttempt(pageA)
    const attemptAUrl = pageA.url()

    // 2. Sau khi nộp bài: /student/results/[attemptId] mở khóa Discussions
    const resultPanelA = pageA.locator('[data-slot="discussion-panel"]')
    await expect(resultPanelA).toBeVisible({ timeout: 20_000 })
    await expect(resultPanelA.getByText("Thảo luận đang được khóa")).toHaveCount(0)

    const commentText = `Đáp án câu 1 là forests theo đoạn đầu tiên (${suffix}).`
    await resultPanelA
      .getByPlaceholder("Đặt câu hỏi hoặc chia sẻ cách làm bài của bạn...")
      .fill(commentText)
    await resultPanelA.getByLabel("Gắn câu:").click()
    await pageA.getByRole("option", { name: "Câu 1" }).click()
    await resultPanelA.getByLabel("Chứa đáp án (Spoiler)").check()
    await resultPanelA.getByRole("button", { name: "Gửi thảo luận" }).click()

    // Kiểm tra item hiển thị badge Câu 1, che Spoiler, tự upvote bị disabled
    const itemA = resultPanelA.locator('[data-slot="discussion-item"]').first()
    await expect(itemA).toBeVisible({ timeout: 15_000 })
    await expect(itemA.getByText("Câu 1", { exact: true })).toBeVisible()
    await expect(itemA.getByText("Nội dung có thể chứa đáp án (Spoiler).")).toBeVisible()
    await expect(itemA.getByText(commentText)).toHaveCount(0)
    await itemA.getByRole("button", { name: "Hiện nội dung" }).click()
    await expect(itemA.getByText(commentText)).toBeVisible()

    const selfUpvoteBtn = itemA.getByRole("button", { name: /Hữu ích/ })
    await expect(selfUpvoteBtn).toBeDisabled()

    expect(monitorA.pageErrors).toEqual([])
    expect(monitorA.serverErrors).toEqual([])
    expect(monitorA.consoleErrors.filter((msg) => !msg.includes("403"))).toEqual([])

    // 3. Học viên B nộp bài cùng đề → xem thảo luận, upvote & trả lời
    const ctxB = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const pageB = await ctxB.newPage()
    const monitorB = attachPageMonitors(pageB)
    await disableFullscreenGate(pageB)

    await openAs(pageB, studentB, `/exam/start/practice/${practiceExamId}`)
    await pageB.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await waitForExamEngine(pageB)
    await pageB.getByPlaceholder("Tối đa 2 từ").first().fill("forests")
    await submitAttempt(pageB)

    const resultPanelB = pageB.locator('[data-slot="discussion-panel"]')
    const itemB = resultPanelB
      .locator('[data-slot="discussion-item"]')
      .filter({ hasText: studentAName })
      .first()
    await expect(itemB).toBeVisible({ timeout: 15_000 })

    // Upvote của Student B tăng thành (1)
    const upvoteBtnB = itemB.getByRole("button", { name: /Hữu ích/ })
    await expect(upvoteBtnB).toBeEnabled()
    await upvoteBtnB.click()
    await expect(upvoteBtnB).toContainText("(1)", { timeout: 10_000 })

    // Trả lời bình luận của Student A
    const replyText = `Cảm ơn bạn đã giải thích câu 1 (${suffix})!`
    await itemB.getByRole("button", { name: "Trả lời" }).click()
    await itemB.getByPlaceholder(new RegExp(`Phản hồi @`)).fill(replyText)
    await itemB.getByRole("button", { name: "Gửi phản hồi" }).click()
    await expect(
      itemB.locator('[data-slot="discussion-reply-item"]').getByText(replyText)
    ).toBeVisible({ timeout: 15_000 })

    expect(monitorB.pageErrors).toEqual([])
    expect(monitorB.serverErrors).toEqual([])
    expect(monitorB.consoleErrors.filter((msg) => !msg.includes("403"))).toEqual([])
    await ctxB.close()

    // 4. Giáo viên (full) vào /teacher/exams/[examId] tab "Thảo luận" và ghim lời giải
    const teacherCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherCtx.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)
    await openAs(teacherPage, teacher, `/teacher/exams/${practiceExamId}`)

    const discussionTab = teacherPage.getByRole("tab", { name: "Thảo luận" })
    await expect(discussionTab).toBeVisible({ timeout: 20_000 })
    await discussionTab.click()

    const teacherPanel = teacherPage.locator('[data-slot="discussion-panel"]')
    const teacherItem = teacherPanel
      .locator('[data-slot="discussion-item"]')
      .filter({ hasText: studentAName })
      .first()
    await expect(teacherItem).toBeVisible({ timeout: 15_000 })

    await teacherItem.getByRole("button", { name: "Thao tác bình luận" }).first().click()
    await teacherPage.getByRole("menuitem", { name: "Ghim lời giải" }).click()

    const teacherPinned = teacherPanel.locator('[data-testid="pinned-explanations"]')
    await expect(teacherPinned).toBeVisible({ timeout: 15_000 })
    await expect(teacherPinned).toContainText("Lời giải được ghim")
    await expect(teacherPinned).toContainText(studentAName)

    teacherMonitor.assertClean()
    await teacherCtx.close()

    // Quay lại Student A kiểm tra "Lời giải được ghim" hiển thị sau khi reload
    await pageA.goto(attemptAUrl)
    const studentPinned = pageA
      .locator('[data-slot="discussion-panel"]')
      .locator('[data-testid="pinned-explanations"]')
    await expect(studentPinned).toBeVisible({ timeout: 20_000 })
    await expect(studentPinned).toContainText("Lời giải được ghim")
    await expect(studentPinned).toContainText(studentAName)
    await ctxA.close()
  })

  test("showScoreAfterSubmit=false chặn Discussions (403 DISCUSSION_LOCKED) & Mock/Placement không có Thảo luận", async ({
    browser,
    request,
  }) => {
    test.setTimeout(150_000)
    const suffix = uid("disc-guard")

    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)
    await apiPatch(request, `/api/users/${teacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const practiceExamId = await createAndPublishExam(request, teacher.token, {
      title: `E2E Hidden Practice ${suffix}`,
      kind: "practice",
    })
    const mockExamId = await createAndPublishExam(request, teacher.token, {
      title: `E2E Mock No Discussion ${suffix}`,
      kind: "mock",
      purpose: "standard",
    })
    const placementExamId = await createAndPublishExam(request, teacher.token, {
      title: `E2E Placement No Discussion ${suffix}`,
      kind: "mock",
      purpose: "placement",
    })

    // Tạo lớp & học viên C
    const cls = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
      name: `E2E Hidden Discussion Class ${suffix}`,
    })
    const studentCEmail = `${suffix}-c@e2e.test`
    const studentC = await registerStudentViaApi(
      request,
      studentCEmail,
      "Student@123",
      `Hidden Discussion Student ${suffix}`
    )
    await apiPost(request, `/api/classes/${cls.id}/students`, teacher.token, {
      email: studentCEmail,
    })

    // Giao bài Practice với showScoreAfterSubmit = false
    const hiddenPracticeAssign = await apiPost<{
      assignments: Array<{ id: string }>
    }>(request, "/api/assignments/bulk", teacher.token, {
      examId: practiceExamId,
      allowPractice: true,
      classIds: [cls.id],
      showScoreAfterSubmit: false,
      maxAttempts: 1,
    })
    const hiddenPracticeAssignmentId = hiddenPracticeAssign.assignments[0].id

    // Giao bài Mock với showScoreAfterSubmit = true để kiểm tra Mock cũng KHÔNG có Thảo luận
    const mockAssign = await apiPost<{ id: string }>(
      request,
      "/api/assignments",
      teacher.token,
      {
        examId: mockExamId,
        classId: cls.id,
        showScoreAfterSubmit: true,
        maxAttempts: 1,
      }
    )

    // 1. Học viên C làm & nộp bài assignment Practice có showScoreAfterSubmit = false
    const studentCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const studentPage = await studentCtx.newPage()
    const studentMonitor = attachPageMonitors(studentPage)
    await disableFullscreenGate(studentPage)

    await openAs(studentPage, studentC, "/student")
    await startAttemptFromLobby(studentPage, hiddenPracticeAssignmentId)
    await studentPage.getByPlaceholder("Tối đa 2 từ").first().fill("forests")
    await submitAttempt(studentPage)

    // Trang kết quả ẩn điểm & KHÔNG hiển thị DiscussionPanel
    await expect(
      studentPage.getByText("Giáo viên chưa công bố điểm cho bài này")
    ).toBeVisible({ timeout: 15_000 })
    await expect(studentPage.locator('[data-slot="discussion-panel"]')).toHaveCount(0)

    // API GET /api/discussions/exam/:examId phải trả 403 DISCUSSION_LOCKED
    const hiddenDiscRes = await request.get(
      `${API_ORIGIN}/api/discussions/exam/${practiceExamId}`,
      { headers: { Authorization: `Bearer ${studentC.token}` } }
    )
    expect(hiddenDiscRes.status()).toBe(403)
    const hiddenDiscJson = (await hiddenDiscRes.json()) as { error?: { code?: string } }
    expect(hiddenDiscJson.error?.code).toBe("DISCUSSION_LOCKED")

    // 2. Học viên C làm & nộp bài Mock → KHÔNG có Discussions trên /student/results/[attemptId]
    await startAttemptFromLobby(studentPage, mockAssign.id)
    await studentPage.getByPlaceholder("Tối đa 2 từ").first().fill("forests")
    await submitAttempt(studentPage)
    await expect(studentPage.locator('[data-slot="discussion-panel"]')).toHaveCount(0)

    studentMonitor.assertClean()
    await studentCtx.close()

    // 3. API & Teacher UI: mock & placement exams không hỗ trợ thảo luận (404 & không có tab Thảo luận)
    for (const nonPracticeExamId of [mockExamId, placementExamId]) {
      const res = await request.get(
        `${API_ORIGIN}/api/discussions/exam/${nonPracticeExamId}`,
        { headers: { Authorization: `Bearer ${teacher.token}` } }
      )
      expect(res.status()).toBe(404)
    }

    const teacherCtx = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherCtx.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)
    await openAs(teacherPage, teacher, `/teacher/exams/${mockExamId}`)
    await expect(teacherPage.getByRole("tab", { name: "Tổng quan" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(teacherPage.getByRole("tab", { name: "Thảo luận" })).toHaveCount(0)

    await teacherPage.goto(`/teacher/exams/${placementExamId}`)
    await expect(teacherPage.getByRole("tab", { name: "Tổng quan" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(teacherPage.getByRole("tab", { name: "Thảo luận" })).toHaveCount(0)

    teacherMonitor.assertClean()
    await teacherCtx.close()
  })
})
