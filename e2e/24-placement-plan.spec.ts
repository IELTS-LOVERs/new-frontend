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

function futureIsoDate(daysFromToday: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function formatDdMmYyyy(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-")
  return `${d}/${m}/${y}`
}

async function setDatePickerNextMonthDay15(page: Page, triggerId: string): Promise<string> {
  const trigger = page.locator(`#${triggerId}`)
  await expect(trigger).toBeVisible()
  await trigger.click()

  const nextMonthBtn = page.locator("button.rdp-button_next")
  await expect(nextMonthBtn).toBeVisible()
  await nextMonthBtn.click()

  const day15Btn = page
    .locator('table.rdp-month_grid button:not([disabled])')
    .filter({ hasText: /^15$/ })
    .first()
  await expect(day15Btn).toBeVisible()
  await day15Btn.click()

  const displayText = ((await trigger.innerText()) || "").trim()
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(displayText)
  expect(match, `DatePicker #${triggerId} phải hiển thị DD/MM/YYYY, nhận: "${displayText}"`).not.toBeNull()
  return `${match![3]}-${match![2]}-${match![1]}`
}

test.describe("Flow 24 — Placement Test, Tracking Sync & Study Plan", () => {
  test("grader teacher bị chặn khỏi /teacher/placement & nhận 403 TEACHER_MODE_FORBIDDEN từ API", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const suffix = uid("plm-grader")
    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)

    const graderEmail = `${suffix}@e2e.test`
    const createdTeacher = await apiPost<{ id: string }>(request, "/api/users", admin.token, {
      email: graderEmail,
      password: "Teacher@123",
      fullName: `E2E Grader ${suffix}`,
      role: "teacher",
    })
    await apiPatch(request, `/api/users/${createdTeacher.id}/teacher-profile`, admin.token, {
      mode: "grader",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const graderSession = await loginViaApi(request, graderEmail, "Teacher@123")

    // API phải trả 403 TEACHER_MODE_FORBIDDEN cho GET/POST /api/teacher/placement/invitations
    const listRes = await request.get(`${API_ORIGIN}/api/teacher/placement/invitations`, {
      headers: { Authorization: `Bearer ${graderSession.token}` },
    })
    expect(listRes.status()).toBe(403)
    const listJson = (await listRes.json()) as { error?: { code?: string } }
    expect(listJson.error?.code).toBe("TEACHER_MODE_FORBIDDEN")

    const postRes = await request.post(`${API_ORIGIN}/api/teacher/placement/invitations`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${graderSession.token}`,
      },
      data: {
        studentIds: ["650000000000000000000001"],
        examId: "650000000000000000000002",
      },
    })
    expect(postRes.status()).toBe(403)
    const postJson = (await postRes.json()) as { error?: { code?: string } }
    expect(postJson.error?.code).toBe("TEACHER_MODE_FORBIDDEN")

    // UI: điều hướng tới /teacher/placement → bị redirect khỏi /teacher/placement
    await openAs(page, graderSession, "/teacher/placement")
    await expect(page).not.toHaveURL(/\/teacher\/placement(?:\/|$|\?)/, {
      timeout: 20_000,
    })
    await expect(page).toHaveURL(/\/teacher\/(submissions|classes)/)

    monitor.assertClean()
  })

  test("GV tạo đề Placement (L+R+W), mời HS vào lớp A → HS làm & nộp → sync Bảng điểm (giữ S) → chấm W → lập Study Plan", async ({
    browser,
    request,
  }) => {
    test.setTimeout(180_000)
    const suffix = uid("plm-full")

    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)

    // Đảm bảo teacher ở chế độ full
    await apiPatch(request, `/api/users/${teacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    // Tạo lớp A
    const className = `E2E Placement Class A ${suffix}`
    const createdClass = await apiPost<{ id: string; code: string }>(
      request,
      "/api/classes",
      teacher.token,
      {
        name: className,
        level: "IELTS 5.5",
        targetBand: 6.5,
      }
    )

    // Tạo đề Placement (purpose: "placement", kind: "mock", L + R + W) và xuất bản
    const placementExamTitle = `E2E Placement Test ${suffix}`
    const createdExam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
      title: placementExamTitle,
      description: "Đề kiểm tra đầu vào L+R+W cho E2E Phase 9",
      kind: "mock",
      purpose: "placement",
      scoringMode: "band",
      durationMinutes: 60,
      sections: [
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          instructions: "Answer in one or two words.",
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Write NO MORE THAN TWO WORDS.",
              config: { maxWords: 2 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "What city is the seminar held in?",
                  acceptedAnswers: ["london"],
                  points: 1,
                },
              ],
            },
          ],
        },
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          instructions: "Read the passage and answer the question.",
          passage: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Marine biologists observed rapid coral recovery near coastal reefs.",
                  },
                ],
              },
            ],
          },
          mediaIds: [],
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Answer the question below.",
              config: { maxWords: 2 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "What ecosystem showed rapid recovery?",
                  acceptedAnswers: ["coral"],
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
              instructions: "Discuss both views and give your own opinion.",
              config: { minWords: 250 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: `Some people think public libraries are obsolete. Discuss (${suffix}).`,
                  acceptedAnswers: [],
                  points: 1,
                },
              ],
            },
          ],
        },
      ],
    })
    await apiPatch(request, `/api/exams/${createdExam.id}/publish`, teacher.token)

    // Tạo 2 học viên: uninvitedStudent và invitedStudent
    const uninvitedEmail = `${suffix}-uninvited@e2e.test`
    const uninvitedStudent = await registerStudentViaApi(
      request,
      uninvitedEmail,
      "Student@123",
      `Uninvited Student ${suffix}`
    )

    const invitedEmail = `${suffix}-invited@e2e.test`
    const invitedInitialName = `Invited Student ${suffix}`
    const invitedStudent = await registerStudentViaApi(
      request,
      invitedEmail,
      "Student@123",
      invitedInitialName
    )

    // Đặt sẵn examDate và entrance.speaking = 6.0 cho invitedStudent để kiểm tra dashboard & giữ nguyên S
    const initialExamDate = futureIsoDate(25)
    await apiPatch(request, `/api/users/${invitedStudent.user.id}/tracking`, teacher.token, {
      examDate: initialExamDate,
      milestoneTests: [
        {
          milestoneKey: "entrance",
          label: "Đầu vào",
          speaking: 6.0,
        },
      ],
    })

    // 1. Học viên CHƯA được mời: không thấy Placement CTA trên /student & bị 403 khi POST /api/placement/start
    const uninvitedContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const uninvitedPage = await uninvitedContext.newPage()
    const uninvitedMonitor = attachPageMonitors(uninvitedPage)
    await openAs(uninvitedPage, uninvitedStudent, "/student")
    await expect(uninvitedPage.getByRole("link", { name: /Vào Kho Tự luyện/ })).toBeVisible({
      timeout: 20_000,
    })
    await expect(uninvitedPage.locator('[data-testid="placement-banner-card"]')).toHaveCount(0)

    const uninvitedStartRes = await request.post(`${API_ORIGIN}/api/placement/start`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${uninvitedStudent.token}`,
      },
      data: {
        fullName: "Uninvited User",
        classLevelLabel: "Lớp 11",
        phone: "0901111222",
        parentPhone: "0981111222",
        targetBand: 6.5,
        examDate: initialExamDate,
      },
    })
    expect(uninvitedStartRes.status()).toBe(403)
    uninvitedMonitor.assertClean()
    await uninvitedContext.close()

    // 2. Giáo viên mở /teacher/placement và mời invitedStudent vào lớp A
    const teacherContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherContext.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)
    await openAs(teacherPage, teacher, "/teacher/placement")

    await expect(
      teacherPage.getByRole("heading", { name: "Quản lý & Chỉ định Test đầu vào" })
    ).toBeVisible({ timeout: 20_000 })

    // Chọn đề Placement
    await teacherPage.locator("#placement-exam-select").click()
    await teacherPage.getByRole("option", { name: new RegExp(placementExamTitle) }).click()

    // Chọn lớp đích (Class A)
    await teacherPage.locator("#placement-class-select").click()
    await teacherPage.getByRole("option", { name: new RegExp(className) }).click()

    // Tìm và tick chọn học viên
    await teacherPage.getByLabel("Tìm học viên").fill(invitedEmail)
    const studentCheckbox = teacherPage.getByRole("checkbox", {
      name: `Chọn học viên ${invitedInitialName}`,
    })
    await expect(studentCheckbox).toBeVisible({ timeout: 15_000 })
    await studentCheckbox.check()

    await teacherPage.getByRole("button", { name: "Cấp quyền làm Test đầu vào" }).click()
    await expect(teacherPage.getByText(/Đã cấp quyền cho 1 học viên/)).toBeVisible({
      timeout: 15_000,
    })
    teacherMonitor.assertClean()

    // 3. Học viên được mời đăng nhập vào /student (có examDate sẵn) → kiểm tra invariants dashboard & PlacementBannerCard
    const studentContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const studentPage = await studentContext.newPage()
    const studentMonitor = attachPageMonitors(studentPage)
    await disableFullscreenGate(studentPage)
    await openAs(studentPage, invitedStudent, "/student")

    // Vẫn giữ nút "Vào Kho Tự luyện →" và hiển thị badge ngày thi gọn (KHÔNG có ExamCountdownHero)
    await expect(studentPage.getByRole("link", { name: /Vào Kho Tự luyện/ })).toBeVisible({
      timeout: 20_000,
    })
    await expect(
      studentPage
        .locator('[data-slot="workspace-header"]')
        .getByText(/Còn \d+ ngày tới kỳ thi/)
    ).toBeVisible({
      timeout: 15_000,
    })
    await expect(studentPage.locator('[data-testid="exam-countdown-hero"]')).toHaveCount(0)

    // 4 kỹ năng hiển thị trong StudentCompactProgress
    const fourSkillsStrip = studentPage.locator('[data-testid="four-skill-progress-strip"]')
    await expect(fourSkillsStrip).toBeVisible({ timeout: 20_000 })
    for (const label of ["Listening", "Reading", "Writing", "Speaking"]) {
      await expect(fourSkillsStrip.getByText(label, { exact: true })).toBeVisible()
    }

    // PlacementBannerCard hiển thị → bấm "Làm bài kiểm tra đầu vào"
    const placementBanner = studentPage.locator('[data-testid="placement-banner-card"]')
    await expect(placementBanner).toBeVisible({ timeout: 15_000 })
    await expect(placementBanner).toContainText(placementExamTitle)
    await placementBanner.getByRole("link", { name: "Làm bài kiểm tra đầu vào" }).click()
    await studentPage.waitForURL(/\/student\/placement$/, { timeout: 15_000 })

    // 4. Điền đủ 6 trường hồ sơ đầu vào
    const updatedFullName = `Minh Anh ${suffix}`
    const classLevelLabel = `Lớp 11A ${suffix}`
    const studentPhone = "0909888777"
    const parentPhone = "0912345678"

    await studentPage.locator("#placement-fullName").fill(updatedFullName)
    await studentPage.locator("#placement-classLevelLabel").fill(classLevelLabel)
    await studentPage.locator("#placement-phone").fill(studentPhone)
    await studentPage.locator("#placement-parentPhone").fill(parentPhone)

    await studentPage.locator("#placement-targetBand").click()
    await studentPage.getByRole("option", { name: "Band 7.5" }).click()

    const pickedExamDate = await setDatePickerNextMonthDay15(studentPage, "placement-examDate")

    await studentPage
      .getByRole("button", { name: "Lưu thông tin & Bắt đầu làm bài" })
      .click()

    await studentPage.waitForURL(/\/exam\/[^/?#]+$/, { timeout: 25_000 })
    const attemptMatch = studentPage.url().match(/\/exam\/([^/?#]+)$/)
    expect(attemptMatch).not.toBeNull()
    const placementAttemptId = attemptMatch![1]

    // 5. Làm bài L + R + W và nộp bài
    const answerInput = studentPage.getByPlaceholder("Tối đa 2 từ").first()
    await expect(answerInput).toBeVisible({ timeout: 20_000 })
    await answerInput.fill("london")
    await studentPage.getByRole("button", { name: "Phần tiếp theo" }).click()

    await expect(answerInput).toBeVisible({ timeout: 15_000 })
    await answerInput.fill("coral")
    await studentPage.getByRole("button", { name: "Phần tiếp theo" }).click()

    const writingEditor = studentPage.getByPlaceholder(/Bắt đầu gõ bài viết/)
    await expect(writingEditor).toBeVisible({ timeout: 15_000 })
    await writingEditor.fill(
      "Public libraries remain essential community spaces that provide equitable access to digital literacy, study environments, and lifelong learning resources for citizens of every age group."
    )
    await expect(studentPage.getByText("Đã lưu", { exact: true })).toBeVisible({
      timeout: 20_000,
    })

    await submitAttempt(studentPage)

    // 6. Giáo viên mở /teacher/classes/[classId]?tab=tracking kiểm tra đồng bộ tự động L/R & hồ sơ + giữ nguyên S
    await teacherPage.goto(`/teacher/classes/${createdClass.id}?tab=tracking`)
    const trackingRegion = teacherPage.getByRole("region", {
      name: "Bảng điểm các cột mốc của học viên",
    })
    await expect(trackingRegion).toBeVisible({ timeout: 20_000 })

    const studentRow = trackingRegion.locator("tbody tr").filter({ hasText: updatedFullName })
    await expect(studentRow).toBeVisible({ timeout: 15_000 })
    await expect(studentRow).toContainText(classLevelLabel)
    await expect(studentRow).toContainText("7.5")
    await expect(studentRow).toContainText(formatDdMmYyyy(pickedExamDate))
    await expect(studentRow).toContainText(`PH: ${parentPhone}`)

    // Kiểm tra chính xác từng ô Đầu vào (entrance): L & R có điểm (9), W chưa chấm (—), S vẫn giữ 6
    await expect(
      studentRow.locator(`td[title*="Đầu vào · Listening"]`)
    ).toContainText("9")
    await expect(
      studentRow.locator(`td[title*="Đầu vào · Reading"]`)
    ).toContainText("9")
    await expect(
      studentRow.locator(`td[title*="Đầu vào · Writing"]`)
    ).toContainText("—")
    await expect(
      studentRow.locator(`td[title*="Đầu vào · Speaking"]`)
    ).toContainText("6")

    // 7. Giáo viên chấm Writing bài Placement trên /teacher/grading/[attemptId]
    await teacherPage.goto(`/teacher/grading/${placementAttemptId}`)
    await expect(
      teacherPage.getByRole("heading", { name: "Chấm bài Writing" })
    ).toBeVisible({ timeout: 25_000 })

    // Chọn Band 7.0 cho Task 2
    const band7Btn = teacherPage.getByRole("button", { name: "7.0", exact: true }).first()
    await expect(band7Btn).toBeVisible({ timeout: 15_000 })
    await band7Btn.click()
    await teacherPage
      .locator("#general-feedback")
      .fill("Lập luận rõ ràng, cần mở rộng thêm ví dụ thực tế.")

    const saveStayBtn = teacherPage.getByRole("button", { name: /Lưu & ở lại/ })
    await expect(saveStayBtn).toBeEnabled({ timeout: 10_000 })
    await saveStayBtn.click()

    const confirmBtn = teacherPage.getByRole("button", { name: "Xác nhận lưu điểm" })
    if (await confirmBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await confirmBtn.click()
    }
    await expect(teacherPage.getByText(/Đã lưu điểm|Chấm điểm thành công/i).first()).toBeVisible({
      timeout: 20_000,
    })

    // Quay lại Bảng điểm lớp → kiểm tra entrance.writing = 7 và S = 6 vẫn giữ nguyên
    await teacherPage.goto(`/teacher/classes/${createdClass.id}?tab=tracking`)
    await expect(trackingRegion).toBeVisible({ timeout: 20_000 })
    const updatedRow = trackingRegion.locator("tbody tr").filter({ hasText: updatedFullName })
    await expect(
      updatedRow.locator(`td[title*="Đầu vào · Writing"]`)
    ).toContainText("7", { timeout: 15_000 })
    await expect(
      updatedRow.locator(`td[title*="Đầu vào · Speaking"]`)
    ).toContainText("6")

    teacherMonitor.assertClean()
    await teacherContext.close()

    // 8. Học viên mở /student/placement/result → kiểm tra kết quả & bấm "Lập kế hoạch học" → /student/plan
    await studentPage.goto("/student/placement/result")
    await expect(
      studentPage.getByRole("heading", { name: "Kết quả chẩn đoán đầu vào" })
    ).toBeVisible({ timeout: 20_000 })
    await expect(studentPage.getByText("Band ước lượng").first()).toBeVisible()
    await expect(studentPage.getByText("7.0").first()).toBeVisible()

    // Kiểm tra API trả placement result có syncedToEntranceMilestoneAt
    const placementResultDto = await apiGet<{
      estimatedBands: { writing?: number | null }
      syncedToEntranceMilestoneAt: string | null
    }>(request, `/api/placement/results/${placementAttemptId}`, invitedStudent.token)
    expect(placementResultDto.estimatedBands.writing).toBe(7)
    expect(placementResultDto.syncedToEntranceMilestoneAt).not.toBeNull()

    await studentPage
      .getByRole("link", { name: "Lập kế hoạch học" })
      .first()
      .click()
    await studentPage.waitForURL(/\/student\/plan$/, { timeout: 15_000 })

    await expect(
      studentPage.getByRole("heading", { name: "Lộ trình học cá nhân" })
    ).toBeVisible({ timeout: 15_000 })
    await expect(studentPage.getByText("Khảo sát mục tiêu lộ trình học")).toBeVisible({
      timeout: 15_000,
    })

    // Điền khảo sát Study Plan
    await studentPage.locator("#plan-targetBand").click()
    await studentPage.getByRole("option", { name: "Band 7.5" }).click()
    await setDatePickerNextMonthDay15(studentPage, "plan-examDate")
    await studentPage.getByRole("button", { name: "T2", exact: true }).click()
    await studentPage.getByRole("button", { name: "T7", exact: true }).click()
    await studentPage.getByRole("button", { name: "Writing", exact: true }).click()

    await studentPage.getByRole("button", { name: "Tạo lộ trình học" }).click()

    await expect(
      studentPage.getByText("Đã cập nhật lộ trình học cá nhân")
    ).toBeVisible({ timeout: 20_000 })

    // Kiểm tra board tuần & heatmap render sạch sẽ
    const weekTabs = studentPage.getByRole("tablist", { name: "Chọn tuần trong lộ trình" })
    await expect(weekTabs).toBeVisible({ timeout: 15_000 })
    await expect(weekTabs.getByRole("tab", { name: /^Tuần 1(?:\s|$)/ })).toBeVisible()
    await expect(studentPage.getByText("Tuần hiện tại")).toBeVisible()

    const heatmap = studentPage.locator('[data-slot="practice-heatmap"]')
    await expect(heatmap).toBeVisible({ timeout: 15_000 })
    await expect(heatmap.getByRole("heading", { name: "Nhịp luyện tập" })).toBeVisible()

    studentMonitor.assertClean()
    await studentContext.close()
  })
})
