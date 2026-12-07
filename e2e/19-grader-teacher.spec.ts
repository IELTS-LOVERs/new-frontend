import { test, expect } from "@playwright/test"
import { ACCOUNTS, API_ORIGIN } from "./helpers"
import { apiGet, apiPatch, apiPost, loginViaApi, registerStudentViaApi } from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 19 — Grader Teacher Mode, Scope Isolation, Claims & Criteria Comments", () => {
  test("admin cấu hình GV chuyên chấm bài (Lớp A) → redirect không 403 → chấm practice do Admin tạo + criteriaComments → hoàn tác full", async ({
    browser,
    request,
  }) => {
    test.setTimeout(150_000)
    const suffix = uid("grader")

    // 1. Setup via API: Admin, Teacher (đảm bảo khởi đầu ở mode full), Class A (Student A),
    // Class B (Student B), và đề Practice Writing (showScoreAfterSubmit: true) do Admin tạo.
    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)
    const initialTeacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)

    await apiPatch(request, `/api/users/${initialTeacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const classAName = `E2E Grader Class A ${suffix}`
    const classBName = `E2E Grader Class B ${suffix}`

    const classA = await apiPost<{ id: string }>(request, "/api/classes", admin.token, {
      name: classAName,
      description: "Lớp A trong phạm vi chấm của grader",
    })
    const classB = await apiPost<{ id: string }>(request, "/api/classes", admin.token, {
      name: classBName,
      description: "Lớp B ngoài phạm vi chấm của grader",
    })

    const studentAEmail = `${suffix}-stu-a@e2e.test`
    const studentBEmail = `${suffix}-stu-b@e2e.test`
    const studentA = await registerStudentViaApi(
      request,
      studentAEmail,
      "Student@123",
      `Grader Student A ${suffix}`
    )
    const studentB = await registerStudentViaApi(
      request,
      studentBEmail,
      "Student@123",
      `Grader Student B ${suffix}`
    )

    await apiPost(request, `/api/classes/${classA.id}/students`, admin.token, {
      email: studentAEmail,
    })
    await apiPost(request, `/api/classes/${classB.id}/students`, admin.token, {
      email: studentBEmail,
    })

    // Đề Practice Writing do Admin tạo (không phải Teacher)
    const examTitle = `E2E Admin Practice Writing ${suffix}`
    const exam = await apiPost<{ id: string }>(request, "/api/exams", admin.token, {
      title: examTitle,
      description: "Đề luyện tập Writing do Admin tạo cho kiểm thử Grader.",
      kind: "practice",
      durationMinutes: 60,
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          instructions: "Write at least 150 words.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "writing_task_1",
              instructions: "Write at least 150 words.",
              config: { minWords: 150 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `Admin Practice Task 1 [${suffix}]`,
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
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
              config: { minWords: 250 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `Admin Practice Task 2 [${suffix}]`,
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${exam.id}/publish`, admin.token)

    // Tạo Assignment practice có showScoreAfterSubmit: true cho cả Lớp A và Lớp B (do Admin giao)
    // đồng thời kiểm chứng cả practice submission không thuộc Teacher sở hữu.
    const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const assignmentA = await apiPost<{ id: string }>(request, "/api/assignments", admin.token, {
      examId: exam.id,
      classId: classA.id,
      deadline,
      maxAttempts: 1,
      allowPractice: true,
      showScoreAfterSubmit: true,
    })
    const assignmentB = await apiPost<{ id: string }>(request, "/api/assignments", admin.token, {
      examId: exam.id,
      classId: classB.id,
      deadline,
      maxAttempts: 1,
      allowPractice: true,
      showScoreAfterSubmit: true,
    })

    const examDetail = await apiGet<{
      sections?: Array<{ questionGroups?: Array<{ questions?: Array<{ id: string }> }> }>
    }>(request, `/api/exams/${exam.id}`, admin.token)
    const questionIds = (examDetail.sections ?? []).flatMap((s) =>
      (s.questionGroups ?? []).flatMap((g) => (g.questions ?? []).map((q) => q.id))
    )
    expect(questionIds).toHaveLength(2)

    // Student A và Student B bắt đầu và nộp bài Writing practice
    const startA = await apiPost<{ attemptId: string }>(request, "/api/attempts", studentA.token, {
      examId: exam.id,
      assignmentId: assignmentA.id,
    })
    await apiPatch(request, `/api/attempts/${startA.attemptId}/answers`, studentA.token, {
      answers: [
        {
          questionId: questionIds[0],
          value: "Student A Task 1 response describing clear upward trends across categories.",
        },
        {
          questionId: questionIds[1],
          value: "Student A Task 2 essay discussing balanced perspectives with strong cohesion.",
        },
      ],
    })
    await apiPost(request, `/api/attempts/${startA.attemptId}/submit`, studentA.token)

    const startB = await apiPost<{ attemptId: string }>(request, "/api/attempts", studentB.token, {
      examId: exam.id,
      assignmentId: assignmentB.id,
    })
    await apiPatch(request, `/api/attempts/${startB.attemptId}/answers`, studentB.token, {
      answers: [
        {
          questionId: questionIds[0],
          value: "Student B Task 1 response from Class B outside grader scope.",
        },
        {
          questionId: questionIds[1],
          value: "Student B Task 2 essay from Class B outside grader scope.",
        },
      ],
    })
    await apiPost(request, `/api/attempts/${startB.attemptId}/submit`, studentB.token)

    const attemptAId = startA.attemptId
    const attemptBId = startB.attemptId

    try {
      // 2. Admin đăng nhập /admin/users, mở "Phân quyền giáo viên", cấu hình Teacher thành Grader lớp A
      const adminContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const adminPage = await adminContext.newPage()
      const adminMonitor = attachPageMonitors(adminPage)

      await openAs(adminPage, admin, "/admin/users")
      await expect(adminPage.getByRole("heading", { name: "Quản lý người dùng" })).toBeVisible({
        timeout: 20_000,
      })
      await adminPage.getByLabel("Tìm theo tên hoặc email").fill(ACCOUNTS.teacher.email)
      const teacherRow = adminPage
        .getByTestId("users-table")
        .locator("tr", { hasText: ACCOUNTS.teacher.email })
      await expect(teacherRow).toBeVisible({ timeout: 15_000 })

      await teacherRow.getByRole("button", { name: /Thao tác với/ }).click()
      await adminPage.getByRole("menuitem", { name: "Phân quyền giáo viên" }).click()

      const permDialog = adminPage.getByRole("dialog")
      await expect(permDialog.getByRole("heading", { name: "Phân quyền giáo viên" })).toBeVisible({
        timeout: 15_000,
      })

      await permDialog.getByText("Chuyên chấm bài", { exact: true }).click()
      await expect(permDialog.locator("#teacher-mode-grader")).toHaveAttribute("data-state", "checked")

      // Chọn lớp A trong combobox
      const classPickerTrigger = permDialog.getByRole("combobox").first()
      await classPickerTrigger.click()
      await adminPage.getByPlaceholder("Tìm theo tên hoặc mã lớp...").fill(classAName)
      const classAOption = adminPage.locator('[data-slot="command-item"]', { hasText: classAName }).first()
      await expect(classAOption).toBeVisible({ timeout: 15_000 })
      await classAOption.click()
      await classPickerTrigger.click()

      // Đảm bảo switch Chấm Writing đang bật
      const writingSwitch = permDialog.locator("#teacher-perm-writing")
      await expect(writingSwitch).toHaveAttribute("aria-checked", "true")

      const patchPromise = adminPage.waitForResponse(
        (res) =>
          res.url().includes(`/api/users/${initialTeacher.user.id}/teacher-profile`) &&
          res.request().method() === "PATCH"
      )
      await permDialog.getByRole("button", { name: "Lưu phân quyền" }).click()
      const patchRes = await patchPromise
      expect(patchRes.status()).toBe(200)
      await expect(adminPage.getByText(/Đã cập nhật phân quyền cho/)).toBeVisible({
        timeout: 15_000,
      })
      await expect(teacherRow.getByText("Chuyên chấm bài")).toBeVisible({ timeout: 15_000 })
      adminMonitor.assertClean()

      // 3. Teacher đăng nhập mới → verify redirect /teacher → /teacher/submissions (không 403/pageerror),
      // chặn /teacher/materials/exams & /teacher/exams, sidebar ẩn mục soạn đề, scope chỉ thấy Student A.
      const graderContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const graderPage = await graderContext.newPage()
      const graderMonitor = attachPageMonitors(graderPage)
      const forbiddenResponses: string[] = []
      graderPage.on("response", (res) => {
        if (res.status() === 403) {
          forbiddenResponses.push(`${res.status()} ${res.request().method()} ${res.url()}`)
        }
      })

      await graderPage.goto("/login")
      await graderPage.getByLabel("Email").fill(ACCOUNTS.teacher.email)
      await graderPage.getByLabel("Mật khẩu").fill(ACCOUNTS.teacher.password)
      await graderPage.getByRole("button", { name: "Đăng nhập" }).click()
      await graderPage.waitForURL(/\/teacher\/submissions$/, { timeout: 20_000 })
      await expect(graderPage.getByRole("heading", { name: "Bài nộp & Chấm điểm" })).toBeVisible({
        timeout: 20_000,
      })

      // Điều hướng trực tiếp vào /teacher, /teacher/materials/exams, /teacher/exams → đều redirect về /teacher/submissions
      for (const blockedPath of ["/teacher", "/teacher/materials/exams", "/teacher/exams"]) {
        await graderPage.goto(blockedPath)
        await graderPage.waitForURL(/\/teacher\/submissions$/, { timeout: 15_000 })
      }

      // Sidebar ẩn các mục authoring/overview, giữ lại Chấm điểm & Lớp học/Học viên
      const nav = graderPage.getByRole("navigation", { name: "Điều hướng giáo viên" })
      await expect(nav).toBeVisible()
      await expect(nav.getByRole("link", { name: /Bài nộp & Chấm điểm/ })).toBeVisible()
      await expect(nav.getByRole("link", { name: "Lớp học", exact: true })).toBeVisible()
      await expect(nav.getByRole("link", { name: "Học viên", exact: true })).toBeVisible()
      await expect(nav.getByRole("link", { name: "Tổng quan", exact: true })).toHaveCount(0)
      await expect(nav.getByRole("link", { name: /Thống kê & Phân tích/ })).toHaveCount(0)
      await expect(nav.getByRole("link", { name: "Giao bài", exact: true })).toHaveCount(0)
      await expect(nav.getByRole("link", { name: /Đề thi & Bộ đề/ })).toHaveCount(0)
      await expect(nav.getByRole("link", { name: /Ngân hàng & Kho tệp/ })).toHaveCount(0)
      await expect(graderPage.getByRole("button", { name: "Tạo mới nhanh" })).toHaveCount(0)

      // Kiểm tra Grader thấy bài practice của Student A (Lớp A) và KHÔNG thấy bài của Student B (Lớp B)
      await graderPage.getByRole("tab", { name: /^Chờ chấm Writing/ }).click()
      await graderPage.getByPlaceholder(/Tìm/).fill(suffix)
      await expect(graderPage.getByText(studentA.user.fullName)).toBeVisible({ timeout: 15_000 })
      await expect(graderPage.getByText(studentB.user.fullName)).toHaveCount(0)

      // Kiểm tra chéo qua API với token của Grader
      const graderApiSession = await loginViaApi(
        request,
        ACCOUNTS.teacher.email,
        ACCOUNTS.teacher.password
      )
      const pendingList = await apiGet<Array<{ attemptId: string }>>(
        request,
        "/api/grading/pending?limit=100",
        graderApiSession.token
      )
      const pendingIds = (pendingList ?? []).map((item) => item.attemptId)
      expect(pendingIds).toContain(attemptAId)
      expect(pendingIds).not.toContain(attemptBId)

      // 4. Grader mở Grading Studio cho Student A: ClaimBanner, điểm + criteriaComments 4 tiêu chí,
      // bấm "Lưu & ở lại" (claim vẫn active!), sau đó bấm "Lưu & Chuyển bài kế" (publish & nhả claim).
      await graderPage.goto(`/teacher/grading/${attemptAId}`)
      await expect(graderPage.getByRole("heading", { name: "Chấm bài Writing" })).toBeVisible({
        timeout: 20_000,
      })
      await expect(graderPage.getByText("Bạn đang giữ quyền chấm")).toBeVisible({ timeout: 15_000 })

      const t1TaComment = `E2E Task 1 TA comment ${suffix}`
      const t1CcComment = `E2E Task 1 CC comment ${suffix}`
      const t1LrComment = `E2E Task 1 LR comment ${suffix}`
      const t1GraComment = `E2E Task 1 GRA comment ${suffix}`

      const t2TrComment = `E2E Task 2 TR comment ${suffix}`
      const t2CcComment = `E2E Task 2 CC comment ${suffix}`
      const t2LrComment = `E2E Task 2 LR comment ${suffix}`
      const t2GraComment = `E2E Task 2 GRA comment ${suffix}`

      // Chọn điểm Task 1 = 6.5 & điền 4 nhận xét tiêu chí Task 1
      await graderPage.getByRole("button", { name: "6.5", exact: true }).first().click()
      await graderPage.locator("#task-1-criterion-comment-taskAchievement").fill(t1TaComment)
      await graderPage.locator("#task-1-criterion-comment-coherence").fill(t1CcComment)
      await graderPage.locator("#task-1-criterion-comment-lexical").fill(t1LrComment)
      await graderPage.locator("#task-1-criterion-comment-grammar").fill(t1GraComment)

      // Chọn điểm Task 2 = 7.0 & điền 4 nhận xét tiêu chí Task 2
      await graderPage.getByRole("button", { name: "7.0", exact: true }).last().click()
      await graderPage.locator("#task-2-criterion-comment-taskAchievement").fill(t2TrComment)
      await graderPage.locator("#task-2-criterion-comment-coherence").fill(t2CcComment)
      await graderPage.locator("#task-2-criterion-comment-lexical").fill(t2LrComment)
      await graderPage.locator("#task-2-criterion-comment-grammar").fill(t2GraComment)

      // Lưu & ở lại → claim vẫn phải đang giữ
      await graderPage.getByRole("button", { name: /Lưu & ở lại/ }).first().click()
      let confirmDialog = graderPage.getByRole("dialog")
      await expect(confirmDialog.getByText("Xác nhận lưu điểm?")).toBeVisible()
      await confirmDialog.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
      await expect(graderPage.getByText(/Đã lưu điểm cho/)).toBeVisible({ timeout: 15_000 })

      await expect(graderPage.getByText("Bạn đang giữ quyền chấm")).toBeVisible()
      const gradingAfterStay = await apiGet<{ claim?: { heldByMe: boolean; teacherId: string } | null }>(
        request,
        `/api/attempts/${attemptAId}/grading`,
        graderApiSession.token
      )
      expect(gradingAfterStay.claim?.heldByMe).toBe(true)
      expect(gradingAfterStay.claim?.teacherId).toBe(initialTeacher.user.id)

      // Lưu & Chuyển bài kế → hoàn tất chấm & nhả claim
      const releaseClaimPromise = graderPage.waitForResponse(
        (res) =>
          res.url().includes(`/api/grading/claims/${attemptAId}/writing`) &&
          res.request().method() === "DELETE"
      )
      await graderPage.getByRole("button", { name: /Lưu & Chuyển bài kế/ }).first().click()
      confirmDialog = graderPage.getByRole("dialog")
      await expect(confirmDialog.getByText("Xác nhận lưu điểm?")).toBeVisible()
      await confirmDialog.getByRole("button", { name: "Xác nhận lưu điểm" }).click()
      const releaseRes = await releaseClaimPromise
      expect(releaseRes.status()).toBe(200)
      await graderPage.waitForURL((url) => !url.pathname.endsWith(`/grading/${attemptAId}`), {
        timeout: 20_000,
      })

      const gradingAfterPublish = await apiGet<{ claim?: unknown | null }>(
        request,
        `/api/attempts/${attemptAId}/grading`,
        admin.token
      )
      expect(gradingAfterPublish.claim ?? null).toBeNull()

      expect(forbiddenResponses, `Phát hiện HTTP 403 ngoài ý muốn: ${forbiddenResponses.join(" | ")}`).toEqual([])
      graderMonitor.assertClean()
      await graderContext.close()

      // 5. Student A mở /student/results/[attemptId] và thấy đủ criteriaComments
      const studentContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const studentPage = await studentContext.newPage()
      const studentMonitor = attachPageMonitors(studentPage)

      await openAs(studentPage, studentA, `/student/results/${attemptAId}`)
      await expect(
        studentPage.getByText("Nhận xét & Đánh giá Writing từ Giáo viên")
      ).toBeVisible({ timeout: 20_000 })

      for (const comment of [
        t1TaComment,
        t1CcComment,
        t1LrComment,
        t1GraComment,
        t2TrComment,
        t2CcComment,
        t2LrComment,
        t2GraComment,
      ]) {
        await expect(studentPage.getByText(comment, { exact: true })).toBeVisible()
      }

      studentMonitor.assertClean()
      await studentContext.close()

      // 6. Admin hoàn tác Teacher về chế độ "full" qua UI để giữ dữ liệu seed sạch
      await adminPage.reload()
      await adminPage.getByLabel("Tìm theo tên hoặc email").fill(ACCOUNTS.teacher.email)
      await expect(teacherRow).toBeVisible({ timeout: 15_000 })
      await teacherRow.getByRole("button", { name: /Thao tác với/ }).click()
      await adminPage.getByRole("menuitem", { name: "Phân quyền giáo viên" }).click()

      const revertDialog = adminPage.getByRole("dialog")
      await expect(revertDialog.getByRole("heading", { name: "Phân quyền giáo viên" })).toBeVisible({
        timeout: 15_000,
      })
      await revertDialog.getByText("Toàn quyền (đứng lớp / soạn đề)", { exact: true }).click()
      await expect(revertDialog.locator("#teacher-mode-full")).toHaveAttribute("data-state", "checked")
      await revertDialog.getByRole("button", { name: "Lưu phân quyền" }).click()
      await expect(adminPage.getByText(/Đã cập nhật phân quyền cho/)).toBeVisible({
        timeout: 15_000,
      })
      await expect(teacherRow.getByText("Chuyên chấm bài")).toHaveCount(0)

      adminMonitor.assertClean()
      await adminContext.close()
    } finally {
      // Bảo đảm hoàn tác teacher về full kể cả khi test thất bại giữa chừng
      await request
        .patch(`${API_ORIGIN}/api/users/${initialTeacher.user.id}/teacher-profile`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${admin.token}`,
          },
          data: {
            mode: "full",
            assignedClassIds: [],
            assignedStudentIds: [],
            canGradeWriting: true,
            canGradeSpeaking: true,
          },
        })
        .catch(() => undefined)
    }
  })
})
