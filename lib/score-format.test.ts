import { describe, expect, it } from "vitest"
import { formatStudentAttemptScore, isRawAttemptScoring } from "./score-format"

describe("score-format (F1-20 & F2-03)", () => {
  it.each(["mock", "practice"] as const)("ẩn điểm %s trên dữ liệu trả về có showScore=false", (examKind) => {
    const summary = formatStudentAttemptScore({
      examKind,
      showScore: false,
      status: "submitted",
      scores: { overallBand: 7.5, writingBand: 7 },
      rawScore: 16,
      percentage: 80,
      correctCount: 16,
      wrongCount: 4,
      totalPoints: 20,
    })

    expect(summary.overallText).toBe("Đang ẩn điểm")
    expect(summary.countTotal).toBe(0)
    expect(summary.isWritingPending).toBe(false)
    expect(summary.statusBadge.label).toBe("Đã nộp · Chưa công bố điểm")
  })
  it("1. định dạng bài thi mock chấm band chuẩn", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "mock",
      scoringMode: "band",
      exam: { kind: "mock", skills: ["listening", "reading"] },
      scores: { listeningBand: 8.0, readingBand: 7.0, overallBand: 7.5 },
    })

    expect(res.isPracticeAttempt).toBe(false)
    expect(res.isRawAttempt).toBe(false)
    expect(res.hasWritingSkill).toBe(false)
    expect(res.isWritingPending).toBe(false)
    expect(res.overallText).toBe("7.5")
    expect(res.statusBadge).toEqual({ status: "completed", label: "Đã chấm xong" })
  })

  it("2. bài luyện tập cấu hình scoringMode='band' phải hiển thị band thay vì ép raw", () => {
    const input = {
      status: "submitted" as const,
      examKind: "practice" as const,
      scoringMode: "band" as const,
      exam: { kind: "practice" as const, skills: ["reading"] },
      scores: { readingBand: 7.0, overallBand: 7.0 },
      correctCount: 30,
      wrongCount: 10,
      blankCount: 0,
    }

    expect(isRawAttemptScoring(input)).toBe(false)
    const res = formatStudentAttemptScore(input)
    expect(res.isPracticeAttempt).toBe(true)
    expect(res.isRawAttempt).toBe(false)
    expect(res.overallText).toBe("7.0")
  })

  it("3. bài raw L/R thiếu exam.skills không bị fallback nhầm là Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice" },
      scores: {},
      correctCount: 8,
      wrongCount: 2,
      blankCount: 0,
      totalPoints: 10,
    })

    expect(res.isRawAttempt).toBe(true)
    expect(res.hasWritingSkill).toBe(false)
    expect(res.isWritingPending).toBe(false)
    expect(res.overallText).toBe("8/10 (80%)")
    expect(res.statusBadge).toEqual({ status: "completed", label: "Đã chấm xong" })
  })

  it("4. bài raw fallback sang rawScore/totalPoints/percentage khi thiếu correctCount", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["listening"] },
      scores: {},
      rawScore: 14,
      totalPoints: 20,
      percentage: 70,
    })

    expect(res.isRawAttempt).toBe(true)
    expect(res.overallText).toBe("14/20 (70%)")
  })

  it("5. bài luyện Writing-only (raw) chưa chấm trả về '—' (không bao giờ '0/0') và badge Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["writing"] },
      scores: {},
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 0,
    })

    expect(res.isWritingOnlyRaw).toBe(true)
    expect(res.isWritingPending).toBe(true)
    expect(res.overallText).toBe("—")
    expect(res.statusBadge).toEqual({ status: "warning", label: "Chờ chấm Writing" })
  })

  it("6. bài luyện Writing-only (raw) đã chấm hiển thị band Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["writing"] },
      scores: { writingBand: 6.5 },
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 0,
    })

    expect(res.isWritingOnlyRaw).toBe(true)
    expect(res.isWritingPending).toBe(false)
    expect(res.overallText).toBe("6.5")
    expect(res.statusBadge).toEqual({ status: "completed", label: "Đã chấm xong" })
  })

  it("7. bài thi band hết giờ với exam=null hiển thị band và badge Hết giờ", () => {
    const res = formatStudentAttemptScore({
      status: "expired",
      examKind: "mock",
      scoringMode: "band",
      exam: null,
      scores: { overallBand: 6.0 },
    })

    expect(res.overallText).toBe("6.0")
    expect(res.statusBadge).toEqual({ status: "danger", label: "Hết giờ" })
  })

  it("8. G11 fallback: bài thi band thiếu exam.skills, thiếu writingBand và overallBand -> Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "mock",
      scoringMode: "band",
      exam: null,
      scores: { listeningBand: 7.0, readingBand: 6.5 },
    })

    expect(res.isRawAttempt).toBe(false)
    expect(res.hasWritingSkill).toBe(true)
    expect(res.isWritingPending).toBe(true)
    expect(res.overallText).toBe("—")
    expect(res.statusBadge).toEqual({ status: "warning", label: "Chờ chấm Writing" })
  })

  it("9. Probe 5A-1: practice band hết giờ với exam=null và scores={} trả về badge Hết giờ (không gán nhầm Chờ chấm Writing)", () => {
    const res = formatStudentAttemptScore({
      status: "expired",
      examKind: "practice",
      scoringMode: "band",
      exam: null,
      scores: {},
    })

    expect(res.isRawAttempt).toBe(false)
    expect(res.hasWritingSkill).toBe(false)
    expect(res.isWritingPending).toBe(false)
    expect(res.overallText).toBe("—")
    expect(res.statusBadge).toEqual({ status: "danger", label: "Hết giờ" })
  })

  it("10. Probe 5A-1: bài thi band hết giờ nhưng exam.skills có writing và chưa chấm vẫn báo Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "expired",
      examKind: "mock",
      scoringMode: "band",
      exam: { kind: "mock", skills: ["listening", "reading", "writing"] },
      scores: { listeningBand: 7.0, readingBand: 6.5 },
    })

    expect(res.hasWritingSkill).toBe(true)
    expect(res.isWritingPending).toBe(true)
    expect(res.overallText).toBe("—")
    expect(res.statusBadge).toEqual({ status: "warning", label: "Chờ chấm Writing" })
  })

  it("11. Probe 5A-1: bài thi band thiếu skills (mảng rỗng) và scores={} không bị gán nhầm Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "mock",
      scoringMode: "band",
      exam: { kind: "mock", skills: [] },
      scores: {},
    })

    expect(res.hasWritingSkill).toBe(false)
    expect(res.isWritingPending).toBe(false)
    expect(res.statusBadge).toEqual({ status: "completed", label: "Đã chấm xong" })
  })

  it("12. Probe 5A-2: rawScore có giá trị nhưng thiếu totalPoints (và countTotal=0) không bao giờ hiển thị '15/0'", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["reading"] },
      scores: {},
      rawScore: 15,
      totalPoints: undefined,
    })

    expect(res.overallText).toBe("15")
    expect(res.overallText).not.toContain("/0")
  })

  it("13. Probe 5A-2: rawScore=0 hoặc correctCount=0 khi totalPoints=0 và countTotal=0 trả về '—' thay vì '0/0'", () => {
    const rawZero = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["listening"] },
      scores: {},
      rawScore: 0,
      totalPoints: 0,
    })
    expect(rawZero.overallText).toBe("—")

    const countZero = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["listening"] },
      scores: {},
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 0,
    })
    expect(countZero.overallText).toBe("—")
  })

  it("14. Probe 5A-3: Writing-only raw practice có totalPoints > 0 vẫn nhận diện isWritingOnlyRaw=true và không hiển thị '0/1'", () => {
    const pending = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["writing"] },
      scores: {},
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 1,
    })

    expect(pending.isWritingOnlyRaw).toBe(true)
    expect(pending.isWritingPending).toBe(true)
    expect(pending.overallText).toBe("—")
    expect(pending.statusBadge).toEqual({ status: "warning", label: "Chờ chấm Writing" })

    const graded = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["writing"] },
      scores: { writingBand: 7.0 },
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 2,
    })

    expect(graded.isWritingOnlyRaw).toBe(true)
    expect(graded.isWritingPending).toBe(false)
    expect(graded.overallText).toBe("7.0")
    expect(graded.statusBadge).toEqual({ status: "completed", label: "Đã chấm xong" })
  })

  it("15. Probe 5A-3: Writing-only raw thiếu exam.skills nhưng có writingBand và không có điểm L/R -> vẫn hiển thị writingBand", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: null,
      scores: { writingBand: 6.5 },
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0,
      totalPoints: 1,
    })

    expect(res.hasWritingSkill).toBe(true)
    expect(res.isWritingOnlyRaw).toBe(true)
    expect(res.overallText).toBe("6.5")
  })

  it("16. Probe 5A-3: đề hỗn hợp Reading + Writing raw giữ nguyên điểm Reading và badge Chờ chấm Writing", () => {
    const res = formatStudentAttemptScore({
      status: "submitted",
      examKind: "practice",
      scoringMode: "raw",
      exam: { kind: "practice", skills: ["reading", "writing"] },
      scores: {},
      correctCount: 8,
      wrongCount: 2,
      blankCount: 0,
      totalPoints: 10,
    })

    expect(res.isWritingOnlyRaw).toBe(false)
    expect(res.isWritingPending).toBe(true)
    expect(res.overallText).toBe("8/10 (80%)")
    expect(res.statusBadge).toEqual({ status: "warning", label: "Chờ chấm Writing" })
  })
})
