import { test, expect } from "@playwright/test"
import { loginAs } from "./helpers"
import { registerStudentViaApi } from "./support/api"
import {
  assertNoHorizontalOverflow,
  assertResponsiveAtBothViewports,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { openAs } from "./support/exam"

// PNG 1x1 hợp lệ (magic bytes 89 50 4E 47 0D 0A 1A 0A)
const VALID_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=",
  "base64"
)

test.describe("Flow 14 — Private SeaweedFS Presign & Responsive/Font Sweep", () => {
  test("upload PNG qua /teacher/media (private bucket), preview presigned 200, raw URL bị từ chối 403, avatar student", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)
    await loginAs(page, "teacher")

    // 1. Tải ảnh PNG lên kho tệp (/teacher/media)
    const mediaFilename = `e2e-private-${Date.now()}.png`
    await page.goto("/teacher/media?type=image")
    await expect(page.getByRole("heading", { name: "Quản lý Kho tệp" })).toBeVisible({
      timeout: 20_000,
    })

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

    await previewDialog.getByRole("button", { name: "Close" }).or(previewDialog.locator("button").first()).press("Escape")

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

  test("landing page (/) và /design-system responsive 1440x900 & 390x844 + Newsreader font", async ({
    page,
  }) => {
    const monitor = attachPageMonitors(page)

    // 1. Landing page (public)
    await assertResponsiveAtBothViewports(page, "/", async () => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 })
    })

    // 2. Design system (authenticated as teacher để pass middleware cả dev lẫn production)
    await loginAs(page, "teacher")
    await assertResponsiveAtBothViewports(page, "/design-system", async () => {
      await expect(
        page.getByRole("heading", { name: /Hệ thống Giao diện Luyện thi IELTS/ })
      ).toBeVisible({ timeout: 20_000 })
    })

    // Kiểm tra Newsreader font đã tải
    const fontsReady = await page.evaluate(async () => {
      await document.fonts.ready
      const families = Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => f.family.toLowerCase())
      return families
    })
    expect(
      fontsReady.some((f) => f.includes("newsreader")),
      `Newsreader chưa load; fonts loaded: ${fontsReady.join(", ")}`
    ).toBe(true)

    await assertNoHorizontalOverflow(page, "/design-system [1440x900]")
    monitor.assertClean()
  })
})
