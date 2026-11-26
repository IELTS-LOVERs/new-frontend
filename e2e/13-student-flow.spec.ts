import { test, expect } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import { apiPatch, apiPost, loginViaApi, registerStudentViaApi } from "./support/api"
import {
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { createScenario } from "./support/scenario"
import { openAs, startAttemptFromLobby, submitAttempt } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 13 — Student Session, Portal & Privacy Invariants", () => {
  test("single-device session (SESSION_REPLACED) và refresh token rotation", async ({
    browser,
    request,
  }) => {
    const email = `${uid("stu-session")}@e2e.test`
    await registerStudentViaApi(request, email, "Student@123", `Session Student ${seq}`)

    // Context A đăng nhập qua UI
    const contextA = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const pageA = await contextA.newPage()
    const monitorA = attachPageMonitors(pageA)
    await pageA.goto("/login")
    await pageA.getByLabel("Email").fill(email)
    await pageA.getByLabel("Mật khẩu").fill("Student@123")
    await pageA.getByRole("button", { name: "Đăng nhập" }).click()
    await pageA.waitForURL(/\/student$/, { timeout: 20_000 })

    // Context B đăng nhập cùng tài khoản → đá Context A
    const contextB = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const pageB = await contextB.newPage()
    const monitorB = attachPageMonitors(pageB)
    await pageB.goto("/login")
    await pageB.getByLabel("Email").fill(email)
    await pageB.getByLabel("Mật khẩu").fill("Student@123")
    await pageB.getByRole("button", { name: "Đăng nhập" }).click()
    await pageB.waitForURL(/\/student$/, { timeout: 20_000 })

    // Context A thực hiện thao tác xác thực → bị đẩy về /login?reason=session_replaced
    await pageA.goto("/student/profile")
    await pageA.waitForURL(/\/login\?reason=session_replaced/, { timeout: 20_000 })
    await expect(
      pageA.getByText(
        "Phiên đăng nhập trước đã kết thúc vì tài khoản được đăng nhập trên thiết bị khác."
      )
    ).toBeVisible()
    expect(monitorA.serverErrors).toEqual([])
    expect(monitorA.pageErrors).toEqual([])
    await contextA.close()

    // Context B kiểm tra refresh token rotation 2 lần liên tiếp hoạt động bình thường
    const refresh1 = await pageB.evaluate(async () => {
      const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      return res.status
    })
    expect(refresh1).toBe(200)

    const refresh2 = await pageB.evaluate(async () => {
      const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      return res.status
    })
    expect(refresh2).toBe(200)

    await pageB.reload()
    await expect(pageB).toHaveURL(/\/student$/)
    monitorB.assertClean()
    await contextB.close()
  })

  test("ResumeBanner, cảnh cáo giáo viên, highlight + ghi chú, nộp bài & privacy thành viên lớp", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    // Tạo scenario với Reading RichDoc + plain-text fallback
    const scenario = await createScenario(request, {
      titlePrefix: "E2E Student Portal",
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText:
            "Renewable energy adoption expanded rapidly across coastal municipalities during the last decade.",
          questions: [
            {
              skill: "reading",
              type: "short_answer",
              part: 1,
              prompt: "Where did renewable energy expand rapidly?",
              acceptedAnswers: ["coastal municipalities"],
            },
          ],
        },
      ],
    })

    // Thêm học sinh thứ 2 vào cùng lớp để kiểm tra ẩn email bạn cùng lớp
    const classmateEmail = `${uid("classmate")}@e2e.test`
    const classmateName = `Bạn Cùng Lớp ${seq}`
    await registerStudentViaApi(request, classmateEmail, "Student@123", classmateName)
    await apiPost(request, `/api/classes/${scenario.classId}/students`, scenario.teacher.token, {
      email: classmateEmail,
    })

    // Giáo viên gửi cảnh cáo cho học sinh
    const warningReason = `Nhắc nhở E2E ${uid("warn")}`
    await apiPost(
      request,
      `/api/users/${scenario.student.user.id}/warnings`,
      scenario.teacher.token,
      { reason: warningReason }
    )

    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")

    // Kiểm tra phần cảnh cáo và bấm "Đã hiểu"
    await expect(page.getByText(warningReason)).toBeVisible({ timeout: 20_000 })
    await page.getByRole("button", { name: "Đã hiểu" }).first().click()
    await expect(page.getByText(warningReason)).toHaveCount(0, { timeout: 15_000 })

    // Kiểm tra ẩn email bạn cùng lớp tại /student/classes/[classId]?tab=members
    await page.goto(`/student/classes/${scenario.classId}?tab=members`)
    await expect(page.getByText(classmateName)).toBeVisible({ timeout: 20_000 })
    const bodyText = await page.locator("main").innerText()
    expect(bodyText).not.toContain(classmateEmail)

    // Bắt đầu làm bài -> rời phòng thi -> kiểm tra ResumeBanner trên /student
    const attemptId = await startAttemptFromLobby(page, scenario.assignmentId)
    await page.goto("/student")
    await expect(page.getByText("Đang làm dở").first()).toBeVisible({ timeout: 20_000 })
    await page.getByRole("link", { name: "Tiếp tục làm bài" }).first().click()
    await page.waitForURL(new RegExp(`/exam/${attemptId}$`), { timeout: 20_000 })

    // Highlight + Ghi chú trong bài đọc
    const passageWord = page.getByText(/Renewable energy adoption/).first()
    await expect(passageWord).toBeVisible()
    await page.evaluate(() => {
      const target = document.querySelector('[data-hl-target="passage"]')
      if (!target) throw new Error("Missing passage highlight target")
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
      const textNode = walker.nextNode()
      if (!textNode || !textNode.textContent) throw new Error("Missing text node")
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, Math.min(16, textNode.textContent.length))
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      target.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
    })
    await page.getByRole("button", { name: "Ghi chú", exact: true }).last().click()
    await page.getByPlaceholder("Nhập ghi chú của bạn...").fill("Từ khoá quan trọng E2E")
    await page.getByRole("button", { name: "Lưu", exact: true }).click()
    await expect(page.getByRole("button", { name: /Ghi chú\s*1/ })).toBeVisible({ timeout: 10_000 })

    // Nhập đáp án, kiểm tra autosave & đồng hồ, nộp bài
    await page.getByPlaceholder("Nhập câu trả lời...").fill("coastal municipalities")
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })
    await submitAttempt(page)
    await expect(page.getByRole("heading", { name: /Bạn đã nộp bài thành công/ })).toBeVisible()

    // Vào /student/results/[attemptId]
    await page.getByRole("link", { name: /Xem kết quả/ }).click()
    await page.waitForURL(new RegExp(`/student/results/${attemptId}`), { timeout: 20_000 })
    await expect(page.getByText("coastal municipalities").first()).toBeVisible({ timeout: 20_000 })

    // Responsive check cho /student/progress & /student/profile & /student/exams & /student/practice
    for (const route of [
      "/student/exams",
      "/student/practice",
      "/student/progress",
      "/student/profile",
    ]) {
      await assertResponsiveAtBothViewports(page, route, async () => {
        await expect(page.locator("main")).toBeVisible({ timeout: 20_000 })
      })
    }

    await assertNoHorizontalOverflow(page, "/student/profile [1440x900]")
    monitor.assertClean()
  })

  test("showScoreAfterSubmit=false ẩn cả điểm số lẫn đáp án/giải thích/nhận xét", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const suffix = uid("noscore")
    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Hidden Score ${suffix}`,
      description: "Kiểm tra ẩn điểm & đáp án.",
      durationMinutes: 30,
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          instructions: "Answer the question.",
          passageText: "SECRET_PASSAGE_TEXT",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Short answer",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Question hidden answer check",
                  acceptedAnswers: ["SECRET_KEY_42"],
                  explanation: "SECRET_EXPLANATION_TEXT",
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    const klass = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
      name: `Hidden Score Class ${suffix}`,
    })
    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Hidden Score Student ${seq}`
    )
    await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
      email: student.user.email,
    })

    const assignment = await apiPost<{ id: string }>(request, "/api/assignments", teacher.token, {
      examId: exam.id,
      classId: klass.id,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      maxAttempts: 1,
      shuffleQuestions: false,
      showScoreAfterSubmit: false,
    })

    await disableFullscreenGate(page)
    await openAs(page, student, "/student")
    const attemptId = await startAttemptFromLobby(page, assignment.id)
    await page.getByPlaceholder("Nhập câu trả lời...").fill("STUDENT_OWN_INPUT")
    await submitAttempt(page)

    // Trên /submitted: điểm bị ẩn (chỉ hiện "—")
    await expect(page.getByRole("heading", { name: /Bạn đã nộp bài thành công/ })).toBeVisible()
    const submittedText = await page.locator("main").innerText()
    expect(submittedText).not.toContain("SECRET_KEY_42")

    // Trên /student/results/[attemptId]: ẩn cả điểm lẫn đáp án/giải thích
    await page.goto(`/student/results/${attemptId}`)
    await expect(
      page.getByText(/Giáo viên chưa công bố điểm cho bài này/).first()
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page.getByText(/Giáo viên đã tắt chế độ hiện đáp án sau khi nộp bài/)
    ).toBeVisible()

    const resultText = await page.locator("main").innerText()
    expect(resultText).not.toContain("SECRET_KEY_42")
    expect(resultText).not.toContain("SECRET_EXPLANATION_TEXT")
    await expect(page.locator('input[value="STUDENT_OWN_INPUT"]')).toBeVisible()

    // Chuyển sang "Bảng chi tiết đáp án" (?view=details): vẫn ẩn đúng/sai & đáp án chấp nhận
    await page.getByRole("button", { name: "Bảng chi tiết đáp án" }).click()
    await expect(page).toHaveURL(/view=details/)
    await expect(page.getByText("Chi tiết câu trả lời của bạn")).toBeVisible()
    await expect(page.getByText("STUDENT_OWN_INPUT")).toBeVisible()
    await expect(page.getByText("Đã ẩn kết quả")).toBeVisible()
    const detailsText = await page.locator("main").innerText()
    expect(detailsText).not.toContain("Chưa chính xác")
    expect(detailsText).not.toContain("Chính xác")
    expect(detailsText).not.toContain("Đáp án chấp nhận")
    expect(detailsText).not.toContain("SECRET_KEY_42")

    monitor.assertClean()
  })

  test("showScoreAfterSubmit=false với scoringMode='raw' ẩn 0/N, trạng thái Đúng/Sai và hàng đợi Writing trên /submitted, ?view=review và ?view=details", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const suffix = uid("noscore-raw")
    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Hidden Raw Score ${suffix}`,
      description: "Kiểm tra ẩn điểm chế độ raw & writing.",
      kind: "mock",
      scoringMode: "raw",
      durationMinutes: 30,
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          instructions: "Answer the questions.",
          passageText: "SECRET_RAW_PASSAGE",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Short answer",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Raw question 1",
                  acceptedAnswers: ["SECRET_RAW_KEY"],
                  explanation: "SECRET_RAW_EXPLANATION",
                  points: 1,
                },
                {
                  questionNumber: 2,
                  prompt: "Raw question 2",
                  acceptedAnswers: ["SECRET_RAW_KEY_2"],
                  explanation: "SECRET_RAW_EXPLANATION_2",
                  points: 1,
                },
              ],
            },
          ],
        },
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          instructions: "Write a short summary.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "writing_task_1",
              instructions: "Write at least 150 words.",
              config: {},
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Summarize the chart.",
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

    const klass = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
      name: `Hidden Raw Class ${suffix}`,
    })
    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Hidden Raw Student ${seq}`
    )
    await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
      email: student.user.email,
    })

    const assignment = await apiPost<{ id: string }>(request, "/api/assignments", teacher.token, {
      examId: exam.id,
      classId: klass.id,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      maxAttempts: 1,
      shuffleQuestions: false,
      showScoreAfterSubmit: false,
    })

    await disableFullscreenGate(page)
    await openAs(page, student, "/student")
    const attemptId = await startAttemptFromLobby(page, assignment.id)
    await page.getByPlaceholder("Nhập câu trả lời...").first().fill("STUDENT_RAW_INPUT")
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })
    await submitAttempt(page)

    // 1. /submitted: hiện thông báo ẩn điểm, không hiện 0/2, 0%, Số câu đúng/sai, hay Writing chờ chấm
    await expect(page.getByRole("heading", { name: /Bạn đã nộp bài thành công/ })).toBeVisible()
    await expect(
      page.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeVisible()
    const submittedText = await page.locator("main").innerText()
    expect(submittedText).not.toContain("0/2")
    expect(submittedText).not.toContain("0%")
    expect(submittedText).not.toContain("Số câu đúng")
    expect(submittedText).not.toContain("Số câu sai")
    expect(submittedText).not.toContain("Writing sẽ được giáo viên chấm")
    expect(submittedText).not.toContain("SECRET_RAW_KEY")

    // 2. /student/results/[attemptId] (?view=review): thông báo ẩn điểm & ẩn queue Writing
    await page.goto(`/student/results/${attemptId}`)
    await expect(
      page.getByText(/Giáo viên chưa công bố điểm cho bài này/).first()
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeVisible()
    await expect(
      page.getByText(/Giáo viên đã tắt chế độ hiện đáp án sau khi nộp bài/)
    ).toBeVisible()
    const reviewText = await page.locator("main").innerText()
    expect(reviewText).not.toContain("0/2")
    expect(reviewText).not.toContain("0%")
    expect(reviewText).not.toContain("SỐ CÂU ĐÚNG")
    expect(reviewText).not.toContain("SỐ CÂU SAI")
    expect(reviewText).not.toContain("Phần thi Writing đang trong hàng đợi chấm điểm")
    expect(reviewText).not.toContain("SECRET_RAW_KEY")
    expect(reviewText).not.toContain("SECRET_RAW_EXPLANATION")
    await expect(page.locator('input[value="STUDENT_RAW_INPUT"]')).toBeVisible()

    // 3. Chuyển sang "Bảng chi tiết đáp án" (?view=details): ẩn Đúng/Sai, Chưa chính xác, Đáp án chấp nhận
    await page.getByRole("button", { name: "Bảng chi tiết đáp án" }).click()
    await expect(page).toHaveURL(/view=details/)
    await expect(page.getByText("Chi tiết câu trả lời của bạn")).toBeVisible()
    await expect(page.getByText("STUDENT_RAW_INPUT")).toBeVisible()
    await expect(page.getByText("Đã ẩn kết quả")).toBeVisible()
    await expect(page.getByRole("button", { name: /^Bỏ trống/ })).toBeVisible()
    await expect(page.getByRole("button", { name: /^Đúng/ })).toHaveCount(0)
    await expect(page.getByRole("button", { name: /^Sai/ })).toHaveCount(0)
    const detailsText = await page.locator("main").innerText()
    expect(detailsText).not.toContain("Chưa chính xác")
    expect(detailsText).not.toContain("Chính xác")
    expect(detailsText).not.toContain("Đáp án chấp nhận")
    expect(detailsText).not.toContain("SECRET_RAW_KEY")
    expect(detailsText).not.toContain("SECRET_RAW_EXPLANATION")

    monitor.assertClean()
  })
})
