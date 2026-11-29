import { expect, type ConsoleMessage, type Page, type Response } from "@playwright/test"

export const DESKTOP_VIEWPORT = { width: 1440, height: 900 } as const
export const MOBILE_VIEWPORT = { width: 390, height: 844 } as const

export interface PageMonitor {
  consoleErrors: string[]
  pageErrors: string[]
  serverErrors: string[]
  assertClean: () => void
  reset: () => void
  detach: () => void
}

/**
 * Gắn listener theo dõi console.error, pageerror và HTTP 5xx trên một Page.
 */
export function attachPageMonitors(page: Page): PageMonitor {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const serverErrors: string[] = []

  const onConsole = (msg: ConsoleMessage) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text())
    }
  }
  const onPageError = (err: Error) => {
    pageErrors.push(err.message)
  }
  const onResponse = (res: Response) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
    }
  }

  page.on("console", onConsole)
  page.on("pageerror", onPageError)
  page.on("response", onResponse)

  return {
    consoleErrors,
    pageErrors,
    serverErrors,
    assertClean: () => {
      expect(consoleErrors, `Phát hiện console.error: ${consoleErrors.join(" | ")}`).toEqual([])
      expect(pageErrors, `Phát hiện pageerror: ${pageErrors.join(" | ")}`).toEqual([])
      expect(serverErrors, `Phát hiện HTTP 5xx: ${serverErrors.join(" | ")}`).toEqual([])
    },
    reset: () => {
      consoleErrors.length = 0
      pageErrors.length = 0
      serverErrors.length = 0
    },
    detach: () => {
      page.off("console", onConsole)
      page.off("pageerror", onPageError)
      page.off("response", onResponse)
    },
  }
}

/**
 * Đảm bảo không tràn ngang (horizontal overflow) ở viewport hiện tại.
 */
export async function assertNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    metrics.scrollWidth,
    `${label}: tràn ngang (scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

/**
 * Kiểm tra trang ở cả desktop (1440x900) và mobile (390x844) không tràn ngang.
 */
export async function assertResponsiveAtBothViewports(
  page: Page,
  path: string,
  readyCheck?: () => Promise<void>
): Promise<void> {
  await page.setViewportSize(DESKTOP_VIEWPORT)
  await page.goto(path)
  if (readyCheck) await readyCheck()
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined)
  await assertNoHorizontalOverflow(page, `${path} [1440x900]`)

  await page.setViewportSize(MOBILE_VIEWPORT)
  await page.waitForTimeout(200)
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined)
  await assertNoHorizontalOverflow(page, `${path} [390x844]`)

  await page.setViewportSize(DESKTOP_VIEWPORT)
}

/**
 * Đảm bảo ở desktop (1440x900) chỉ có 1 thanh WorkspaceHeader duy nhất (cao <= 56px),
 * không có 2 tầng header chồng lên nhau và MobileTopBar bị ẩn.
 */
export async function assertSingleWorkspaceHeader(page: Page, label = "WorkspaceHeader"): Promise<void> {
  await page.setViewportSize(DESKTOP_VIEWPORT)
  const headers = page.locator('[data-slot="workspace-header"]:visible')
  await expect(headers, `${label}: phải có đúng 1 WorkspaceHeader hiển thị`).toHaveCount(1)
  const box = await headers.first().boundingBox()
  expect(box, `${label}: WorkspaceHeader phải có boundingBox`).not.toBeNull()
  expect(
    box!.height,
    `${label}: WorkspaceHeader cao ${box!.height}px vượt quá 56px`
  ).toBeLessThanOrEqual(56)

  const mobileTopBar = page.locator('[data-slot="mobile-top-bar"]:visible')
  await expect(mobileTopBar, `${label}: MobileTopBar không được hiển thị trên desktop`).toHaveCount(0)
}

/**
 * Kiểm tra các họ font yêu cầu đã load xong qua `document.fonts`.
 */
export async function assertFontsLoaded(
  page: Page,
  families: readonly string[]
): Promise<void> {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.toLowerCase().replace(/[_'"]/g, " "))
  })

  for (const family of families) {
    const target = family.toLowerCase()
    const matched = loaded.some((loadedFamily) => {
      if (target === "google sans") {
        return loadedFamily.includes("google sans") && !loadedFamily.includes("code")
      }
      return loadedFamily.includes(target)
    })
    expect(
      matched,
      `Font "${family}" chưa load; fonts loaded: ${Array.from(new Set(loaded)).join(", ")}`
    ).toBe(true)
  }
}
