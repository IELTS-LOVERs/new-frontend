import { createClientId } from "@/lib/utils"
import type {
  BuilderQuestionGroup,
  BuilderSection,
  QuestionGroupConfig,
  QuestionGroupType,
  SpeakingSupport,
} from "@/lib/api/types"

export function speakingGroupTypeForPart(part: number): QuestionGroupType {
  if (part === 2) return "speaking_part_2"
  if (part === 3) return "speaking_part_3"
  return "speaking_part_1"
}

export function defaultSpeakingGroupConfig(part: number): QuestionGroupConfig {
  if (part === 2) {
    return {
      prepTimeSeconds: 60,
      speakTimeSeconds: 120,
      bulletPoints: ["", "", "", ""],
    }
  }
  return {
    answerTimeSeconds: part === 3 ? 60 : 30,
  }
}

export function ensureSpeakingSectionGroup(section: BuilderSection): BuilderSection {
  if (section.skill !== "speaking") return section

  const safePart = Math.min(3, Math.max(1, section.part || 1))
  const groupType = speakingGroupTypeForPart(safePart)
  const existingGroup = section.questionGroups?.[0]
  const existingConfig = (existingGroup?.config ?? {}) as QuestionGroupConfig
  const defaults = defaultSpeakingGroupConfig(safePart)

  const mergedConfig: QuestionGroupConfig = {
    ...defaults,
    ...existingConfig,
  }

  if (safePart === 2) {
    if (typeof mergedConfig.prepTimeSeconds !== "number") {
      mergedConfig.prepTimeSeconds = 60
    }
    if (typeof mergedConfig.speakTimeSeconds !== "number") {
      mergedConfig.speakTimeSeconds = 120
    }
    if (!Array.isArray(mergedConfig.bulletPoints)) {
      mergedConfig.bulletPoints = ["", "", "", ""]
    }
  } else if (typeof mergedConfig.answerTimeSeconds !== "number") {
    mergedConfig.answerTimeSeconds = safePart === 3 ? 60 : 30
  }

  const existingQuestions = existingGroup?.questions ?? []
  const seededQuestions =
    existingQuestions.length > 0
      ? existingQuestions.map((q, idx) => ({
          ...q,
          questionNumber: q.questionNumber || idx + 1,
          acceptedAnswers: [],
        }))
      : [
          {
            id: createClientId("speaking-q"),
            questionNumber: 1,
            prompt: "",
            promptDoc: null,
            acceptedAnswers: [],
            points: 1,
            mediaIds: [],
          },
        ]

  const syncedGroup: BuilderQuestionGroup = {
    id: existingGroup?.id ?? createClientId("speaking-grp"),
    groupType,
    instructions: existingGroup?.instructions ?? section.instructions ?? "",
    instructionsDoc: existingGroup?.instructionsDoc ?? section.instructionsDoc ?? null,
    config: mergedConfig,
    media: existingGroup?.media ?? [],
    questions: seededQuestions,
  }

  return {
    ...section,
    part: safePart,
    questionGroups: [syncedGroup],
  }
}

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

export function sanitizeSpeakingSupport(
  support: SpeakingSupport | null | undefined
): SpeakingSupport | undefined {
  if (!support) return undefined

  const cleaned: SpeakingSupport = {}

  if (typeof support.sampleAnswerText === "string" && support.sampleAnswerText.trim().length > 0) {
    cleaned.sampleAnswerText = support.sampleAnswerText
  }
  if (support.sampleAnswerDoc) {
    cleaned.sampleAnswerDoc = support.sampleAnswerDoc
  }
  if (
    typeof support.sampleAnswerAudioMediaId === "string" &&
    OBJECT_ID_REGEX.test(support.sampleAnswerAudioMediaId.trim())
  ) {
    cleaned.sampleAnswerAudioMediaId = support.sampleAnswerAudioMediaId.trim()
  }
  if (Array.isArray(support.sampleSentenceTimings) && support.sampleSentenceTimings.length > 0) {
    const validTimings = support.sampleSentenceTimings.filter(
      (t) =>
        typeof t?.start === "number" &&
        Number.isFinite(t.start) &&
        t.start >= 0 &&
        typeof t?.end === "number" &&
        Number.isFinite(t.end) &&
        t.end >= t.start
    )
    if (validTimings.length > 0) {
      cleaned.sampleSentenceTimings = validTimings.map((t) => ({
        start: t.start,
        end: t.end,
      }))
    }
  }
  if (support.builder) {
    const builder: NonNullable<SpeakingSupport["builder"]> = {}
    if (typeof support.builder.directAnswer === "string" && support.builder.directAnswer.trim()) {
      builder.directAnswer = support.builder.directAnswer
    }
    if (typeof support.builder.reason === "string" && support.builder.reason.trim()) {
      builder.reason = support.builder.reason
    }
    if (typeof support.builder.example === "string" && support.builder.example.trim()) {
      builder.example = support.builder.example
    }
    if (typeof support.builder.conclusion === "string" && support.builder.conclusion.trim()) {
      builder.conclusion = support.builder.conclusion
    }
    if (Object.keys(builder).length > 0) {
      cleaned.builder = builder
    }
  }
  if (Array.isArray(support.suggestedVocabulary)) {
    const vocab = support.suggestedVocabulary
      .map((v) => v.trim())
      .filter((v) => v.length > 0)
      .slice(0, 12)
    if (vocab.length > 0) {
      cleaned.suggestedVocabulary = vocab
    }
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined
}
