import { test, expect } from "@playwright/test"
import { disableFullscreenGate } from "./helpers"
import {
  assertNoHorizontalOverflow,
  DESKTOP_VIEWPORT,
  MOBILE_VIEWPORT,
} from "./support/assertions"
import { createScenario } from "./support/scenario"
import { openAs, startAttemptFromLobby } from "./support/exam"

/**
 * Flow 4 (frontend-spec §12.2) — Reading.
 * Hai panel cuộn độc lập; chuyển passage giữ nguyên đáp án; Display Popover
 * (Trắng / Giấy dịu mắt / Tối & cỡ chữ S/M/L không dùng CSS zoom);
 * ExamBottomPalette filter (Tất cả / Chưa làm / Đánh dấu); Mobile 390x844 pane tabs.
 */
test.describe("Flow 4 — Reading hai panel", () => {
  test("chuyển passage giữ nguyên đáp án, Display Popover, filter palette & mobile pane tabs", async ({
    page,
    request,
  }) => {
    const scenario = await createScenario(request, {
      titlePrefix: "E2E Reading",
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "PASSAGE_ONE_CONTENT về lịch sử hình thành bảo tàng.",
          questions: [
            {
              skill: "reading",
              type: "form_completion",
              part: 1,
              prompt: "Passage 1 question",
              acceptedAnswers: ["x"],
            },
          ],
        },
        {
          skill: "reading",
          part: 2,
          title: "Reading Passage 2",
          passageText: "PASSAGE_TWO_CONTENT về nghiên cứu khoa học.",
          questions: [
            {
              skill: "reading",
              type: "form_completion",
              part: 1,
              prompt: "Passage 2 question",
              acceptedAnswers: ["y"],
            },
          ],
        },
      ],
    })

    await page.setViewportSize(DESKTOP_VIEWPORT)
    await disableFullscreenGate(page)
    await openAs(page, scenario.student, "/student")
    await startAttemptFromLobby(page, scenario.assignmentId)

    // Passage 1 được hiển thị mặc định: kiểm tra dạng hai panel (bài đọc + câu hỏi).
    await expect(page.getByText(/PASSAGE_ONE_CONTENT/)).toBeVisible()
    await expect(page.getByText("Passage 1 question")).toBeVisible()

    // Display Popover: kiểm tra Nền đọc (Trắng / Giấy dịu mắt / Tối) & Cỡ chữ S/M/L (0 CSS zoom).
    const overlayRoot = page.locator("[data-exam-overlay-root]")
    await expect(overlayRoot).toHaveClass(/exam-theme-white/)

    await page.getByRole("button", { name: "Hiển thị bài thi" }).click()
    await page.getByRole("radio", { name: "Giấy dịu mắt", exact: true }).click()
    await expect(overlayRoot).toHaveClass(/exam-theme-cream/)

    await page.getByRole("radio", { name: "Tối", exact: true }).click()
    await expect(overlayRoot).toHaveClass(/exam-theme-dark/)

    await page.getByRole("radio", { name: "Trắng", exact: true }).click()
    await expect(overlayRoot).toHaveClass(/exam-theme-white/)

    for (const [label, expectedPx] of [
      ["S", "15px"],
      ["M", "17px"],
      ["L", "19px"],
    ] as const) {
      await page.getByRole("radio", { name: label, exact: true }).click()
      const metrics = await overlayRoot.evaluate((el) => ({
        proseSize: getComputedStyle(el).getPropertyValue("--exam-prose-size").trim(),
        zoom: getComputedStyle(el).zoom,
      }))
      expect(metrics.proseSize).toBe(expectedPx)
      expect(["1", "normal", ""]).toContain(metrics.zoom)
    }
    await page.keyboard.press("Escape")

    // Trả lời ở Passage 1.
    await page.getByPlaceholder("Nhập câu trả lời...").fill("answer-one")

    // Kiểm tra bộ lọc ExamBottomPalette: Tất cả | Chưa làm | Đánh dấu.
    const filterGroup = page.getByRole("radiogroup", { name: "Lọc câu hỏi" })
    await filterGroup.getByRole("radio", { name: "Chưa làm", exact: true }).click()
    await expect(page.locator("footer").getByRole("button", { name: "1", exact: true })).toHaveCount(0)
    await expect(page.locator("footer").getByRole("button", { name: "2", exact: true })).toBeVisible()

    await filterGroup.getByRole("radio", { name: "Đánh dấu", exact: true }).click()
    await expect(page.getByText("Không có câu phù hợp")).toBeVisible()

    await filterGroup.getByRole("radio", { name: "Tất cả", exact: true }).click()

    // Chuyển sang Passage 2 bằng palette câu hỏi số 2.
    await page.getByRole("button", { name: "2", exact: true }).click()
    await expect(page.getByText(/PASSAGE_TWO_CONTENT/)).toBeVisible()
    await expect(page.getByText("Passage 2 question")).toBeVisible()
    await page.getByPlaceholder("Nhập câu trả lời...").fill("answer-two")

    // Quay lại Passage 1 → đáp án cũ còn nguyên.
    await page.getByRole("button", { name: "1", exact: true }).click()
    await expect(page.getByText(/PASSAGE_ONE_CONTENT/)).toBeVisible()
    await expect(page.getByPlaceholder("Nhập câu trả lời...")).toHaveValue("answer-one")

    // Quay lại Passage 2 → đáp án cũng còn nguyên.
    await page.getByRole("button", { name: "2", exact: true }).click()
    await expect(page.getByPlaceholder("Nhập câu trả lời...")).toHaveValue("answer-two")

    // Mobile 390x844: kiểm tra tab chuyển khung Bài đọc | Câu hỏi & không tràn ngang.
    await page.setViewportSize(MOBILE_VIEWPORT)
    const mobileTabs = page.getByRole("radiogroup", { name: "Chuyển khung Reading" })
    await expect(mobileTabs).toBeVisible()
    await mobileTabs.getByRole("radio", { name: "Bài đọc", exact: true }).click()
    await expect(page.getByText(/PASSAGE_TWO_CONTENT/)).toBeVisible()
    await assertNoHorizontalOverflow(page, "/exam/[id] Reading mobile left [390x844]")

    await mobileTabs.getByRole("radio", { name: "Câu hỏi", exact: true }).click()
    await expect(page.getByText("Passage 2 question")).toBeVisible()
    await assertNoHorizontalOverflow(page, "/exam/[id] Reading mobile right [390x844]")
  })
})
