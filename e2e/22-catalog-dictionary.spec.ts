import { expect, test } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import {
  apiPatch,
  apiPost,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import {
  assertNoHorizontalOverflow,
  attachPageMonitors,
  DESKTOP_VIEWPORT,
} from "./support/assertions"
import { openAs, startAttemptFromLobby, waitForExamEngine } from "./support/exam"
import { createScenario } from "./support/scenario"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

test.describe("Phase 4 E2E — Catalog Multi-Filter & Inline Dictionary", () => {
  test("lọc Matching Headings → Lịch sử theo đề → bôi đen trong Reading practice → Tra nghĩa → Lưu từ; mock không có Tra nghĩa", async ({
    page,
    request,
  }) => {
    const monitor = attachPageMonitors(page)
    await page.setViewportSize(DESKTOP_VIEWPORT)

    const teacher = await loginViaApi(
      request,
      ACCOUNTS.teacher.email,
      ACCOUNTS.teacher.password
    )
    const suffix = uid("catdict")
    const examTitle = `E2E Matching Headings ${suffix}`

    const practiceExam = await apiPost<{ id: string }>(
      request,
      "/api/exams",
      teacher.token,
      {
        title: examTitle,
        description: "Đề Reading Matching Headings kiểm thử lọc & từ điển inline.",
        kind: "practice",
        scoringMode: "raw",
        durationMinutes: 25,
        topicTags: ["environment"],
        sections: [
          {
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            instructions: "Choose the correct heading for each paragraph.",
            passageText:
              "Green microforests mitigate urban heat islands rapidly in dense neighborhoods.",
            mediaIds: [],
            questionGroups: [
              {
                groupType: "matching_headings",
                instructions: "Match headings",
                config: {
                  headings: [
                    { id: "i", text: "Cooling effect of dense urban trees" },
                    { id: "ii", text: "Industrial zoning changes" },
                  ],
                },
                questions: [
                  {
                    questionNumber: 1,
                    prompt: "Paragraph A",
                    acceptedAnswers: ["i"],
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      }
    )

    await apiPatch(request, `/api/exams/${practiceExam.id}/publish`, teacher.token)

    // Mock exam scenario to confirm "Tra nghĩa" is hidden in mock attempts
    const mockScenario = await createScenario(request, {
      titlePrefix: `E2E Mock Dict Guard ${suffix}`,
      kind: "mock",
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Mock Passage 1",
          passageText: "Solar energy improves grid stability across regions.",
          questions: [
            {
              skill: "reading",
              type: "short_answer",
              part: 1,
              prompt: "What improves grid stability?",
              acceptedAnswers: ["solar energy"],
            },
          ],
        },
      ],
    })

    const student = await registerStudentViaApi(
      request,
      `${suffix}@e2e.test`,
      "Student@123",
      `Catalog Dict ${suffix}`,
      { tier: "premium" }
    )

    await disableFullscreenGate(page)
    await openAs(page, student, "/student/practice")

    // 1. Multi-filter by Matching Headings
    const typeFilterBtn = page.getByRole("button", { name: "Dạng câu hỏi" })
    await expect(typeFilterBtn).toBeVisible({ timeout: 20_000 })
    await typeFilterBtn.click()
    const typePopover = page.locator('[data-slot="popover-content"]')
    await expect(typePopover).toBeVisible({ timeout: 10_000 })
    await typePopover.getByRole("option", { name: /Matching Headings/i }).click()
    await page.keyboard.press("Escape")

    await expect(page).toHaveURL(/types=matching_headings/, { timeout: 15_000 })

    const targetCard = page
      .locator('[data-slot="practice-card"]')
      .filter({ hasText: examTitle })
      .first()
    await expect(targetCard).toBeVisible({ timeout: 20_000 })
    await expect(targetCard.getByText(/lượt làm/i)).toBeVisible()

    // Open per-exam History Drawer
    await targetCard.getByRole("button", { name: "Lịch sử" }).click()
    await expect(
      page.locator('[data-slot="sheet-content"]').getByText(examTitle)
    ).toBeVisible({ timeout: 10_000 })
    await page.keyboard.press("Escape")

    // 2. Open practice Reading exam & trigger inline dictionary
    await page.route("**/api/dictionary/lookup*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            found: true,
            query: "mitigate",
            headword: "mitigate",
            dir: "en-vi",
            ipa: { uk: "/ˈmɪt.ɪ.ɡeɪt/" },
            audioUrl: null,
            senses: [
              {
                pos: "verb",
                meaningVi: "làm giảm nhẹ, xoa dịu",
                meaningEn: "make less severe or painful",
                examples: ["Microforests mitigate urban heat."],
              },
            ],
            synonyms: ["alleviate"],
            source: "free_dictionary_api",
            attribution: "Nguồn: Wiktionary (Free Dictionary API) · CC BY-SA 3.0",
          },
        }),
      })
    })

    await page.goto(`/exam/start/practice/${practiceExam.id}`)
    await page.getByRole("button", { name: "Bắt đầu luyện tập" }).click()
    await waitForExamEngine(page)

    const passageTarget = page.locator('[data-hl-target="passage"]').first()
    await expect(passageTarget).toBeVisible({ timeout: 15_000 })

    await passageTarget.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let node: Text | null = null
      while (walker.nextNode()) {
        const current = walker.currentNode as Text
        if (current.textContent?.includes("mitigate")) {
          node = current
          break
        }
      }
      if (!node || !node.textContent) {
        throw new Error("Không tìm thấy từ mitigate trong passage")
      }
      const start = node.textContent.indexOf("mitigate")
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, start + "mitigate".length)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
    })

    const hlPopover = page.locator("[data-hl-popover]")
    await expect(hlPopover).toBeVisible({ timeout: 10_000 })
    const lookupBtn = hlPopover.getByRole("button", { name: /Tra nghĩa/i })
    await expect(lookupBtn).toBeVisible()
    await lookupBtn.click()

    const dictPopup = page.locator("[data-dict-popup]")
    await expect(dictPopup).toBeVisible({ timeout: 10_000 })
    await expect(dictPopup.getByText("làm giảm nhẹ, xoa dịu")).toBeVisible()
    await expect(dictPopup.getByText(/Wiktionary/i)).toBeVisible()

    // Save word to personal vocabulary (real POST /api/vocabulary)
    await dictPopup.getByRole("button", { name: /Lưu từ mitigate/i }).click()
    await expect(
      dictPopup.getByRole("button", { name: /Đã lưu mitigate/i })
    ).toBeVisible({ timeout: 10_000 })

    await assertNoHorizontalOverflow(page, "practice-reading-dictionary")

    // 3. Verify mock Reading exam does NOT expose "Tra nghĩa"
    await openAs(page, mockScenario.student, "/student")
    await startAttemptFromLobby(page, mockScenario.assignmentId)

    const mockPassage = page.locator('[data-hl-target="passage"]').first()
    await expect(mockPassage).toBeVisible({ timeout: 15_000 })
    await mockPassage.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let node: Text | null = null
      while (walker.nextNode()) {
        const current = walker.currentNode as Text
        if (current.textContent?.includes("Solar")) {
          node = current
          break
        }
      }
      if (!node || !node.textContent) {
        throw new Error("Không tìm thấy từ Solar trong mock passage")
      }
      const start = node.textContent.indexOf("Solar")
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, start + "Solar".length)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
    })

    const mockPopover = page.locator("[data-hl-popover]")
    await expect(mockPopover).toBeVisible({ timeout: 10_000 })
    await expect(
      mockPopover.getByRole("button", { name: /Đánh dấu/i })
    ).toBeVisible()
    await expect(
      mockPopover.getByRole("button", { name: /Tra nghĩa/i })
    ).toHaveCount(0)

    monitor.assertClean()
  })
})
