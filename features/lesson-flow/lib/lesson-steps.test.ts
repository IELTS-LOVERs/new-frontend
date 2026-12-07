import { describe, expect, it } from "vitest"
import cases from "./lesson-steps.cases.json"
import {
  computeLessonSteps,
  LESSON_STEP_LABEL,
  type ComputeLessonStepsContext,
  type ComputeLessonStepsExamInput,
  type LessonStepKey,
} from "./lesson-steps"

interface LessonStepsCase {
  name: string
  exam: ComputeLessonStepsExamInput
  ctx: ComputeLessonStepsContext
  expected: LessonStepKey[]
}

describe("computeLessonSteps (FE parity)", () => {
  for (const testCase of cases as LessonStepsCase[]) {
    it(testCase.name, () => {
      expect(computeLessonSteps(testCase.exam, testCase.ctx)).toEqual(testCase.expected)
    })
  }

  it("exposes Vietnamese labels for every LessonStepKey", () => {
    const keys: LessonStepKey[] = [
      "pre_vocabulary",
      "attempt",
      "dictation",
      "resources",
      "post_vocabulary",
    ]
    for (const key of keys) {
      expect(LESSON_STEP_LABEL[key]).toBeTruthy()
    }
  })
})
