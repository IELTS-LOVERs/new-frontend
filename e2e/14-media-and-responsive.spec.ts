import { test, expect } from "@playwright/test"
import { loginAs } from "./helpers"
import { registerStudentViaApi } from "./support/api"
import {
  assertFontsLoaded,
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  assertSingleWorkspaceHeader,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
  MOBILE_VIEWPORT,
} from "./support/assertions"
import { openAs } from "./support/exam"

// PNG 1x1 hợp lệ (magic bytes 89 50 4E 47 0D 0A 1A 0A)
const VALID_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=",
  "base64"
)

test.describe("Flow 14 — Private SeaweedFS Presign, Shell ⌘K & Responsive/Font Sweep", () => {
  test("Ảnh nghiệm thu Product Intelligence ở ba kích thước và giao diện", async ({ browser }, testInfo) => {
    test.setTimeout(180_000)

    const surfaces = [
      { name: "landing", paths: ["/"] },
      { name: "student", paths: ["/student", "/student/progress", "/student/practice"] },
      { name: "teacher", paths: ["/teacher", "/teacher/analytics", "/teacher/materials/exams"] },
      { name: "admin", paths: ["/admin", "/admin/users", "/admin/monitoring"] },
    ] as const
    const viewports = [
      { name: "desktop-light", size: DESKTOP_VIEWPORT, theme: "light" },
      { name: "desktop-dark", size: DESKTOP_VIEWPORT, theme: "dark" },
      { name: "mobile-light", size: MOBILE_VIEWPORT, theme: "light" },
    ] as const

    for (const surface of surfaces) {
      const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL })
      try {
        const page = await context.newPage()
        const monitor = attachPageMonitors(page)
        if (surface.name !== "landing") await loginAs(page, surface.name)

        for (const { name, size, theme } of viewports) {
          await page.setViewportSize(size)
          await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
          for (const path of surface.paths) {
            await page.goto(path)
            await expect(page.getByRole("main").first()).toBeVisible()
            await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined)
            await page.evaluate(() => document.fonts.ready)
            if (theme === "dark") await expect(page.locator("html")).toHaveClass(/\bdark\b/)
            else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/)
            await assertNoHorizontalOverflow(page, `${path} ${name}`)
            const label = path === "/" ? "landing" : path.slice(1).replaceAll("/", "-")
            await page.screenshot({ path: testInfo.outputPath(`${label}-${name}.png`), animations: "disabled" })
          }
        }
        monitor.assertClean()
      } finally {
        await context.close()
      }
    }
  })

  test("upload PNG qua /teacher/media → /teacher/materials/bank?tab=media (private bucket), preview presigned 200, raw 403, avatar student", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")

    // 1. Tải ảnh PNG lên kho tệp (/teacher/media?type=image redirect sang /teacher/materials/bank?type=image&tab=media)
    const mediaFilename = `e2e-private-${Date.now()}.png`
    await page.goto("/teacher/media?type=image")
    await expect(page).toHaveURL(/\/teacher\/materials\/bank\?.*type=image.*tab=media|tab=media.*type=image/, {
      timeout: 20_000,
    })
    await expect(page.getByRole("heading", { name: "Ngân hàng & Kho tệp" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByRole("tab", { name: /Kho âm thanh & ảnh/ })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: mediaFilename,
      mimeType: "image/png",
      buffer: VALID_PNG_BUFFER,
    })

    await expect(page.getByText(`Đã tải lên tệp ${mediaFilename}`)).toBeVisible({
      timeout: 25_000,
    })
    const row = page.locator("tr", { hasText: mediaFilename }).first()
    await expect(row).toBeVisible({ timeout: 15_000 })

    // 2. Mở Preview dialog → xác nhận ảnh load qua presigned GET URL
    await row.getByRole("button").first().click()
    const previewDialog = page.getByRole("dialog")
    await expect(previewDialog.getByText(mediaFilename)).toBeVisible({ timeout: 10_000 })

    const previewImg = previewDialog.locator("img")
    await expect(previewImg).toBeVisible({ timeout: 15_000 })
    const previewSrc = await previewImg.getAttribute("src")
    expect(previewSrc).toBeTruthy()
    expect(previewSrc).toContain("X-Amz-Signature")

    // Kiểm tra ảnh thực sự render trong Chromium (complete && naturalWidth > 0)
    await expect
      .poll(
        async () =>
          previewImg.evaluate((el) => {
            const img = el as HTMLImageElement
            return img.complete && img.naturalWidth > 0
          }),
        { timeout: 15_000, message: "Ảnh presigned phải load thành công trong Chromium" }
      )
      .toBe(true)

    // Kiểm tra GET trực tiếp tới presigned URL trả 200, còn raw bucket URL (không chữ ký) bị 403
    const signedRes = await request.get(previewSrc!)
    expect(signedRes.status()).toBe(200)

    const rawUrl = new URL(previewSrc!)
    rawUrl.search = ""
    const rawRes = await request.get(rawUrl.toString())
    expect(rawRes.status()).toBe(403)

    await previewDialog.getByRole("button", { name: "Đóng" }).click()
    await expect(previewDialog).toBeHidden({ timeout: 5_000 })

    // 3. Kiểm tra upload avatar ở /student/profile với SeaweedFS private
    const student = await registerStudentViaApi(
      request,
      `avatar-${Date.now()}@e2e.test`,
      "Student@123",
      "Avatar E2E Student"
    )
    await openAs(page, student, "/student/profile")
    await expect(page.getByRole("heading", { name: "Hồ sơ của tôi" })).toBeVisible({
      timeout: 20_000,
    })

    const avatarInput = page.locator('input[type="file"][accept*="image"]')
    await avatarInput.setInputFiles({
      name: "e2e-avatar.png",
      mimeType: "image/png",
      buffer: VALID_PNG_BUFFER,
    })
    await expect(page.getByText("Đã cập nhật ảnh đại diện")).toBeVisible({ timeout: 25_000 })

    const avatarImg = page.locator("main img").first()
    await expect(avatarImg).toBeVisible({ timeout: 15_000 })
    await expect
      .poll(
        async () =>
          avatarImg.evaluate((el) => {
            const img = el as HTMLImageElement
            return img.complete && img.naturalWidth > 0
          }),
        { timeout: 15_000, message: "Avatar presigned phải load thành công" }
      )
      .toBe(true)

    monitor.assertClean()
  })

  test("LandingHero simulator, CommandPalette (⌘K) Light/Dark, MobileTopBar, Fonts & zero-overflow sweep", async ({
    page,
  }) => {
    const monitor = attachPageMonitors(page)

    // 1. Landing page (/) & interactive LandingHero simulator
    await assertResponsiveAtBothViewports(page, "/", async () => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 })
    })

    const simulator = page.locator('[data-ui="hero-exam-preview"]')
    await expect(simulator).toBeVisible()
    await simulator.getByRole("button", { name: "Câu 4" }).click()
    await simulator.getByRole("radio", { name: "NOT GIVEN", exact: true }).click()
    await expect(simulator.getByText("Đã chọn: NOT GIVEN")).toBeVisible()

    await simulator.getByRole("tab", { name: "Writing", exact: true }).click()
    const landingWritingInput = simulator.locator("#landing-writing-input")
    await expect(landingWritingInput).toBeVisible()
    await landingWritingInput.fill("One two three four")
    await expect(simulator.getByTestId("landing-word-count")).toHaveText("4 / 250 từ")

    // 2. Design system (/design-system) + xác nhận cả 3 họ font (Google Sans, Google Sans Code, Newsreader)
    await loginAs(page, "teacher")
    await assertResponsiveAtBothViewports(page, "/design-system", async () => {
      await expect(
        page.getByRole("heading", { name: /Hệ thống Giao diện Luyện thi IELTS/ })
      ).toBeVisible({ timeout: 20_000 })
    })
    await assertFontsLoaded(page, ["Google Sans", "Google Sans Code", "Newsreader"])

    // 3. CommandPalette (Ctrl+K) + chuyển Dark Mode & Light Mode + Single WorkspaceHeader + MobileTopBar
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await page.goto("/teacher/materials/exams")
    await assertSingleWorkspaceHeader(page, "/teacher/materials/exams")

    // Mở CommandPalette bằng Ctrl+K và bật Dark mode
    await page.keyboard.press("Control+k")
    const cmdDialog = page.getByRole("dialog")
    await expect(cmdDialog).toBeVisible({ timeout: 10_000 })
    await cmdDialog
      .getByPlaceholder("Tìm trang, lớp, đề thi hoặc hành động...")
      .fill("Chuyển giao diện")
    await cmdDialog.getByText("Chuyển giao diện Sáng / Tối").click()
    await expect(page.locator("html")).toHaveClass(/\bdark\b/, { timeout: 10_000 })

    // Quét responsive ở Dark Mode trên các route chính
    const sweepRoutes: Array<{ path: string; heading: RegExp }> = [
      { path: "/teacher/materials/exams", heading: /Đề thi & Bộ đề/ },
      { path: "/teacher/materials/bank", heading: /Ngân hàng & Kho tệp/ },
      { path: "/teacher/submissions", heading: /Bài nộp & Chấm điểm/ },
      { path: "/design-system", heading: /Hệ thống Giao diện Luyện thi IELTS/ },
      { path: "/", heading: /Luyện IELTS thực chất hơn/ },
    ]
    for (const r of sweepRoutes) {
      await assertResponsiveAtBothViewports(page, r.path, async () => {
        await expect(page.getByRole("heading", { name: r.heading }).first()).toBeVisible({
          timeout: 20_000,
        })
      })
    }

    // Kiểm tra MobileTopBar mở drawer ở 390x844
    await page.goto("/teacher/materials/exams")
    await page.setViewportSize(MOBILE_VIEWPORT)
    const mobileTopBar = page.locator('[data-slot="mobile-top-bar"]')
    await expect(mobileTopBar).toBeVisible()
    await mobileTopBar.getByRole("button", { name: "Mở menu điều hướng" }).click()
    const mobileDrawer = page.getByRole("dialog")
    await expect(mobileDrawer.getByRole("link", { name: "Đề thi & Bộ đề" })).toBeVisible()
    await expect(mobileDrawer.getByRole("link", { name: "Ngân hàng & Kho tệp" })).toBeVisible()
    await page.keyboard.press("Escape")
    await assertNoHorizontalOverflow(page, "/teacher/materials/exams [390x844 dark]")

    // Trả về Light Mode qua Ctrl+K để xác nhận toggle hai chiều
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await page.keyboard.press("Control+k")
    await expect(page.getByRole("dialog")).toBeVisible()
    await page
      .getByRole("dialog")
      .getByPlaceholder("Tìm trang, lớp, đề thi hoặc hành động...")
      .fill("Chuyển giao diện")
    await page.getByRole("dialog").getByText("Chuyển giao diện Sáng / Tối").click()
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/, { timeout: 10_000 })

    monitor.assertClean()
  })
})
