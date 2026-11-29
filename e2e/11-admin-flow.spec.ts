import { test, expect } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate, loginAs } from "./helpers"
import {
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  assertSingleWorkspaceHeader,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
  MOBILE_VIEWPORT,
} from "./support/assertions"
import {
  dispatchPaste,
  installVisibilityProbe,
  startAttemptFromLobby,
  submitAttempt,
  triggerVisibilityChange,
} from "./support/exam"
import { createScenario } from "./support/scenario"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 11 — Admin Lifecycle & Oversight", () => {
  test("login → /admin KPIs & cards → pending approve/reject → create teacher → reset password → revoke sessions → delete → sidebar isolation & responsive", async ({
    browser,
    page,
  }) => {
    test.setTimeout(150_000)
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    // 1. Đăng ký 2 học viên qua /register UI (REQUIRE_ACCOUNT_APPROVAL=true)
    const pendingApproveEmail = `${uid("adm-approve")}@e2e.test`
    const pendingApproveName = `HS Chờ Duyệt ${seq}`
    const pendingRejectEmail = `${uid("adm-reject")}@e2e.test`
    const pendingRejectName = `HS Bị Từ Chối ${seq}`

    for (const candidate of [
      { name: pendingApproveName, email: pendingApproveEmail },
      { name: pendingRejectName, email: pendingRejectEmail },
    ]) {
      await page.goto("/register")
      await expect(page.getByRole("heading", { name: "Tạo tài khoản học viên" })).toBeVisible()
      await page.getByLabel("Họ và tên").fill(candidate.name)
      await page.getByLabel("Email").fill(candidate.email)
      await page.getByLabel(/Mật khẩu/).fill("Student@123")
      await page.getByRole("button", { name: "Đăng ký học" }).click()
      await expect(page.getByRole("heading", { name: "Đăng ký đang chờ duyệt" })).toBeVisible({
        timeout: 20_000,
      })
    }

    // 2. Đăng nhập Admin qua /login UI → /admin Overview (M5 KPIs, cards, system health & AdminSidebar isolation)
    await page.goto("/login")
    await page.getByLabel("Email").fill(ACCOUNTS.admin.email)
    await page.getByLabel("Mật khẩu").fill(ACCOUNTS.admin.password)
    await page.getByRole("button", { name: "Đăng nhập" }).click()
    await page.waitForURL(/\/admin$/, { timeout: 20_000 })

    await expect(page.getByRole("heading", { name: "Tổng quan hệ thống" })).toBeVisible({
      timeout: 20_000,
    })
    await assertSingleWorkspaceHeader(page, "/admin")

    const kpiGrid = page.getByTestId("admin-kpi-grid")
    await expect(kpiGrid).toBeVisible({ timeout: 20_000 })
    await expect(kpiGrid.getByText("Học viên hoạt động tuần")).toBeVisible()
    await expect(kpiGrid.getByText("Tài khoản chờ duyệt")).toBeVisible()
    await expect(kpiGrid.getByText("Writing chờ quá 48 giờ")).toBeVisible()
    await expect(kpiGrid.getByText("Phiên thi rủi ro cao")).toBeVisible()

    await expect(page.getByRole("heading", { name: "Nhịp học và nộp bài theo tuần" })).toBeVisible()

    const queueTabs = page.getByRole("tablist", { name: "Hàng đợi cần xử lý" })
    await expect(queueTabs).toBeVisible()
    await expect(queueTabs.getByRole("tab", { name: "Chờ duyệt" })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    const pendingCard = page.getByTestId("admin-pending-approvals-card")
    await expect(pendingCard).toBeVisible()
    await expect(pendingCard.getByText("Tài khoản chờ duyệt")).toBeVisible()
    await expect(pendingCard.getByText(pendingApproveName).first()).toBeVisible({
      timeout: 20_000,
    })

    await queueTabs.getByRole("tab", { name: "Rủi ro cao" }).click()
    const monitoringFeedCard = page.getByTestId("admin-monitoring-feed-card")
    await expect(monitoringFeedCard).toBeVisible()
    await expect(monitoringFeedCard.getByText("Giám sát chống gian lận")).toBeVisible()
    await queueTabs.getByRole("tab", { name: "Chờ duyệt" }).click()

    await expect(page.getByRole("heading", { name: "Tồn đọng chấm Writing" })).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Lớp và giáo viên cần theo dõi" })
    ).toBeVisible()

    const healthBar = page.getByTestId("admin-api-health")
    await expect(healthBar).toBeVisible()
    await expect(healthBar.getByText("API", { exact: true })).toBeVisible()
    await expect(healthBar.getByText("MongoDB", { exact: true })).toBeVisible()
    await expect(healthBar.getByText("SeaweedFS S3", { exact: true })).toBeVisible()
    await expect(healthBar.getByText("Đang hoạt động").first()).toBeVisible({ timeout: 20_000 })

    // AdminSidebar isolation trên /admin (0 link /teacher/* và 0 mục chỉ của Teacher)
    const desktopSidebar = page.locator("aside")
    const adminNav = desktopSidebar.getByRole("navigation", { name: "Điều hướng quản trị" })
    await expect(adminNav).toBeVisible()
    await expect(adminNav.getByRole("link", { name: /Tổng quan hệ thống/ })).toBeVisible()
    await expect(adminNav.getByRole("link", { name: /Quản lý người dùng/ })).toBeVisible()
    await expect(adminNav.getByRole("link", { name: /Giám sát & Chống gian lận/ })).toBeVisible()
    await expect(desktopSidebar.locator('a[href^="/teacher"]')).toHaveCount(0)
    await expect(page.locator('a[href^="/teacher"]')).toHaveCount(0)
    await expect(
      desktopSidebar.getByRole("link", { name: "Mở Không gian Giáo viên" })
    ).toHaveCount(0)
    await expect(desktopSidebar.getByRole("link", { name: /Đề thi & Bộ đề/ })).toHaveCount(0)
    await expect(desktopSidebar.getByRole("link", { name: /Ngân hàng & Kho tệp/ })).toHaveCount(0)
    await expect(desktopSidebar.getByRole("link", { name: "Lớp học", exact: true })).toHaveCount(0)

    await assertNoHorizontalOverflow(page, "/admin [1440x900]")

    // 3. Mở /admin/users?status=pending: duyệt 1, từ chối 1 qua UI
    await page.goto("/admin/users?status=pending")
    await expect(page.getByRole("heading", { name: "Quản lý người dùng" })).toBeVisible({
      timeout: 20_000,
    })
    await assertSingleWorkspaceHeader(page, "/admin/users")
    await expect(page.getByTestId("users-filter-bar")).toBeVisible()
    await expect(page.getByTestId("users-filter-tab-pending")).toHaveAttribute(
      "aria-checked",
      "true"
    )

    const usersTable = page.getByTestId("users-table")
    await expect(usersTable).toBeVisible({ timeout: 15_000 })

    const approveRow = usersTable.locator("tr", { hasText: pendingApproveEmail })
    await expect(approveRow).toBeVisible({ timeout: 15_000 })
    await approveRow.getByRole("button", { name: /^(Duyệt tài khoản|Cơ bản)$/ }).click()
    await expect(page.getByText(new RegExp(`Đã duyệt.*${pendingApproveName}`))).toBeVisible({
      timeout: 15_000,
    })

    const rejectRow = usersTable.locator("tr", { hasText: pendingRejectEmail })
    await expect(rejectRow).toBeVisible({ timeout: 15_000 })
    await rejectRow.getByRole("button", { name: `Từ chối ${pendingRejectName}` }).click()
    const rejectDialog = page.getByRole("alertdialog")
    await expect(rejectDialog.getByText("Từ chối tài khoản đăng ký")).toBeVisible()
    await rejectDialog.locator("#reject-reason").fill("Kiểm tra từ chối E2E")
    await rejectDialog.getByRole("button", { name: "Xác nhận từ chối" }).click()
    await expect(page.getByText(`Đã từ chối đăng ký của ${pendingRejectName}`)).toBeVisible({
      timeout: 15_000,
    })

    // 4. Tạo giáo viên qua CreateTeacherDialog (mật khẩu tạm hiển thị + nút Sao chép)
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/admin/users")
    await expect(page.getByTestId("users-filter-tab-all")).toHaveAttribute(
      "aria-checked",
      "true"
    )
    await page.getByRole("button", { name: "Tạo tài khoản giáo viên" }).click()
    const createDialog = page.getByRole("dialog")
    await expect(
      createDialog.getByRole("heading", { name: "Tạo tài khoản giáo viên" })
    ).toBeVisible()

    const teacherName = `GV E2E ${seq}`
    const teacherEmail = `${uid("adm-teacher")}@e2e.test`
    const tempPasswordInput = createDialog.locator("#teacher-temp-password")
    await expect(tempPasswordInput).toHaveAttribute("type", "text")
    const generatedPassword = await tempPasswordInput.inputValue()
    expect(generatedPassword.length).toBeGreaterThanOrEqual(8)

    await createDialog.getByRole("button", { name: "Sao chép" }).click()
    await expect(page.getByText("Đã sao chép mật khẩu tạm thời")).toBeVisible({ timeout: 10_000 })

    await createDialog.locator("#teacher-full-name").fill(teacherName)
    await createDialog.locator("#teacher-email").fill(teacherEmail)
    await createDialog.getByRole("button", { name: "Tạo tài khoản", exact: true }).click()
    await expect(page.getByText(`Đã tạo tài khoản giáo viên ${teacherName}`)).toBeVisible({
      timeout: 15_000,
    })

    // Tìm giáo viên vừa tạo trong bảng
    await page.getByLabel("Tìm theo tên hoặc email").fill(teacherEmail)
    const teacherRow = page.getByTestId("users-table").locator("tr", { hasText: teacherEmail })
    await expect(teacherRow).toBeVisible({ timeout: 15_000 })

    // 5. Đặt lại mật khẩu (ResetPasswordDialog)
    await teacherRow.getByRole("button", { name: `Thao tác với ${teacherName}` }).click()
    await page.getByRole("menuitem", { name: "Đặt lại mật khẩu" }).click()
    const resetDialog = page.getByRole("dialog")
    await expect(resetDialog.getByRole("heading", { name: "Đặt lại mật khẩu" })).toBeVisible()
    await resetDialog.locator("#reset-new-password").fill("NewTeacher@123")
    await resetDialog.getByRole("button", { name: "Xác nhận đặt lại" }).click()
    await expect(page.getByText(`Đã đặt lại mật khẩu cho ${teacherName}`)).toBeVisible({
      timeout: 15_000,
    })

    // 6. Đăng xuất mọi thiết bị (RevokeSessionsDialog)
    await teacherRow.getByRole("button", { name: `Thao tác với ${teacherName}` }).click()
    await page.getByRole("menuitem", { name: "Đăng xuất mọi thiết bị" }).click()
    const revokeDialog = page.getByRole("alertdialog")
    await expect(revokeDialog.getByText("Đăng xuất mọi thiết bị?")).toBeVisible()
    await revokeDialog.getByTestId("confirm-revoke-sessions-btn").click()
    await expect(
      page.getByText(/Đã đăng xuất.*mọi thiết bị|thu hồi toàn bộ phiên/i).first()
    ).toBeVisible({ timeout: 15_000 })

    // 7. Khoá & Kích hoạt lại tài khoản
    await teacherRow.getByRole("button", { name: `Thao tác với ${teacherName}` }).click()
    await page.getByRole("menuitem", { name: "Khoá tài khoản" }).click()
    const suspendDialog = page.getByRole("alertdialog")
    await expect(suspendDialog.getByText("Khoá tài khoản?")).toBeVisible()
    await suspendDialog.getByRole("button", { name: "Khoá tài khoản" }).click()
    await expect(page.getByText(`Đã khoá tài khoản ${teacherName}`)).toBeVisible({
      timeout: 15_000,
    })

    await teacherRow.getByRole("button", { name: `Thao tác với ${teacherName}` }).click()
    await page.getByRole("menuitem", { name: "Kích hoạt lại" }).click()
    await expect(page.getByText(`Đã kích hoạt lại ${teacherName}`)).toBeVisible({
      timeout: 15_000,
    })

    // 8. Xoá tài khoản (DeleteUserAlertDialog)
    await teacherRow.getByRole("button", { name: `Thao tác với ${teacherName}` }).click()
    await page.getByRole("menuitem", { name: "Xoá tài khoản" }).click()
    const deleteDialog = page.getByRole("alertdialog")
    await expect(deleteDialog.getByText("Xoá vĩnh viễn tài khoản?")).toBeVisible()
    await deleteDialog.getByRole("button", { name: "Xoá tài khoản" }).click()
    await expect(page.getByText(`Đã xoá tài khoản ${teacherName}`)).toBeVisible({
      timeout: 15_000,
    })
    await expect(teacherRow).toHaveCount(0)

    // 9. Chuyển sang Không gian Giáo viên bằng phiên Teacher riêng & kiểm tra TeacherSidebar isolation
    const teacherContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const teacherPage = await teacherContext.newPage()
    const teacherMonitor = attachPageMonitors(teacherPage)
    await loginAs(teacherPage, "teacher")
    await teacherPage.goto("/teacher")
    await teacherPage.waitForURL(/\/teacher$/, { timeout: 20_000 })

    const teacherSidebar = teacherPage.locator("aside")
    const teacherNav = teacherSidebar.getByRole("navigation", { name: "Điều hướng giáo viên" })
    await expect(teacherNav).toBeVisible({ timeout: 15_000 })
    await expect(teacherNav.getByRole("link", { name: /Đề thi & Bộ đề/ })).toBeVisible()
    await expect(teacherNav.getByRole("link", { name: /Ngân hàng & Kho tệp/ })).toBeVisible()
    await expect(teacherSidebar.getByRole("link", { name: /Tổng quan hệ thống/ })).toHaveCount(0)
    await expect(teacherSidebar.getByRole("link", { name: /Quản lý người dùng/ })).toHaveCount(0)
    await assertSingleWorkspaceHeader(teacherPage, "/teacher")
    await teacherPage.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined)
    await assertNoHorizontalOverflow(teacherPage, "/teacher [1440x900]")

    // /teacher/analytics ở cả 1440x900 & 390x844
    await assertResponsiveAtBothViewports(teacherPage, "/teacher/analytics", async () => {
      await expect(teacherPage.getByRole("heading", { name: "Phân tích kết quả" })).toBeVisible({
        timeout: 20_000,
      })
      await assertSingleWorkspaceHeader(teacherPage, "/teacher/analytics")
    })
    teacherMonitor.assertClean()
    await teacherContext.close()

    // 3 route Admin (/admin, /admin/users, /admin/monitoring) ở cả 1440x900 & 390x844
    await assertResponsiveAtBothViewports(page, "/admin", async () => {
      await expect(page.getByRole("heading", { name: "Tổng quan hệ thống" })).toBeVisible({
        timeout: 20_000,
      })
      await assertSingleWorkspaceHeader(page, "/admin")
    })
    await assertResponsiveAtBothViewports(page, "/admin/users", async () => {
      await expect(page.getByRole("heading", { name: "Quản lý người dùng" })).toBeVisible({
        timeout: 20_000,
      })
      await assertSingleWorkspaceHeader(page, "/admin/users")
    })
    await assertResponsiveAtBothViewports(page, "/admin/monitoring", async () => {
      await expect(
        page.getByRole("heading", { name: "Giám sát & Chống gian lận" })
      ).toBeVisible({
        timeout: 20_000,
      })
      await assertSingleWorkspaceHeader(page, "/admin/monitoring")
    })

    // Kiểm tra đăng nhập lại bằng học viên vừa duyệt ở context sạch
    const approvedContext = await browser.newContext({ viewport: MOBILE_VIEWPORT })
    const approvedPage = await approvedContext.newPage()
    const approvedMonitor = attachPageMonitors(approvedPage)
    await approvedPage.goto("/login")
    await approvedPage.getByLabel("Email").fill(pendingApproveEmail)
    await approvedPage.getByLabel("Mật khẩu").fill("Student@123")
    await approvedPage.getByRole("button", { name: "Đăng nhập" }).click()
    await approvedPage.waitForURL(/\/student$/, { timeout: 20_000 })
    await assertNoHorizontalOverflow(approvedPage, "/student [390x844]")
    approvedMonitor.assertClean()
    await approvedContext.close()

    monitor.assertClean()
  })

  test("/admin/monitoring → 3 làn triage, Nhật ký phiên thi, thu hồi phiên live & lưu kết luận xử lý", async ({
    browser,
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    // 1. Tạo scenario thật với học sinh mới đăng ký/đã duyệt & bài thi Writing mock
    const scenario = await createScenario(request, {
      titlePrefix: "E2E AdminMonitoring",
      sections: [
        {
          skill: "writing",
          part: 1,
          title: "Writing Task 1",
          instructions: "Write a short response.",
          questions: [
            {
              skill: "writing",
              type: "writing_task_1",
              part: 1,
              prompt: "Admin monitoring anti-cheat prompt",
              acceptedAnswers: [],
            },
          ],
        },
      ],
    })

    // 2. Học sinh đăng nhập qua /login UI ở context riêng, vào phòng thi & phát tín hiệu TAB_SWITCH + PASTE Writing
    const studentContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
    const studentPage = await studentContext.newPage()
    const studentMonitor = attachPageMonitors(studentPage)
    await disableFullscreenGate(studentPage)
    await installVisibilityProbe(studentPage)

    await studentPage.goto("/login")
    await studentPage.getByLabel("Email").fill(scenario.student.user.email)
    await studentPage.getByLabel("Mật khẩu").fill("Student@123")
    await studentPage.getByRole("button", { name: "Đăng nhập" }).click()
    await studentPage.waitForURL(/\/student$/, { timeout: 20_000 })

    const attemptId = await startAttemptFromLobby(studentPage, scenario.assignmentId)

    const firstEventPromise = studentPage.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await triggerVisibilityChange(studentPage, true)
    await expect(studentPage.getByText("Đã ghi nhận bạn rời phòng thi")).toBeVisible()
    await firstEventPromise

    // Thêm 1 lần TAB_SWITCH (>1s) + 1 lần PASTE Writing (35đ + 8đ = 43đ, mức Trung bình 30–69)
    await studentPage.waitForTimeout(1200)
    const secondEventPromise = studentPage.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await triggerVisibilityChange(studentPage, true)
    await secondEventPromise

    const pasteEventPromise = studentPage.waitForResponse(
      (res) => res.url().includes("/api/anti-cheat/events") && res.request().method() === "POST"
    )
    await dispatchPaste(studentPage, "textarea", "Pasted essay text for admin monitoring triage")
    await pasteEventPromise

    // 3. Admin vào /admin/monitoring khi phiên đang in_progress để kiểm tra 3 làn triage & thu hồi phiên live
    await loginAs(page, "admin")
    await page.goto("/admin/monitoring")
    await expect(
      page.getByRole("heading", { name: "Giám sát & Chống gian lận" })
    ).toBeVisible({ timeout: 20_000 })
    await assertSingleWorkspaceHeader(page, "/admin/monitoring")

    const lanesNav = page.getByRole("navigation", { name: "Làn rà soát" })
    await expect(lanesNav).toBeVisible()
    await expect(lanesNav.getByRole("button", { name: /Cần xử lý/ })).toBeVisible()
    await expect(lanesNav.getByRole("button", { name: /^Cao/ })).toBeVisible()
    await expect(lanesNav.getByRole("button", { name: /^Trung bình/ })).toBeVisible()
    await expect(lanesNav.getByRole("button", { name: /^Nhiễu thấp/ })).toBeVisible()
    await expect(lanesNav.getByRole("button", { name: /^Đã xử lý/ })).toBeVisible()

    const filterBar = page.getByTestId("monitoring-filter-bar")
    await expect(filterBar).toBeVisible()
    const monitoringTable = page.getByTestId("monitoring-table")
    await expect(monitoringTable).toBeVisible({ timeout: 20_000 })

    const searchInput = page.getByLabel("Tìm học sinh hoặc tên đề thi")
    await searchInput.fill(scenario.student.user.fullName)

    const attemptItem = monitoringTable.locator("li", {
      hasText: scenario.student.user.fullName,
    })
    await expect(attemptItem).toBeVisible({ timeout: 15_000 })
    await expect(attemptItem.getByText(/Trung bình · \d+\/100/)).toBeVisible()
    await expect(attemptItem.getByText(/Dán văn bản dài hoặc Writing/)).toBeVisible()
    await expect(attemptItem.getByText(/Rời tab hoặc mất tiêu điểm/)).toBeVisible()

    // Kiểm tra lọc theo mức độ: 43 điểm thuộc Trung bình (30–69), không thuộc Cao (70–100)
    await page.getByTestId("monitoring-severity-select").click()
    await page.getByRole("option", { name: "Cao (70–100)" }).click()
    await expect(attemptItem).toHaveCount(0)

    await page.getByTestId("monitoring-severity-select").click()
    await page.getByRole("option", { name: "Trung bình (30–69)" }).click()
    await expect(attemptItem).toBeVisible({ timeout: 15_000 })

    await page.getByTestId("monitoring-event-select").click()
    await page.getByRole("option", { name: "Chuyển tab" }).click()
    await expect(attemptItem).toBeVisible()

    // Mở Slide-over MonitoringEventSheet ("Nhật ký phiên thi") cho phiên live
    await attemptItem
      .getByRole("button", { name: `Xem nhật ký phiên thi ${scenario.student.user.fullName}` })
      .click()
    const eventSheet = page.getByTestId("monitoring-event-sheet")
    await expect(eventSheet).toBeVisible({ timeout: 15_000 })
    await expect(
      eventSheet.getByRole("heading", { name: "Nhật ký phiên thi" })
    ).toBeVisible()
    await expect(eventSheet.getByText("Đóng góp điểm rủi ro")).toBeVisible()
    await expect(eventSheet.getByText("Chuyển tab trình duyệt").first()).toBeVisible({
      timeout: 15_000,
    })
    await expect(eventSheet.getByText("Dán nội dung").first()).toBeVisible()
    await expect(eventSheet.getByRole("button", { name: "Nhiễu hợp lệ" })).toBeVisible()
    await expect(eventSheet.getByRole("button", { name: "Gửi cảnh báo" })).toBeVisible()

    // Thu hồi phiên đăng nhập từ Sheet footer
    await eventSheet.getByRole("button", { name: "Thu hồi phiên" }).click()
    const revokeAlert = page.getByRole("alertdialog")
    await expect(
      revokeAlert.getByRole("heading", { name: "Thu hồi phiên đăng nhập?" })
    ).toBeVisible()
    await revokeAlert.getByTestId("confirm-revoke-sessions-btn").click()
    await expect(
      page
        .getByText(/Đã đăng xuất.*mọi thiết bị|Đã thu hồi phiên đăng nhập|thu hồi toàn bộ phiên/i)
        .first()
    ).toBeVisible({ timeout: 15_000 })

    // 4. Phiên cũ của học sinh bị vô hiệu hoá khi gọi API xác thực → đẩy về /login
    await studentPage.goto("/student/profile")
    await studentPage.waitForURL(/\/login\?reason=(token_revoked|session_replaced)/, {
      timeout: 20_000,
    })
    await expect(
      studentPage.getByText(
        /Phiên đăng nhập đã bị thu hồi|Phiên đăng nhập trước đã kết thúc/
      )
    ).toBeVisible()

    // 5. Học sinh đăng nhập lại, nộp bài thi; Admin ghi kết luận "Xác nhận vi phạm" & kiểm tra làn "Đã xử lý"
    await studentPage.goto("/login")
    await studentPage.getByLabel("Email").fill(scenario.student.user.email)
    await studentPage.getByLabel("Mật khẩu").fill("Student@123")
    await studentPage.getByRole("button", { name: "Đăng nhập" }).click()
    await studentPage.waitForURL(/\/student$/, { timeout: 20_000 })
    await studentPage.goto(`/exam/${attemptId}`)
    await submitAttempt(studentPage)

    expect(studentMonitor.serverErrors).toEqual([])
    expect(studentMonitor.pageErrors).toEqual([])
    await studentContext.close()

    await page.keyboard.press("Escape")
    await expect(eventSheet).toHaveCount(0)
    await page.reload()
    await expect(attemptItem).toBeVisible({ timeout: 15_000 })
    await attemptItem
      .getByRole("button", { name: `Xem nhật ký phiên thi ${scenario.student.user.fullName}` })
      .click()
    await expect(eventSheet).toBeVisible({ timeout: 15_000 })
    await expect(eventSheet.getByRole("button", { name: "Xác nhận vi phạm" })).toBeVisible()
    await expect(eventSheet.getByRole("button", { name: "Yêu cầu thi lại" })).toBeVisible()
    await expect(eventSheet.getByRole("button", { name: "Nhiễu hợp lệ" })).toBeVisible()
    await expect(eventSheet.getByRole("button", { name: "Gửi cảnh báo" })).toBeVisible()
    await eventSheet.locator("#monitoring-review-note").fill("Xác minh E2E dán nội dung Writing")
    await eventSheet.getByRole("button", { name: "Xác nhận vi phạm" }).click()
    await expect(
      page.getByText("Đã lưu kết luận: Đã xác nhận vi phạm")
    ).toBeVisible({ timeout: 15_000 })

    await page.keyboard.press("Escape")
    await expect(eventSheet).toHaveCount(0)
    await lanesNav.getByRole("button", { name: /^Đã xử lý/ }).click()
    await expect(attemptItem).toBeVisible({ timeout: 15_000 })
    await expect(attemptItem.getByText("Đã xác nhận vi phạm")).toBeVisible()

    await assertNoHorizontalOverflow(page, "/admin/monitoring [1440x900]")
    monitor.assertClean()
  })
})
