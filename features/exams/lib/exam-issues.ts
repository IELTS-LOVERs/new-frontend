import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"
import type { BuilderExam, CandidateExam } from "@/lib/api/types"
import { isOpenEndedSkill } from "@/features/exam-engine/lib/exam-flow"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"

export interface Issue {
  level: "error" | "warning"
  message: string
  sectionIndex?: number
}

function getAcceptedAnswers(question: { acceptedAnswers?: string[] } | object): string[] {
  if ("acceptedAnswers" in question && Array.isArray(question.acceptedAnswers)) {
    return question.acceptedAnswers
  }
  return []
}

export function computeExamIssues(
  exam: BuilderExam | CandidateExam | null,
  openAt?: string | null,
  closeAt?: string | null,
  numbering?: Map<string, number>
): Issue[] {
  if (!exam) return []
  const list: Issue[] = []
  if (exam.title.trim().length < 3) {
    list.push({ level: "error", message: "Tiêu đề cần tối thiểu 3 ký tự." })
  }
  if (exam.durationMinutes < 10 || exam.durationMinutes > 180) {
    list.push({ level: "error", message: "Thời lượng phải trong khoảng 10–180 phút." })
  }
  if (exam.kind === "practice") {
    if (exam.sections.length === 0) {
      list.push({
        level: "error",
        message: "Bài luyện tập phải có ít nhất 1 phần thi (section).",
      })
    } else if (
      exam.curriculum?.part !== undefined &&
      exam.sections.length === 1 &&
      exam.sections[0].part !== undefined &&
      exam.sections[0].skill !== "writing" &&
      exam.curriculum.part !== exam.sections[0].part
    ) {
      list.push({
        level: "error",
        message: `Phần lộ trình (${exam.curriculum.part}) phải khớp với phần thi (${exam.sections[0].part}).`,
        sectionIndex: 0,
      })
    }
  }
  exam.sections.forEach((section, index) => {
    const groups = section.questionGroups ?? []
    const totalQs = groups.reduce((acc, g) => acc + g.questions.length, 0)
    if (totalQs === 0) {
      list.push({
        level: "error",
        message: `${SKILL_LABEL[section.skill]} · ${section.title} đang trống (0 câu hỏi).`,
        sectionIndex: index,
      })
    }
    groups.forEach((g) => {
      if (g.questions.length === 0) {
        list.push({
          level: "error",
          message: `${section.title}: Nhóm "${QUESTION_GROUP_TYPE_LABEL[g.groupType] || g.groupType}" không được để trống (0 câu hỏi).`,
          sectionIndex: index,
        })
      }
      if (section.skill === "speaking") {
        const expectedGroupType = `speaking_part_${section.part}`
        if (g.groupType !== expectedGroupType) {
          list.push({
            level: "error",
            message: `${section.title}: Speaking Part ${section.part} chỉ cho phép nhóm câu hỏi ${expectedGroupType}.`,
            sectionIndex: index,
          })
        }
        const isPart2 = section.part === 2 || g.groupType === "speaking_part_2"
        if (isPart2 && g.questions.length > 0 && g.questions.length !== 1) {
          list.push({
            level: "error",
            message: `${section.title}: Speaking Part 2 chỉ được phép có đúng 1 câu hỏi (Cue Card).`,
            sectionIndex: index,
          })
        }
        const cueCardText =
          typeof g.config?.cueCard === "string" ? g.config.cueCard.trim() : ""
        g.questions.forEach((q) => {
          const hasQuestionPrompt =
            Boolean(q.prompt?.trim()) ||
            !isRichDocEmpty(q.promptDoc) ||
            (isPart2 && cueCardText.length > 0)
          if (!hasQuestionPrompt) {
            list.push({
              level: "error",
              message: `${section.title}: Câu hỏi Speaking số ${numbering?.get(q.id) ?? q.questionNumber} chưa có nội dung câu hỏi.`,
              sectionIndex: index,
            })
          }
        })
      } else if (!isOpenEndedSkill(section.skill)) {
        g.questions.forEach((q) => {
          const answers = getAcceptedAnswers(q)
          if (answers.length === 0) {
            list.push({
              level: "error",
              message: `${section.title}: Câu số ${numbering?.get(q.id) ?? q.questionNumber} chưa thiết lập đáp án đúng.`,
              sectionIndex: index,
            })
          }
        })
      }
    })
    const hasSectionAudio =
      (section.media ?? []).length > 0
        ? (section.media ?? []).some((m) => m.type === "audio")
        : (section.mediaIds?.length ?? 0) > 0
    if (
      section.skill === "listening" &&
      !exam.listeningAudioMediaId &&
      !exam.listeningAudio?.url &&
      !hasSectionAudio
    ) {
      list.push({
        level: "warning",
        message: `${section.title} thiếu tệp audio.`,
        sectionIndex: index,
      })
    }
    const hasPassage =
      Boolean(section.passageText?.trim()) || !isRichDocEmpty(section.passageDoc)
    if (section.skill === "reading" && !hasPassage) {
      list.push({
        level: "warning",
        message: `${section.title} thiếu nội dung bài đọc.`,
        sectionIndex: index,
      })
    }
    if (section.skill === "writing") {
      const writingGroups = groups.filter(
        (g) => g.groupType === "writing_task_1" || g.groupType === "writing_task_2"
      )
      const q = writingGroups[0]?.questions?.[0]
      const hasPrompt =
        Boolean(section.passageText?.trim()) ||
        !isRichDocEmpty(section.passageDoc) ||
        Boolean(q?.prompt?.trim()) ||
        !isRichDocEmpty(q?.promptDoc)
      if (!hasPrompt) {
        list.push({
          level: "warning",
          message: `${section.title} chưa nhập nội dung đề bài Writing.`,
          sectionIndex: index,
        })
      }
    }
  })
  if (openAt && closeAt && new Date(openAt) >= new Date(closeAt)) {
    list.push({ level: "error", message: "Mở lúc phải trước Đóng lúc." })
  }
  return list
}
