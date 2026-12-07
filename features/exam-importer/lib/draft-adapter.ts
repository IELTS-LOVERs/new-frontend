import type {
  ExamImportDraft,
  ExamImportDraftGroup,
  ExamImportDraftQuestion,
  ExamImportDraftSection,
  QuestionGroupConfig,
  QuestionGroupType,
  QuestionItem,
  RichDoc,
  SkillType,
} from "@/lib/api/types"
import { createClientId } from "@/lib/utils"

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/

export interface EditableImportQuestion extends QuestionItem {
  _id?: string | null
  id: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers: string[]
  points: number
  explanation: string
  explanationDoc?: RichDoc | null
}

export interface EditableImportGroup {
  _id?: string | null
  id: string
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  questions: EditableImportQuestion[]
}

export interface EditableImportSection {
  _id?: string | null
  id: string
  skill: SkillType
  part: number
  title: string
  instructions: string
  instructionsDoc?: RichDoc | null
  passageText: string
  passageDoc?: RichDoc | null
  transcript: string
  audioIntroEndSeconds?: number | null
  mediaIds: string[]
  questionGroups: EditableImportGroup[]
}

export interface EditableImportDraft extends Omit<ExamImportDraft, "sections"> {
  title: string
  durationMinutes: number
  sections: EditableImportSection[]
}

function toEditableQuestion(
  q: ExamImportDraftQuestion,
  existingId?: string
): EditableImportQuestion {
  return {
    ...(q._id ? { _id: q._id } : {}),
    id: existingId ?? (q._id && OBJECT_ID_RE.test(q._id) ? q._id : createClientId("imp-q")),
    questionNumber: q.questionNumber ?? 1,
    prompt: q.prompt ?? "",
    promptDoc: q.promptDoc ?? null,
    acceptedAnswers: [...(q.acceptedAnswers ?? [])],
    points: typeof q.points === "number" && q.points >= 1 ? q.points : 1,
    explanation: q.explanation ?? "",
    explanationDoc: q.explanationDoc ?? null,
    ...(q.mediaIds ? { mediaIds: [...q.mediaIds] } : {}),
    ...(q.speakingSupport ? { speakingSupport: q.speakingSupport } : {}),
  }
}

function toEditableGroup(
  g: ExamImportDraftGroup,
  existing?: EditableImportGroup
): EditableImportGroup {
  return {
    ...(g._id ? { _id: g._id } : {}),
    id:
      existing?.id ??
      (g._id && OBJECT_ID_RE.test(g._id) ? g._id : createClientId("imp-grp")),
    groupType: g.groupType,
    instructions: g.instructions ?? "",
    instructionsDoc: g.instructionsDoc ?? null,
    config: { ...(g.config ?? {}) },
    questions: (g.questions ?? []).map((q, qIdx) =>
      toEditableQuestion(q, existing?.questions[qIdx]?.id)
    ),
  }
}

function toEditableSection(
  s: ExamImportDraftSection,
  existing?: EditableImportSection
): EditableImportSection {
  return {
    ...(s._id ? { _id: s._id } : {}),
    id:
      existing?.id ??
      (s._id && OBJECT_ID_RE.test(s._id) ? s._id : createClientId("imp-sec")),
    skill: s.skill,
    part: s.part ?? 1,
    title: s.title ?? "",
    instructions: s.instructions ?? "",
    instructionsDoc: s.instructionsDoc ?? null,
    passageText: s.passageText ?? "",
    passageDoc: s.passageDoc ?? null,
    transcript: s.transcript ?? "",
    ...(s.audioIntroEndSeconds !== undefined
      ? { audioIntroEndSeconds: s.audioIntroEndSeconds }
      : {}),
    mediaIds: [...(s.mediaIds ?? [])],
    questionGroups: (s.questionGroups ?? []).map((g, gIdx) =>
      toEditableGroup(g, existing?.questionGroups[gIdx])
    ),
  }
}

