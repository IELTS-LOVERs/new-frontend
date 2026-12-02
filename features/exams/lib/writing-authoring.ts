import { createClientId } from "@/lib/utils"
import type { BuilderQuestionGroup, BuilderSection } from "@/lib/api/types"

export const DEFAULT_WRITING_TASK_1_INSTRUCTIONS =
  "Summarise the information by selecting and reporting the main features and make comparisons where relevant.\n\nWrite at least 150 words."

export const DEFAULT_WRITING_TASK_2_INSTRUCTIONS =
  "You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words."

export function defaultWritingInstructions(part: number): string {
  return part === 2
    ? DEFAULT_WRITING_TASK_2_INSTRUCTIONS
    : DEFAULT_WRITING_TASK_1_INSTRUCTIONS
}

/**
 * Keeps Writing sections structurally synced with a single backing
 * `writing_task_1` / `writing_task_2` group so teachers only author
 * Section Title, Task number, Prompt, Instructions, Subtype, and Illustration.
 */
export function ensureWritingSectionGroup(section: BuilderSection): BuilderSection {
  if (section.skill !== "writing") return section

  const isTask2 = section.part === 2
  const groupType = isTask2 ? "writing_task_2" : "writing_task_1"
  const minWords = isTask2 ? 250 : 150

  const existingGroup = section.questionGroups?.[0]
  const existingQuestion = existingGroup?.questions?.[0]

  const imageMediaIds = (section.media ?? []).some((m) => m.type === "image")
    ? (section.media ?? []).filter((m) => m.type === "image").map((m) => m.id)
    : (existingQuestion?.mediaIds ?? section.mediaIds ?? [])

  const firstImageId = imageMediaIds[0] || (existingGroup?.config?.imageMediaId as string | undefined)
  const resolvedPrompt =
    (section.passageText ?? "").trim().length > 0 || section.passageDoc
      ? (section.passageText ?? "")
      : (existingQuestion?.prompt ?? "")
  const resolvedPromptDoc = section.passageDoc ?? existingQuestion?.promptDoc ?? null
  const resolvedInstructions =
    (section.instructions ?? "").trim().length > 0
      ? (section.instructions ?? "")
      : existingGroup?.instructions?.trim()
        ? existingGroup.instructions
        : defaultWritingInstructions(section.part)

  const syncedGroup: BuilderQuestionGroup = {
    id: existingGroup?.id ?? createClientId("writing-grp"),
    groupType,
    instructions: resolvedInstructions,
    instructionsDoc: section.instructionsDoc ?? existingGroup?.instructionsDoc ?? null,
    config: {
      ...(existingGroup?.config ?? {}),
      minWords,
      ...(firstImageId ? { imageMediaId: firstImageId } : {}),
    },
    media:
      (section.media ?? []).filter((m) => m.type === "image").length > 0
        ? (section.media ?? []).filter((m) => m.type === "image")
        : (existingGroup?.media ?? []),
    questions: [
      {
        id: existingQuestion?.id ?? createClientId("writing-q"),
        questionNumber: existingQuestion?.questionNumber ?? 1,
        prompt: resolvedPrompt,
        promptDoc: resolvedPromptDoc,
        acceptedAnswers: [],
        points: existingQuestion?.points ?? 1,
        mediaIds: firstImageId ? Array.from(new Set([firstImageId, ...imageMediaIds])) : imageMediaIds,
      },
    ],
  }

  return {
    ...section,
    instructions: resolvedInstructions,
    passageText: resolvedPrompt,
    passageDoc: resolvedPromptDoc,
    questionGroups: [syncedGroup],
  }
}
