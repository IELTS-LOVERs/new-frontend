import { test, expect } from "@playwright/test"
import { ACCOUNTS, disableFullscreenGate } from "./helpers"
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  loginViaApi,
  registerStudentViaApi,
} from "./support/api"
import { attachPageMonitors, DESKTOP_VIEWPORT } from "./support/assertions"
import { openAs, startAttemptFromLobby, submitAttempt } from "./support/exam"

let seq = 0
function uid(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

const SAMPLE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII="

async function uploadTestPng(
  request: Parameters<typeof apiPost>[0],
  token: string,
  filename: string
): Promise<string> {
  const pngBytes = Buffer.from(SAMPLE_PNG_BASE64, "base64")
  const presign = await apiPost<{ mediaId: string; uploadUrl: string }>(
    request,
    "/api/media/presign",
    token,
    {
      filename,
      mimeType: "image/png",
      type: "image",
      size: pngBytes.length,
    }
  )
  const putRes = await request.put(presign.uploadUrl, {
    headers: { "Content-Type": "image/png" },
    data: pngBytes,
  })
  expect(putRes.ok(), `PUT presign ${filename} thất bại (${putRes.status()})`).toBeTruthy()
  await apiPost(request, `/api/media/${presign.mediaId}/confirm`, token)
  return presign.mediaId
}

interface RichDocPayload {
  type: "doc"
  content: Array<Record<string, unknown>>
}

interface ExamDetailResponse {
  id: string
  title: string
  richMedia?: Record<string, string>
  sections: Array<{
    id: string
    skill: string
    part: number
    title: string
    instructions?: string
    passageText?: string
    passageDoc?: RichDocPayload | null
    mediaIds?: string[]
    questionGroups: Array<{
      id: string
      groupType: string
      instructions?: string
      config?: Record<string, unknown>
      questions: Array<{
        id: string
        questionNumber: number
        prompt: string
        acceptedAnswers: string[]
        points: number
        explanation?: string | null
        explanationDoc?: RichDocPayload | null
      }>
    }>
  }>
  postSubmissionResources?: {
    solutionVideoUrl?: string | null
    solutionDocumentUrl?: string | null
    solutionDocumentMediaId?: string | null
    solutionNotes?: string | null
    solutionNotesDoc?: RichDocPayload | null
    vocabularyItems?: Array<{
      _id?: string
      word: string
      phonetic?: string
      partOfSpeech?: string
      meaning: string
      meaningEn?: string
      contextSentence?: string
      examples?: string[]
      synonyms?: string[]
      antonyms?: string[]
    }>
  } | null
}

test.describe("Flow 27 — Phase 2 RichDoc Round-Trip, VocabularyCard._id & Privacy Masking", () => {
  test("Practice Reading RichDoc (table + color + explanationDoc + solutionNotesDoc + VocabularyCard._id) round-trip và hiển thị ở student results", async ({
    browser,
    request,
  }) => {
    test.setTimeout(180_000)
    const suffix = uid("p2rt")

    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)

    // Đảm bảo teacher đang ở mode full trước khi thao tác builder
    await apiPatch(request, `/api/users/${teacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const createdExamIds: string[] = []
    const createdClassIds: string[] = []
    const uploadedMediaIds: string[] = []

    try {
      // Upload 2 ảnh riêng biệt: 1 cho passage (candidate-visible), 1 cho explanationDoc (post-submit only)
      const passageImageId = await uploadTestPng(request, teacher.token, `passage-${suffix}.png`)
      const explanationImageId = await uploadTestPng(request, teacher.token, `explain-${suffix}.png`)
      uploadedMediaIds.push(passageImageId, explanationImageId)

      const passageCellText = `Solar Efficiency ${suffix}`
      const coloredPassageText = `Sapphire passage highlight ${suffix}`
      const explanationBullet1 = `Bullet explanation point A ${suffix}`
      const explanationBullet2 = `Colored explanation point B ${suffix}`
      const explanationFallback = `Plain explanation fallback ${suffix}`

      const passageDoc: RichDocPayload = {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: coloredPassageText,
                marks: [{ type: "textStyle", attrs: { color: "#1749b8" } }],
              },
            ],
          },
          {
            type: "table",
            content: [
              {
                type: "tableRow",
                content: [
                  {
                    type: "tableHeader",
                    content: [{ type: "paragraph", content: [{ type: "text", text: "Energy Source" }] }],
                  },
                  {
                    type: "tableHeader",
                    content: [{ type: "paragraph", content: [{ type: "text", text: "Metric" }] }],
                  },
                ],
              },
              {
                type: "tableRow",
                content: [
                  {
                    type: "tableCell",
                    content: [{ type: "paragraph", content: [{ type: "text", text: passageCellText }] }],
                  },
                  {
                    type: "tableCell",
                    content: [{ type: "paragraph", content: [{ type: "text", text: "24%" }] }],
                  },
                ],
              },
            ],
          },
          {
            type: "image",
            attrs: {
              mediaId: passageImageId,
              alt: `Passage diagram ${suffix}`,
              widthPct: 60,
            },
          },
        ],
      }

      const explanationDoc: RichDocPayload = {
        type: "doc",
        content: [
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: explanationBullet1 }],
                  },
                ],
              },
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: explanationBullet2,
                        marks: [{ type: "textStyle", attrs: { color: "#b83b14" } }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            type: "image",
            attrs: {
              mediaId: explanationImageId,
              alt: `Explanation diagram ${suffix}`,
              widthPct: 50,
            },
          },
        ],
      }

      const examTitle = `E2E Phase2 RoundTrip ${suffix}`
      const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
        title: examTitle,
        description: "Kiểm thử khứ hồi TipTap Phase 2 và VocabularyCard.",
        kind: "practice",
        scoringMode: "raw",
        durationMinutes: 30,
        sections: [
          {
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            instructions: "Read the passage and answer the question.",
            passageText: `${coloredPassageText}\nEnergy Source\tMetric\n${passageCellText}\t24%`,
            passageDoc,
            mediaIds: [],
            questionGroups: [
              {
                groupType: "short_answer",
                instructions: "Write ONE WORD AND/OR A NUMBER.",
                config: {},
                questions: [
                  {
                    questionNumber: 1,
                    prompt: `What percentage is listed for ${passageCellText}?`,
                    acceptedAnswers: ["24%"],
                    explanation: explanationFallback,
                    explanationDoc,
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      })
      createdExamIds.push(exam.id)

      // 1. Teacher mở /teacher/exams/[examId]/edit → mở ExamResourcesDialog → lưu solutionNotesDoc + enriched VocabularyCard
      const teacherContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const teacherPage = await teacherContext.newPage()
      const teacherMonitor = attachPageMonitors(teacherPage)

      await openAs(teacherPage, teacher, `/teacher/exams/${exam.id}/edit`)
      await expect(teacherPage.getByRole("button", { name: /Học liệu sau nộp/ })).toBeVisible({
        timeout: 25_000,
      })

      // Kiểm tra passage table + màu + explanationDoc hiển thị trong builder ProseMirror
      const passageEditor = teacherPage.locator('.ProseMirror[aria-label="Nội dung bài đọc"]')
      await expect(passageEditor).toBeVisible({ timeout: 20_000 })
      await expect(passageEditor.locator("table")).toBeVisible()
      await expect(passageEditor.getByText(passageCellText)).toBeVisible()
      await expect(passageEditor.getByText(coloredPassageText)).toBeVisible()

      const explanationEditor = teacherPage.locator('.ProseMirror[aria-label="Giải thích đáp án câu 1"]')
      await expect(explanationEditor).toBeVisible({ timeout: 15_000 })
      await expect(explanationEditor.locator("ul li")).toHaveCount(2)
      await expect(explanationEditor.getByText(explanationBullet2)).toBeVisible()

      // Mở ExamResourcesDialog
      await teacherPage.getByRole("button", { name: /Học liệu sau nộp/ }).click()
      const resourcesDialog = teacherPage.getByRole("dialog")
      await expect(resourcesDialog.getByRole("heading", { name: "Học liệu sau nộp bài" })).toBeVisible({
        timeout: 15_000,
      })

      const solutionNoteLine = `Giải thích tổng quát RichDoc ${suffix}`
      const notesEditor = resourcesDialog.locator(
        '.ProseMirror[aria-label="Ghi chú & Lời giải thích tổng quát"]'
      )
      await expect(notesEditor).toBeVisible({ timeout: 15_000 })
      await notesEditor.click()
      await teacherPage.keyboard.type(solutionNoteLine)

      // Thêm 1 VocabularyCard và điền chi tiết qua VocabularyCardDialog
      await resourcesDialog.getByRole("button", { name: "Thêm từ", exact: true }).click()
      await resourcesDialog.getByLabel("Từ vựng 1", { exact: true }).fill("mitigate")
      await resourcesDialog.getByLabel("Nghĩa tiếng Việt 1", { exact: true }).fill("làm giảm nhẹ")
      await resourcesDialog.getByRole("button", { name: "Chi tiết thẻ từ vựng 1", exact: true }).click()

      const vocabDialog = teacherPage.getByRole("dialog").last()
      await expect(vocabDialog.getByRole("heading", { name: "Chi tiết thẻ từ vựng" })).toBeVisible({
        timeout: 10_000,
      })
      await vocabDialog.locator("#vocab-pos").click()
      await teacherPage.getByRole("option", { name: /Động từ \(verb\)/ }).click()
      await vocabDialog.locator("#vocab-phonetic").fill("/ˈmɪtɪɡeɪt/")
      const meaningEnValue = `make something less severe ${suffix}`
      const exampleValue = `Trees help mitigate coastal erosion ${suffix}.`
      const synonymValue = `alleviate-${seq}`
      const antonymValue = `aggravate-${seq}`

      await vocabDialog.locator("#vocab-meaning-en").fill(meaningEnValue)
      await vocabDialog.getByRole("button", { name: "Thêm ví dụ", exact: true }).click()
      await vocabDialog.getByLabel("Ví dụ 1", { exact: true }).fill(exampleValue)
      await vocabDialog.getByLabel("Thêm từ đồng nghĩa", { exact: true }).fill(synonymValue)
      await vocabDialog.getByRole("button", { name: "Thêm đồng nghĩa", exact: true }).click()
      await vocabDialog.getByLabel("Thêm từ trái nghĩa", { exact: true }).fill(antonymValue)
      await vocabDialog.getByRole("button", { name: "Thêm trái nghĩa", exact: true }).click()
      await vocabDialog.getByRole("button", { name: "Lưu thẻ từ vựng", exact: true }).click()

      // Lưu học liệu (PATCH /api/exams/:id/resources)
      const firstResourcesSave = teacherPage.waitForResponse(
        (res) =>
          res.request().method() === "PATCH" &&
          new URL(res.url()).pathname === `/api/exams/${exam.id}/resources`
      )
      await resourcesDialog.getByRole("button", { name: "Lưu học liệu" }).click()
      const firstSaveRes = await firstResourcesSave
      expect(firstSaveRes.status()).toBe(200)
      await expect(teacherPage.getByText("Cập nhật học liệu sau nộp thành công!")).toBeVisible({
        timeout: 15_000,
      })

      // 2. Round-trip verification: lấy vocabularyItems[0]._id từ GET /api/exams/:id
      const afterFirstSave = await apiGet<ExamDetailResponse>(
        request,
        `/api/exams/${exam.id}`,
        teacher.token
      )
      const originalVocabId = afterFirstSave.postSubmissionResources?.vocabularyItems?.[0]?._id
      expect(originalVocabId).toBeTruthy()
      expect(afterFirstSave.postSubmissionResources?.vocabularyItems?.[0]).toMatchObject({
        _id: originalVocabId,
        word: "mitigate",
        partOfSpeech: "verb",
        meaning: "làm giảm nhẹ",
        meaningEn: meaningEnValue,
        examples: [exampleValue],
        synonyms: [synonymValue],
        antonyms: [antonymValue],
      })
      expect(JSON.stringify(afterFirstSave.postSubmissionResources?.solutionNotesDoc)).toContain(
        solutionNoteLine
      )

      // Reload builder → mở lại ExamResourcesDialog → sửa 1 field (link video) & lưu lại → PUT /api/exams/:id title update
      await teacherPage.reload()
      await expect(teacherPage.getByRole("button", { name: /Học liệu sau nộp/ })).toBeVisible({
        timeout: 20_000,
      })

      await teacherPage.getByRole("button", { name: /Học liệu sau nộp/ }).click()
      const reopenedDialog = teacherPage.getByRole("dialog")
      await expect(reopenedDialog.getByRole("heading", { name: "Học liệu sau nộp bài" })).toBeVisible()
      await expect(
        reopenedDialog
          .locator('.ProseMirror[aria-label="Ghi chú & Lời giải thích tổng quát"]')
          .getByText(solutionNoteLine)
      ).toBeVisible()
      await reopenedDialog.locator(`[id="${exam.id}-video-url"]`).fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ")

      const secondResourcesSave = teacherPage.waitForResponse(
        (res) =>
          res.request().method() === "PATCH" &&
          new URL(res.url()).pathname === `/api/exams/${exam.id}/resources`
      )
      await reopenedDialog.getByRole("button", { name: "Lưu học liệu" }).click()
      expect((await secondResourcesSave).status()).toBe(200)
      await expect(reopenedDialog).toHaveCount(0, { timeout: 10_000 })

      // Kiểm tra thêm PUT /api/exams/:id không xóa mất explanationDoc, passageDoc, solutionNotesDoc hay vocabularyItems[0]._id
      const updatedTitle = `${examTitle} v2`
      await apiPut(request, `/api/exams/${exam.id}`, teacher.token, {
        title: updatedTitle,
        sections: afterFirstSave.sections.map((sec) => ({
          _id: sec.id,
          skill: sec.skill,
          part: sec.part,
          title: sec.title,
          instructions: sec.instructions ?? "",
          passageText: sec.passageText ?? "",
          passageDoc: sec.passageDoc,
          mediaIds: sec.mediaIds ?? [],
          questionGroups: sec.questionGroups.map((grp) => ({
            _id: grp.id,
            groupType: grp.groupType,
            instructions: grp.instructions ?? "",
            config: grp.config ?? {},
            questions: grp.questions.map((q) => ({
              _id: q.id,
              questionNumber: q.questionNumber,
              prompt: q.prompt,
              acceptedAnswers: q.acceptedAnswers,
              points: q.points,
              explanation: q.explanation ?? "",
              explanationDoc: q.explanationDoc,
            })),
          })),
        })),
      })

      const afterRoundTrip = await apiGet<ExamDetailResponse>(
        request,
        `/api/exams/${exam.id}`,
        teacher.token
      )
      expect(afterRoundTrip.title).toBe(updatedTitle)
      expect(afterRoundTrip.postSubmissionResources?.vocabularyItems?.[0]?._id).toBe(originalVocabId)
      expect(afterRoundTrip.postSubmissionResources?.vocabularyItems?.[0]).toMatchObject({
        _id: originalVocabId,
        word: "mitigate",
        partOfSpeech: "verb",
        meaning: "làm giảm nhẹ",
        meaningEn: meaningEnValue,
        examples: [exampleValue],
        synonyms: [synonymValue],
        antonyms: [antonymValue],
      })
      expect(JSON.stringify(afterRoundTrip.postSubmissionResources?.solutionNotesDoc)).toContain(
        solutionNoteLine
      )
      expect(
        afterRoundTrip.sections[0]?.passageDoc?.content?.some((n) => n.type === "table")
      ).toBe(true)
      expect(
        JSON.stringify(afterRoundTrip.sections[0]?.questionGroups[0]?.questions[0]?.explanationDoc)
      ).toContain(explanationBullet2)

      teacherMonitor.assertClean()
      await teacherContext.close()

      // 3. Publish exam + tạo lớp, học sinh & assignment (showScoreAfterSubmit: true)
      await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)
      const klass = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
        name: `Phase2 Class ${suffix}`,
      })
      createdClassIds.push(klass.id)

      const studentEmail = `${suffix}-stu@e2e.test`
      const student = await registerStudentViaApi(
        request,
        studentEmail,
        "Student@123",
        `Phase2 Student ${suffix}`
      )
      await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
        email: studentEmail,
      })

      const assignment = await apiPost<{ id: string }>(request, "/api/assignments", teacher.token, {
        examId: exam.id,
        classId: klass.id,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxAttempts: 1,
        allowPractice: true,
        showScoreAfterSubmit: true,
      })

      const studentContext = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const studentPage = await studentContext.newPage()
      const studentMonitor = attachPageMonitors(studentPage)
      await disableFullscreenGate(studentPage)
      await openAs(studentPage, student, "/student")

      const attemptId = await startAttemptFromLobby(studentPage, assignment.id)

      // Kiểm tra trong phòng thi: passage hiển thị table + text màu, còn live /exam không lộ media của explanationDoc
      await expect(studentPage.locator('[data-hl-target="passage"] table')).toBeVisible({
        timeout: 15_000,
      })
      await expect(
        studentPage.locator('[data-hl-target="passage"]').getByText(passageCellText)
      ).toBeVisible()
      const liveCandidate = await apiGet<{ exam: { richMedia?: Record<string, string> } }>(
        request,
        `/api/attempts/${attemptId}/exam`,
        student.token
      )
      expect(liveCandidate.exam.richMedia?.[passageImageId]).toBeTruthy()
      expect(liveCandidate.exam.richMedia?.[explanationImageId]).toBeUndefined()

      await studentPage.getByPlaceholder("Nhập câu trả lời...").first().fill("24%")
      await expect(studentPage.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })
      await submitAttempt(studentPage)

      // 4. Student Result page (?view=review mặc định) hiển thị solutionNotesDoc, enriched VocabularyCard, và explanationDoc
      await expect(studentPage).toHaveURL(new RegExp(`/student/results/${attemptId}`), {
        timeout: 20_000,
      })
      await expect(studentPage.getByText(solutionNoteLine)).toBeVisible({ timeout: 20_000 })

      const vocabSection = studentPage.locator('[data-slot="post-submission-vocabulary"]')
      await expect(vocabSection).toBeVisible()
      await expect(vocabSection.getByText("mitigate", { exact: true })).toBeVisible()
      await expect(vocabSection.getByText("Động từ", { exact: true })).toBeVisible()
      await expect(vocabSection.getByText("làm giảm nhẹ", { exact: true })).toBeVisible()
      await expect(vocabSection.getByText(meaningEnValue, { exact: true })).toBeVisible()
      await expect(vocabSection.getByText(exampleValue, { exact: true })).toBeVisible()
      await expect(vocabSection.getByText(synonymValue, { exact: true })).toBeVisible()
      await expect(vocabSection.getByText(antonymValue, { exact: true })).toBeVisible()

      // Trên ?view=review: inline explanationDoc hiển thị cả 2 bullet
      await expect(studentPage.getByText(explanationBullet1)).toBeVisible({ timeout: 15_000 })
      await expect(studentPage.getByText(explanationBullet2)).toBeVisible()

      // Chuyển sang ?view=details → ResultDetailTable hiển thị explanationDoc qua RichDocView
      await studentPage.getByRole("button", { name: "Bảng chi tiết đáp án" }).click()
      await expect(studentPage).toHaveURL(/view=details/)
      await expect(studentPage.getByText(explanationBullet1)).toBeVisible({ timeout: 15_000 })
      await expect(studentPage.getByText(explanationBullet2)).toBeVisible()

      studentMonitor.assertClean()
      await studentContext.close()
    } finally {
      for (const examId of createdExamIds) {
        await apiDelete(request, `/api/exams/${examId}?force=true`, admin.token).catch(() => undefined)
      }
      for (const classId of createdClassIds) {
        await apiDelete(request, `/api/classes/${classId}`, admin.token).catch(() => undefined)
      }
      for (const mediaId of uploadedMediaIds) {
        await apiDelete(request, `/api/media/${mediaId}`, admin.token).catch(() => undefined)
      }
    }
  })

  test("showScoreAfterSubmit=false ẩn explanationDoc, solutionNotesDoc, vocabularyItems và post-submit richMedia", async ({
    browser,
    request,
  }) => {
    test.setTimeout(120_000)
    const suffix = uid("p2mask")

    const admin = await loginViaApi(request, ACCOUNTS.admin.email, ACCOUNTS.admin.password)
    const teacher = await loginViaApi(request, ACCOUNTS.teacher.email, ACCOUNTS.teacher.password)

    await apiPatch(request, `/api/users/${teacher.user.id}/teacher-profile`, admin.token, {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
    })

    const createdExamIds: string[] = []
    const createdClassIds: string[] = []
    const uploadedMediaIds: string[] = []

    try {
      const secretExplainImgId = await uploadTestPng(request, teacher.token, `mask-exp-${suffix}.png`)
      const secretNotesImgId = await uploadTestPng(request, teacher.token, `mask-notes-${suffix}.png`)
      uploadedMediaIds.push(secretExplainImgId, secretNotesImgId)

      const secretExplanationText = `HIDDEN_RICHDOC_EXPLANATION_${suffix}`
      const secretSolutionNote = `HIDDEN_SOLUTION_NOTES_DOC_${suffix}`
      const secretVocabWord = `obfuscate_${suffix}`

      const exam = await apiPost<{ id: string }>(request, "/api/exams", teacher.token, {
        title: `E2E Phase2 Masking ${suffix}`,
        description: "Kiểm tra ẩn RichDoc sau nộp khi showScoreAfterSubmit=false.",
        kind: "practice",
        scoringMode: "raw",
        durationMinutes: 30,
        sections: [
          {
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            instructions: "Answer the question.",
            passageText: `Visible passage text ${suffix}.`,
            mediaIds: [],
            questionGroups: [
              {
                groupType: "short_answer",
                instructions: "Short answer",
                config: {},
                questions: [
                  {
                    questionNumber: 1,
                    prompt: `Question masking check ${suffix}`,
                    acceptedAnswers: [`SECRET_ANS_${suffix}`],
                    explanation: `PLAIN_HIDDEN_${suffix}`,
                    explanationDoc: {
                      type: "doc",
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: secretExplanationText }],
                        },
                        {
                          type: "image",
                          attrs: { mediaId: secretExplainImgId, alt: "hidden" },
                        },
                      ],
                    },
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      })
      createdExamIds.push(exam.id)

      await apiPatch(request, `/api/exams/${exam.id}/resources`, teacher.token, {
        solutionNotes: `PLAIN_NOTES_${suffix}`,
        solutionNotesDoc: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: secretSolutionNote }],
            },
            {
              type: "image",
              attrs: { mediaId: secretNotesImgId, alt: "hidden notes" },
            },
          ],
        },
        vocabularyItems: [
          {
            word: secretVocabWord,
            partOfSpeech: "verb",
            meaning: "làm rối",
            meaningEn: "make obscure",
            examples: ["Do not obfuscate the logic."],
            synonyms: ["confuse"],
            antonyms: ["clarify"],
          },
        ],
      })
      await apiPatch(request, `/api/exams/${exam.id}/publish`, teacher.token)

      const klass = await apiPost<{ id: string }>(request, "/api/classes", teacher.token, {
        name: `Phase2 Mask Class ${suffix}`,
      })
      createdClassIds.push(klass.id)

      const studentEmail = `${suffix}-stu@e2e.test`
      const student = await registerStudentViaApi(
        request,
        studentEmail,
        "Student@123",
        `Phase2 Mask Student ${suffix}`
      )
      await apiPost(request, `/api/classes/${klass.id}/students`, teacher.token, {
        email: studentEmail,
      })

      const assignment = await apiPost<{ id: string }>(request, "/api/assignments", teacher.token, {
        examId: exam.id,
        classId: klass.id,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxAttempts: 1,
        allowPractice: true,
        showScoreAfterSubmit: false,
      })

      const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT })
      const page = await context.newPage()
      const monitor = attachPageMonitors(page)
      await disableFullscreenGate(page)
      await openAs(page, student, "/student")

      const attemptId = await startAttemptFromLobby(page, assignment.id)
      await page.getByPlaceholder("Nhập câu trả lời...").first().fill("MY_OWN_GUESS")
      await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible({ timeout: 20_000 })
      await submitAttempt(page)

      // Kiểm tra API /result và /review đều mask sạch explanationDoc, solutionNotesDoc, vocabularyItems, richMedia
      const resultPayload = await apiGet<{
        showScore: boolean
        details: Array<{ explanation?: unknown; explanationDoc?: unknown }>
        postSubmissionResources?: unknown
        richMedia?: Record<string, string>
      }>(request, `/api/attempts/${attemptId}/result`, student.token)

      expect(resultPayload.showScore).toBe(false)
      expect(resultPayload.postSubmissionResources).toBeNull()
      expect(resultPayload.richMedia).toBeUndefined()
      expect(resultPayload.details[0]?.explanation).toBeNull()
      expect(resultPayload.details[0]?.explanationDoc).toBeNull()

      const reviewPayload = await apiGet<{
        showScore: boolean
        richMedia?: Record<string, string>
      }>(request, `/api/attempts/${attemptId}/review`, student.token)
      expect(reviewPayload.showScore).toBe(false)
      expect(reviewPayload.richMedia).toBeUndefined()

      // Kiểm tra UI ở cả ?view=review lẫn ?view=details
      await page.goto(`/student/results/${attemptId}?view=review`)
      await expect(
        page.getByText(/Giáo viên chưa công bố điểm cho bài này/).first()
      ).toBeVisible({ timeout: 20_000 })
      const reviewText = await page.locator("main").innerText()
      expect(reviewText).not.toContain(secretExplanationText)
      expect(reviewText).not.toContain(secretSolutionNote)
      expect(reviewText).not.toContain(secretVocabWord)
      expect(reviewText).not.toContain(`SECRET_ANS_${suffix}`)

      await page.getByRole("button", { name: "Bảng chi tiết đáp án" }).click()
      await expect(page).toHaveURL(/view=details/)
      await expect(page.getByText("Đã ẩn kết quả")).toBeVisible({ timeout: 15_000 })
      const detailsText = await page.locator("main").innerText()
      expect(detailsText).not.toContain(secretExplanationText)
      expect(detailsText).not.toContain(secretSolutionNote)
      expect(detailsText).not.toContain(secretVocabWord)

      monitor.assertClean()
      await context.close()
    } finally {
      for (const examId of createdExamIds) {
        await apiDelete(request, `/api/exams/${examId}?force=true`, admin.token).catch(() => undefined)
      }
      for (const classId of createdClassIds) {
        await apiDelete(request, `/api/classes/${classId}`, admin.token).catch(() => undefined)
      }
      for (const mediaId of uploadedMediaIds) {
        await apiDelete(request, `/api/media/${mediaId}`, admin.token).catch(() => undefined)
      }
    }
  })
})