export function toEditableImportDraft(draft: ExamImportDraft): EditableImportDraft {
  return {
    ...draft,
    title: draft.title ?? "Đề thi nhập từ AI",
    kind: draft.kind ?? "practice",
    durationMinutes:
      typeof draft.durationMinutes === "number" &&
      draft.durationMinutes >= 10 &&
      draft.durationMinutes <= 180
        ? draft.durationMinutes
        : 60,
    sections: (draft.sections ?? []).map((s) => toEditableSection(s)),
  }
}

export function mergeServerDraftWithClientIds(
  prev: EditableImportDraft,
  serverDraft: ExamImportDraft
): EditableImportDraft {
  return {
    ...serverDraft,
    title: serverDraft.title ?? prev.title,
    kind: serverDraft.kind ?? prev.kind ?? "practice",
    durationMinutes:
      typeof serverDraft.durationMinutes === "number"
        ? serverDraft.durationMinutes
        : prev.durationMinutes,
    sections: (serverDraft.sections ?? []).map((s, sIdx) =>
      toEditableSection(s, prev.sections[sIdx])
    ),
  }
}

export function toImportDraftPayload(editable: EditableImportDraft): ExamImportDraft {
  const { sections, ...rest } = editable
  const safeDuration = Math.min(180, Math.max(10, Math.round(editable.durationMinutes || 60)))
  const safeTitle =
    editable.title.trim().length >= 3
      ? editable.title.trim()
      : `${editable.title.trim() || "Đề thi"} (Nháp)`

  return {
    ...rest,
    title: safeTitle,
    durationMinutes: safeDuration,
    sections: sections.map((s) => ({
      ...(s._id && OBJECT_ID_RE.test(s._id) ? { _id: s._id } : {}),
      skill: s.skill,
      part: Math.min(4, Math.max(1, Math.round(s.part || 1))),
      title: s.title,
      instructions: s.instructions,
      instructionsDoc: s.instructionsDoc ?? null,
      ...(s.skill === "reading" || s.skill === "writing"
        ? {
            passageText: s.passageText ?? "",
            passageDoc: s.passageDoc ?? null,
          }
        : {
            ...(s.passageText ? { passageText: s.passageText } : {}),
            ...(s.passageDoc ? { passageDoc: s.passageDoc } : {}),
          }),
      ...(s.skill === "listening"
        ? {
            transcript: s.transcript ?? "",
            ...(s.audioIntroEndSeconds !== undefined
              ? { audioIntroEndSeconds: s.audioIntroEndSeconds }
              : {}),
          }
        : {}),
      ...(s.mediaIds.length > 0 ? { mediaIds: s.mediaIds } : {}),
      questionGroups: s.questionGroups.map((g) => ({
        ...(g._id && OBJECT_ID_RE.test(g._id) ? { _id: g._id } : {}),
        groupType: g.groupType,
        instructions: g.instructions ?? "",
        instructionsDoc: g.instructionsDoc ?? null,
        config: { ...(g.config ?? {}) },
        questions: g.questions.map((q) => ({
          ...(q._id && OBJECT_ID_RE.test(q._id) ? { _id: q._id } : {}),
          questionNumber: q.questionNumber,
          prompt: q.prompt ?? "",
          promptDoc: q.promptDoc ?? null,
          acceptedAnswers: q.acceptedAnswers ?? [],
          points: typeof q.points === "number" && q.points >= 1 ? Math.round(q.points) : 1,
          explanation: q.explanation ?? "",
          explanationDoc: q.explanationDoc ?? null,
          ...(q.mediaIds?.length ? { mediaIds: q.mediaIds } : {}),
          ...(q.speakingSupport ? { speakingSupport: q.speakingSupport } : {}),
        })),
      })),
    })),
  }
}

export function computeDraftQuestionNumbering(
  draft: EditableImportDraft | null | undefined
): Map<string, number> {
  const map = new Map<string, number>()
  if (!draft) return map
  const counters: Record<string, number> = {
    listening: 0,
    reading: 0,
    writing: 0,
    speaking: 0,
  }
  for (const sec of draft.sections) {
    for (const group of sec.questionGroups) {
      for (const q of group.questions) {
        counters[sec.skill] = (counters[sec.skill] ?? 0) + 1
        map.set(q.id, counters[sec.skill])
      }
    }
  }
  return map
}
