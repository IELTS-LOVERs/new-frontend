import {
  IconBallpen,
  IconBook,
  IconHeadphones,
  IconSparkles,
  type TablerIcon,
} from "@tabler/icons-react"
import type { CreateExamSectionPayload } from "@/lib/api/exams"
import type { SkillType } from "@/lib/api/types"
import { defaultWritingInstructions } from "@/features/exams/lib/writing-authoring"

export interface ExamTemplate {
  id: string
  name: string
  description: string
  duration: number
  sections: string
  icon: TablerIcon
  buildSections: () => CreateExamSectionPayload[]
}

export function listeningSection(part: number): CreateExamSectionPayload {
  return {
    skill: "listening" as SkillType,
    part,
    title: `Listening Part ${part}`,
    instructions: `Questions ${(part - 1) * 10 + 1}–${part * 10}`,
    mediaIds: [],
  }
}

export function readingSection(part: number): CreateExamSectionPayload {
  return {
    skill: "reading" as SkillType,
    part,
    title: `Reading Passage ${part}`,
    instructions: `Questions ${(part - 1) * 13 + 1}–${part * 13}`,
    passageText: "",
    mediaIds: [],
  }
}

export function writingSection(part: number): CreateExamSectionPayload {
  const isTask2 = part === 2
  const instructions = defaultWritingInstructions(part)
  return {
    skill: "writing" as SkillType,
    part,
    title: `Writing Task ${part}`,
    instructions,
    passageText: "",
    mediaIds: [],
    questionGroups: [
      {
        groupType: isTask2 ? "writing_task_2" : "writing_task_1",
        instructions,
        config: { minWords: isTask2 ? 250 : 150 },
        questions: [
          {
            questionNumber: 1,
            prompt: "",
            acceptedAnswers: [],
            points: 1,
          },
        ],
      },
    ],
  }
}

export const EXAM_STRUCT_TEMPLATES: ExamTemplate[] = [
  {
    id: "full",
    name: "Full IELTS (L + R + W)",
    description: "Listening Part 1–4, Reading Passage 1–3, Writing Task 1–2.",
    duration: 165,
    sections: "9 phần · 3 kỹ năng",
    icon: IconSparkles,
    buildSections: () => [
      ...[1, 2, 3, 4].map(listeningSection),
      ...[1, 2, 3].map(readingSection),
      ...[1, 2].map(writingSection),
    ],
  },
  {
    id: "listening",
    name: "Listening",
    description: "Listening Part 1–4 với 40 câu hỏi.",
    duration: 30,
    sections: "4 phần",
    icon: IconHeadphones,
    buildSections: () => [1, 2, 3, 4].map(listeningSection),
  },
  {
    id: "reading",
    name: "Reading",
    description: "Reading Passage 1–3 với 40 câu hỏi.",
    duration: 60,
    sections: "3 phần",
    icon: IconBook,
    buildSections: () => [1, 2, 3].map(readingSection),
  },
  {
    id: "writing",
    name: "Writing",
    description: "Writing Task 1 và Task 2.",
    duration: 60,
    sections: "2 phần",
    icon: IconBallpen,
    buildSections: () => [1, 2].map(writingSection),
  },
  {
    id: "custom",
    name: "Tuỳ chỉnh",
    description: "Bắt đầu với đề trống, tự thêm phần theo nhu cầu.",
    duration: 60,
    sections: "Trống",
    icon: IconBallpen,
    buildSections: () => [],
  },
]

export const PRACTICE_TEMPLATES: ExamTemplate[] = [
  {
    id: "practice_reading_full",
    name: "Reading (Full 3 Passages)",
    description:
      "Bộ đề luyện tập đầy đủ 3 bài đọc (Passage 1–3) với 40 câu hỏi, thời gian 60 phút.",
    duration: 60,
    sections: "3 phần Reading",
    icon: IconBook,
    buildSections: () => [1, 2, 3].map(readingSection),
  },
  {
    id: "practice_reading",
    name: "Reading Passage lẻ (1 phần)",
    description: "Luyện 1 bài đọc (Passage) với 13-14 câu hỏi kèm thời gian 20 phút.",
    duration: 20,
    sections: "1 phần Reading",
    icon: IconBook,
    buildSections: () => [readingSection(1)],
  },
  {
    id: "practice_listening_full",
    name: "Listening (Full 4 Parts)",
    description:
      "Bộ đề luyện tập đầy đủ 4 phần nghe (Part 1–4) với 40 câu hỏi, thời gian 30 phút.",
    duration: 30,
    sections: "4 phần Listening",
    icon: IconHeadphones,
    buildSections: () => [1, 2, 3, 4].map(listeningSection),
  },
  {
    id: "practice_listening",
    name: "Listening Part lẻ (1 phần)",
    description: "Luyện 1 phần nghe (Part) với 10 câu hỏi kèm audio độc lập.",
    duration: 10,
    sections: "1 phần Listening",
    icon: IconHeadphones,
    buildSections: () => [listeningSection(1)],
  },
  {
    id: "practice_writing_full",
    name: "Writing (Task 1 + Task 2)",
    description:
      "Luyện cả 2 bài viết như thi thật: Task 1 (≥150 từ) và Task 2 (≥250 từ), thời gian 60 phút. Giáo viên chấm và nhận xét.",
    duration: 60,
    sections: "2 phần Writing",
    icon: IconBallpen,
    buildSections: () => [1, 2].map(writingSection),
  },
  {
    id: "practice_writing_task1",
    name: "Writing Task 1",
    description:
      "Luyện mô tả biểu đồ/bảng/quy trình (≥150 từ), thời gian 20 phút. Giáo viên chấm và nhận xét.",
    duration: 20,
    sections: "1 phần Writing",
    icon: IconBallpen,
    buildSections: () => [writingSection(1)],
  },
  {
    id: "practice_writing_task2",
    name: "Writing Task 2",
    description:
      "Luyện viết luận nghị luận (≥250 từ), thời gian 40 phút. Giáo viên chấm và nhận xét.",
    duration: 40,
    sections: "1 phần Writing",
    icon: IconBallpen,
    buildSections: () => [writingSection(2)],
  },
  {
    id: "practice_custom",
    name: "Tuỳ chỉnh nhiều phần",
    description:
      "Tạo bài luyện tập trống, cho phép tự do thêm nhiều Part/Passage/Task tuỳ ý trong trình soạn.",
    duration: 30,
    sections: "Trống · Tuỳ chọn",
    icon: IconSparkles,
    buildSections: () => [],
  },
]
