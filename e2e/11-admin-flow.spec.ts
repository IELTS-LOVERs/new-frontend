import { test, expect } from "@playwright/test"
import { ACCOUNTS } from "./helpers"
import {
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
  MOBILE_VIEWPORT,
} from "./support/assertions"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Flow 11 — Admin Lifecycle & Oversight", () => {
  test("login → pending approve/reject → create teacher → reset password → revoke sessions → delete → teacher oversight", async ({
    browser,
    page,
  }) => {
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

    // 2. Đăng nhập Admin qua /login UI → /admin Overview
    await page.goto("/login")
    await page.getByLabel("Email").fill(ACCOUNTS.admin.email)
    await page.getByLabel("Mật khẩu").fill(ACCOUNTS.admin.password)
    await page.getByRole("button", { name: "Đăng nhập" }).click()
    await page.waitForURL(/\/admin$/, { timeout: 20_000 })

    await expect(page.getByRole("heading", { name: "Tổng quan hệ thống" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByText(pendingApproveName).first()).toBeVisible({ timeout: 20_000 })
    await assertNoHorizontalOverflow(page, "/admin [1440x900]")

    // 3. Mở /admin/users?status=pending: duyệt 1, từ chối 1 qua UI
    await page.goto("/admin/users?status=pending")
    await expect(page.getByRole("heading", { name: "Quản lý người dùng" })).toBeVisible({
      timeout: 20_000,
    })

    const approveRow = page.locator("tr", { hasText: pendingApproveEmail })
    await expect(approveRow).toBeVisible({ timeout: 15_000 })
    await approveRow.getByRole("button", { name: /^(Duyệt|Free)$/ }).click()
    await expect(page.getByText(new RegExp(`Đã duyệt.*${pendingApproveName}`))).toBeVisible({
      timeout: 15_000,
    })

    const rejectRow = page.locator("tr", { hasText: pendingRejectEmail })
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
    await page.getByRole("button", { name: "Tạo tài khoản giáo viên" }).click()
    const createDialog = page.getByRole("dialog")
    await expect(createDialog.getByRole("heading", { name: "Tạo tài khoản giáo viên" })).toBeVisible()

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
    await page.getByPlaceholder(/Tìm theo tên|Tìm kiếm/i).fill(teacherEmail)
    const teacherRow = page.locator("tr", { hasText: teacherEmail })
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
    await revokeDialog.getByRole("button", { name: "Đăng xuất mọi thiết bị" }).click()
    await expect(
      page.getByText(/Đã đăng xuất người dùng khỏi mọi thiết bị|thu hồi toàn bộ phiên/i).first()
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

    // 9. Điều hướng trang giám sát Teacher (/teacher, /teacher/analytics) với menu Admin vẫn truy cập được
    await page.goto("/teacher")
    await expect(page.getByRole("link", { name: "Tổng quan hệ thống" }).first()).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByRole("link", { name: "Người dùng" }).first()).toBeVisible()
    await page.waitForLoadState("networkidle")
    await assertNoHorizontalOverflow(page, "/teacher [1440x900]")

    await assertResponsiveAtBothViewports(page, "/teacher/analytics", async () => {
      await expect(page.getByRole("heading", { name: "Thống kê chuyên sâu" })).toBeVisible({
        timeout: 20_000,
      })
    })
    await assertResponsiveAtBothViewports(page, "/admin", async () => {
      await expect(page.getByRole("heading", { name: "Tổng quan hệ thống" })).toBeVisible({
        timeout: 20_000,
      })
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
})
