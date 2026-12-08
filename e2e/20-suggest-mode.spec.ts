import { test, expect } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN } from "./helpers"
import { apiGet, apiPatch, apiPost, apiPut, loginViaApi, registerStudentViaApi } from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 20 — Writing Suggest Mode (#8c), 3-Tab Student Result & AI Writing Feedback (#9)", () => {
  test("GV tạo 3 đề xuất sửa trên TipTap Suggest Mode + lưu điểm → HV xem 3 tab, Chấp nhận 1, Từ chối 1 → F5 giữ nguyên bản gốc & trạng thái", async ({
    browser,
    request,
  }) => {
    test.setTimeout(150_000)
    const suffix = uid("sg")

    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)
    const student = await registerStudentViaApi(
      request,
      `${suffix}-stu@e2e.test`,
      "Student@123",
      `Suggest Student ${suffix}`
    )

    // 1. Tạo đề Practice Writing Task 2 & publish
    const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: `E2E Suggest Mode ${suffix}`,
      description: "Kiểm thử TipTap Suggest Mode và kết quả 3 tab",
      kind: "practice",
      durationMinutes: 40,
      sections: [
        {
          skill: "writing",
          part: 2,
          title: "Writing Task 2",
          instructions: "Write at least 250 words.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "writing_task_2",
              instructions: "Write at least 250 words.",
              config: { minWords: 250, writingTaskType: "opinion" },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `Suggest Mode Prompt [${suffix}]: Technology improves education.`,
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

    const examDetail = await apiGet<{
      sections?: Array<{ questionGroups?: Array<{ questions?: Array<{ id: string }> }> }>
    }>(request, `/api/exams/${exam.id}`, teacher.token)
    const questionId = examDetail.sections?.[0]?.questionGroups?.[0]?.questions?.[0]?.id
    expect(questionId).toBeTruthy()

    // 2. Học viên làm bài với CRLF + dòng trống thừa để kiểm chứng normalizeEssayText + stripInserted
    const rawEssay =
      "\r\n  Education play a vital role in society.\r\n\r\n\r\n" +
      "Students learns critical skills at school.  \r\n\r\n" +
      "Technology also help teachers every day.  \r\n"
    const expectedBaseText =
      "Education play a vital role in society.\n\n" +
      "Students learns critical skills at school.\n\n" +
      "Technology also help teachers every day."

    const started = await apiPost<{ attemptId: string }>(request, "/api/attempts", student.token, {
      examId: exam.id,
    })
    const attemptId = started.attemptId
    await apiPatch(request, `/api/attempts/${attemptId}/answers`, student.token, {
      answers: [{ questionId, value: rawEssay }],
    })
    await apiPost(request, `/api/attempts/${attemptId}/submit`, student.token)

    // 3. GV mở Studio chấm bài
    const teacherContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherContext.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)

    await openAs(teacherPage, teacher, `/teacher/grading/${attemptId}`)
    await expect(teacherPage.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
      timeout: 20_000,
    })

    const workspace = teacherPage.getByTestId("revision-workspace-task-2")
    await expect(workspace).toBeVisible({ timeout: 20_000 })
    const editor = workspace.locator('[data-testid="revision-editor-markup"] .ProseMirror')
    await expect(editor).toBeVisible({ timeout: 15_000 })

    // Đảm bảo đang ở Chế độ Đề xuất
    await expect(workspace.getByRole("radio", { name: /Chế độ Đề xuất/i })).toHaveAttribute(
      "data-state",
      "on"
    )

    // Tạo 3 đề xuất sửa trực tiếp trên TipTap editor:
    // (1) Đặt trỏ cuối đoạn 1 và gõ " clearly"
    await editor.click()
    await teacherPage.evaluate(() => {
      const pm = document.querySelector('[data-testid="revision-editor-markup"] .ProseMirror')
      const firstP = pm?.querySelector("p")
      if (!firstP || !firstP.firstChild) return
      const range = document.createRange()
      const textNode = firstP.firstChild
      const idx = (textNode.textContent ?? "").indexOf("play")
      range.setStart(textNode, idx)
      range.setEnd(textNode, idx + 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    })
    await teacherPage.keyboard.type("plays")

    // (2) Chọn "learns" ở đoạn 2 -> thay thành "learn"
    await teacherPage.evaluate(() => {
      const pm = document.querySelector('[data-testid="revision-editor-markup"] .ProseMirror')
      const paragraphs = pm?.querySelectorAll("p")
      const secondP = paragraphs?.[1]
      if (!secondP || !secondP.firstChild) return
      const range = document.createRange()
      const textNode = secondP.firstChild
      const idx = (textNode.textContent ?? "").indexOf("learns")
      range.setStart(textNode, idx)
      range.setEnd(textNode, idx + 6)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    })
    await teacherPage.keyboard.type("learn")

    // (3) Chọn "help" ở đoạn 3 -> thay thành "helps"
    await teacherPage.evaluate(() => {
      const pm = document.querySelector('[data-testid="revision-editor-markup"] .ProseMirror')
      const paragraphs = pm?.querySelectorAll("p")
      const thirdP = paragraphs?.[2]
      if (!thirdP || !thirdP.firstChild) return
      const range = document.createRange()
      const textNode = thirdP.firstChild
      const idx = (textNode.textContent ?? "").indexOf("help")
      range.setStart(textNode, idx)
      range.setEnd(textNode, idx + 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    })
    await teacherPage.keyboard.type("helps")

    // Xác nhận 3 suggestion card xuất hiện trong sidebar
    const sidebar = workspace.getByTestId("suggestion-sidebar")
    await expect(sidebar.locator('[data-testid^="suggestion-card-"]')).toHaveCount(3, {
      timeout: 15_000,
    })

    // Lưu bài sửa & kiểm tra version = 1
    const saveRevPromise = teacherPage.waitForResponse(
      (res) =>
        res.url().includes(`/api/writing-revisions/${attemptId}/2`) &&
        res.request().method() === "PUT"
    )
    await workspace.getByRole("button", { name: "Lưu bài sửa" }).click()
    const saveRevRes = await saveRevPromise
    expect(saveRevRes.status()).toBe(200)

    // Kiểm tra bất biến 409 REVISION_CONFLICT qua API khi gửi baseVersion cũ (0)
    const revSnapshot = await apiGet<{
      task2: { docJson: Record<string, unknown>; suggestions: unknown[]; version: number }
    }>(request, `/api/writing-revisions/${attemptId}`, teacher.token)
    expect(revSnapshot.task2.version).toBeGreaterThanOrEqual(1)

    const conflictRes = await request.fetch(`${API_ORIGIN}/api/writing-revisions/${attemptId}/2`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${teacher.token}`,
      },
      data: {
        docJson: revSnapshot.task2.docJson,
        suggestions: revSnapshot.task2.suggestions,
        baseVersion: 0,
      },
    })
    expect(conflictRes.status()).toBe(409)

    // Kiểm tra bất biến học viên KHÔNG thấy đề xuất AI pending chưa được GV duyệt:
    // Thêm 1 đoạn AI pending tạm qua PUT -> GET từ học viên bị lọc bỏ -> khôi phục lại 3 đề xuất của GV.
    const firstPara = ((revSnapshot.task2.docJson.content as Array<{ type: string; content?: unknown[] }>) ?? [])[0]
    const docWithInlineAiPending = {
      ...revSnapshot.task2.docJson,
      content: [
        {
          ...firstPara,
          content: [
            ...(firstPara?.content ?? []),
            {
              type: "text",
              text: " AI-pending-hidden",
              marks: [{ type: "suggestionInsert", attrs: { sid: "ai-unapproved" } }],
            },
          ],
        },
        ...((revSnapshot.task2.docJson.content as unknown[]) ?? []).slice(1),
      ],
    }
    const withAiRes = await apiPut<{ version: number }>(
      request,
      `/api/writing-revisions/${attemptId}/2`,
      teacher.token,
      {
        docJson: docWithInlineAiPending,
        suggestions: [
          ...revSnapshot.task2.suggestions,
          {
            sid: "ai-unapproved",
            kind: "insert",
            authorRole: "ai",
            authorName: "AI Gợi ý",
            status: "pending",
          },
        ],
        baseVersion: revSnapshot.task2.version,
        publishedToStudent: true,
      }
    )
    const studentRevsCheck = await apiGet<{
      task2: { suggestions: Array<{ sid: string }> } | null
    }>(request, `/api/writing-revisions/${attemptId}`, student.token)
    expect(studentRevsCheck.task2?.suggestions.some((s) => s.sid === "ai-unapproved")).toBe(false)

    // Khôi phục lại đúng 3 đề xuất của GV
    await apiPut(request, `/api/writing-revisions/${attemptId}/2`, teacher.token, {
      docJson: revSnapshot.task2.docJson,
      suggestions: revSnapshot.task2.suggestions,
      baseVersion: withAiRes.version,
      publishedToStudent: true,
    })

    // Chấm điểm chính thức Task 2 = 6.5 (sẽ đồng thời giữ publishedToStudent: true & giải phóng claim khi chuyển bài)
    await teacherPage.getByRole("button", { name: "6.5", exact: true }).first().click()
    await teacherPage.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
    const confirmDialog = teacherPage.getByRole("dialog")
    await expect(confirmDialog.getByText("Xác nhận lưu điểm?")).toBeVisible()
    await confirmDialog.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
    await teacherPage.waitForURL((url) => !url.pathname.endsWith(`/grading/${attemptId}`), {
      timeout: 20_000,
    })

    teacherMonitor.assertClean()
    await teacherContext.close()

    // 4. Học viên mở /student/results/[attemptId]: 3 Tab Nhận xét GV · Bài sửa · AI chấm
    const studentContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const studentPage = await studentContext.newPage()
    const studentMonitor = attachPageMonitors(studentPage)

    await openAs(studentPage, student, `/student/results/${attemptId}`)
    await expect(studentPage.getByRole("tab", { name: /Nhận xét GV/i })).toBeVisible({
      timeout: 20_000,
    })
    await expect(studentPage.getByRole("tab", { name: /Bài sửa/i })).toBeVisible()
    await expect(studentPage.getByRole("tab", { name: /AI chấm/i })).toBeVisible()

    // Chuyển sang tab Bài sửa
    await studentPage.getByRole("tab", { name: /Bài sửa/i }).click()
    const stuWorkspace = studentPage.getByTestId("revision-workspace-task-2")
    await expect(stuWorkspace).toBeVisible({ timeout: 15_000 })
    const stuSidebar = stuWorkspace.getByTestId("suggestion-sidebar")
    await expect(stuSidebar.locator('[data-testid^="suggestion-card-"]')).toHaveCount(3, {
      timeout: 15_000,
    })

    // Chấp nhận đề xuất 1 ("plays"), Từ chối đề xuất 2 ("learn")
    const suggestionCards = stuSidebar.locator('[data-testid^="suggestion-card-"]')
    await suggestionCards
      .nth(0)
      .getByRole("button", { name: "Chấp nhận", exact: true })
      .click()
    await expect(stuSidebar.getByText("Đã chấp nhận")).toBeVisible({ timeout: 10_000 })
    await suggestionCards
      .nth(1)
      .getByRole("button", { name: "Từ chối", exact: true })
      .click()
    await expect(stuSidebar.getByText("Đã từ chối")).toBeVisible({ timeout: 10_000 })

    // Xem Bản gốc → bảo toàn 100% baseText ban đầu
    await stuWorkspace.getByRole("radio", { name: "Bản gốc" }).click()
    await expect(stuWorkspace.getByTestId("revision-view-original")).toHaveText(expectedBaseText)

    // Xem Bản đã sửa → có "plays" (accepted), giữ nguyên "learns" (rejected)
    await stuWorkspace.getByRole("radio", { name: "Bản đã sửa" }).click()
    const finalText = await stuWorkspace.getByTestId("revision-view-final").innerText()
    expect(finalText).toContain("Education plays a vital role")
    expect(finalText).toContain("Students learns critical skills")

    // F5 tải lại trang → giữ nguyên 1 accepted, 1 rejected, 1 pending & Bản gốc nguyên vẹn
    await studentPage.reload()
    await studentPage.getByRole("tab", { name: /Bài sửa/i }).click()
    const reloadedWorkspace = studentPage.getByTestId("revision-workspace-task-2")
    await expect(reloadedWorkspace).toBeVisible({ timeout: 15_000 })
    const reloadedSidebar = reloadedWorkspace.getByTestId("suggestion-sidebar")
    await expect(reloadedSidebar.getByText("Đã chấp nhận")).toBeVisible()
    await expect(reloadedSidebar.getByText("Đã từ chối")).toBeVisible()
    await expect(
      reloadedSidebar.getByRole("button", { name: "Đã duyệt (1)" })
    ).toBeVisible()
    await expect(
      reloadedSidebar.getByRole("button", { name: "Từ chối (1)" })
    ).toBeVisible()
    await expect(
      reloadedSidebar.getByRole("button", { name: "Chờ duyệt (1)" })
    ).toBeVisible()
    await reloadedWorkspace
      .getByRole("radio", { name: "Bản gốc" })
      .click()
    await expect(
      reloadedWorkspace.getByTestId("revision-view-original")
    ).toHaveText(expectedBaseText)

    // Chuyển sang tab AI chấm → kích hoạt & kiểm chứng AI Writing 3 tầng
    let aiWritingRequested = false
    const mockAiWritingFeedback = {
      id: "65f000000000000000000301",
      attemptId,
      status: "succeeded",
      overallBand: 6.5,
      disclaimerVi: "Điểm AI chỉ mang tính tham khảo và không thay thế điểm giáo viên.",
      tasks: [
        {
          task: 2,
          overallBand: 6.5,
          criteria: { tr: 6.5, cc: 6.5, lr: 6.5, gra: 6.0 },
          criteriaComments: {
            tr: "Trả lời đủ trọng tâm đề bài và nêu rõ quan điểm.",
            cc: "Mạch liên kết giữa các đoạn tương đối rõ.",
            lr: "Từ vựng phù hợp nhưng có thể nâng cấp collocations.",
            gra: "Cần chú ý chia động từ số ít/số nhiều.",
          },
          summaryVi: "Bài viết rõ ý, cần sửa lỗi chia động từ cơ bản để lên Band 7.0.",
          strengths: ["Lập luận nhất quán và đúng trọng tâm"],
          issues: [
            {
              id: "ai-iss-1",
              category: "grammar",
              severity: "major",
              quote: "Students learns",
              replacement: "Students learn",
              explanationVi: "Chủ ngữ số nhiều 'Students' đi với động từ nguyên mẫu 'learn'.",
              startOffset: expectedBaseText.indexOf("Students learns"),
              endOffset:
                expectedBaseText.indexOf("Students learns") + "Students learns".length,
            },
          ],
          rewrites: [
            {
              original: "Students learns critical skills at school.",
              improved: "Students acquire essential critical-thinking skills at school.",
              reasonVi: "Sửa lỗi chia động từ và nâng cấp từ vựng học thuật.",
            },
          ],
          suggestedVocabulary: [
            {
              word: "acquire",
              ipa: "/əˈkwaɪər/",
              meaningVi: "tiếp thu, lĩnh hội",
              example: "Students acquire essential skills through practice.",
            },
          ],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    await studentPage.route("**/api/ai-feedback/writing", async (route) => {
      if (route.request().method() === "POST") {
        aiWritingRequested = true
        await route.fulfill({
          status: 202,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              jobId: "65f000000000000000000302",
              status: "queued",
            },
          }),
        })
        return
      }
      await route.continue()
    })
    await studentPage.route(`**/api/ai-feedback/writing/${attemptId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            feedback: aiWritingRequested ? mockAiWritingFeedback : null,
          },
        }),
      })
    })

    await studentPage.getByRole("tab", { name: /AI chấm/i }).click()
    const analyzeAiBtn = studentPage.getByRole("button", { name: /Phân tích bằng AI/i })
    await expect(analyzeAiBtn).toBeVisible({ timeout: 10_000 })
    await analyzeAiBtn.click()

    // Tầng 1: tổng quan band + disclaimer tham khảo
    await expect(studentPage.getByText(/tham khảo/i).first()).toBeVisible({
      timeout: 15_000,
    })
    // Tầng 2: phân tích lỗi chi tiết trên bài viết
    await expect(
      studentPage.getByText(/Chủ ngữ số nhiều|Students learn/).first()
    ).toBeVisible({ timeout: 15_000 })
    // Tầng 3: câu viết lại nâng band
    await expect(
      studentPage.getByText("Students acquire essential critical-thinking skills at school.")
    ).toBeVisible({ timeout: 15_000 })

    // Khẳng định điểm AI (6.5) KHÔNG ghi đè điểm WritingReview chính thức của GV
    const resultAfterAi = await apiGet<{
      writingReview?: { overallWritingScore?: number } | null
    }>(request, `/api/attempts/${attemptId}/result`, student.token)
    expect(resultAfterAi.writingReview?.overallWritingScore ?? null).not.toBe(6.5)

    studentMonitor.assertClean()
    await studentContext.close()
  })
})
