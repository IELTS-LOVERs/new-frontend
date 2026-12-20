"use client"

import * as React from "react"
import type { CandidateExam, CandidateQuestionGroup, CandidateQuestionItem, CandidateSection } from "@/lib/api/types"

export type SpeakingMockStep =
  | "MicCheck"
  | "PartIntro"
  | "QuestionShow"
  | "Recording"
  | "Part2Prep"
  | "Part2Speak"
  | "FlushQueue"
  | "Submit"

export interface SpeakingFlattenedStepQuestion {
  part: 1 | 2 | 3
  section: CandidateSection
  group: CandidateQuestionGroup
  question: CandidateQuestionItem
  prepTimeSeconds: number
  speakTimeSeconds: number
  answerTimeSeconds: number
  cueCard?: string
  bulletPoints?: string[]
  introAudioUrl?: string | null
  questionAudioUrl?: string | null
}

export interface UseSpeakingSessionOptions {
  exam: CandidateExam
  answeredQuestionIds?: ReadonlySet<string>
  onStartRecording: (questionId: string, part: 1 | 2 | 3) => Promise<boolean | void>
  onStopAndQueue: (questionId: string, part: 1 | 2 | 3) => Promise<void>
  onFlushQueue: () => Promise<{ pendingCount: number; timedOut: boolean }>
  onSubmitAttempt: () => Promise<void>
}

function buildSpeakingQueue(exam: CandidateExam): SpeakingFlattenedStepQuestion[] {
  const speakingSections = (exam.sections ?? [])
    .filter((s) => s.skill === "speaking")
    .sort((a, b) => (a.part ?? 1) - (b.part ?? 1))

  const items: SpeakingFlattenedStepQuestion[] = []
  for (const section of speakingSections) {
    const part = (section.part === 2 ? 2 : section.part === 3 ? 3 : 1) as 1 | 2 | 3
    for (const group of section.questionGroups ?? []) {
      const cfg = group.config ?? {}
      const prepTimeSeconds =
        typeof cfg.prepTimeSeconds === "number" && cfg.prepTimeSeconds > 0
          ? cfg.prepTimeSeconds
          : 60
      const speakTimeSeconds =
        typeof cfg.speakTimeSeconds === "number" && cfg.speakTimeSeconds > 0
          ? cfg.speakTimeSeconds
          : 120
      const answerTimeSeconds =
        typeof cfg.answerTimeSeconds === "number" && cfg.answerTimeSeconds > 0
          ? cfg.answerTimeSeconds
          : part === 3
            ? 60
            : 30
      const cueCard = typeof cfg.cueCard === "string" ? cfg.cueCard : undefined
      const bulletPoints = Array.isArray(cfg.bulletPoints)
        ? cfg.bulletPoints.filter((b): b is string => typeof b === "string" && b.trim().length > 0)
        : undefined
      const introAudioUrl =
        typeof cfg.introAudioUrl === "string" ? cfg.introAudioUrl : null

      for (const question of group.questions ?? []) {
        const questionAudioUrl =
          question.media?.find((m) => m.type === "audio" && m.url)?.url ?? null
        items.push({
          part,
          section,
          group,
          question,
          prepTimeSeconds,
          speakTimeSeconds,
          answerTimeSeconds,
          cueCard,
          bulletPoints,
          introAudioUrl,
          questionAudioUrl,
        })
      }
    }
  }
  return items
}

export function useSpeakingSession({
  exam,
  answeredQuestionIds,
  onStartRecording,
  onStopAndQueue,
  onFlushQueue,
  onSubmitAttempt,
}: UseSpeakingSessionOptions) {
  const queue = React.useMemo(() => buildSpeakingQueue(exam), [exam])

  const [step, setStep] = React.useState<SpeakingMockStep>("MicCheck")
  const [cursor, setCursor] = React.useState(0)
  const [stepSecondsLeft, setStepSecondsLeft] = React.useState(0)
  const [flushInfo, setFlushInfo] = React.useState<{
    pendingCount: number
    timedOut: boolean
  } | null>(null)

  const stepRef = React.useRef(step)
  const cursorRef = React.useRef(cursor)
  const advancingRef = React.useRef(false)
  const callbacksRef = React.useRef({
    onStartRecording,
    onStopAndQueue,
    onFlushQueue,
    onSubmitAttempt,
  })

  React.useEffect(() => {
    stepRef.current = step
    cursorRef.current = cursor
  }, [step, cursor])

  React.useEffect(() => {
    callbacksRef.current = {
      onStartRecording,
      onStopAndQueue,
      onFlushQueue,
      onSubmitAttempt,
    }
  }, [onStartRecording, onStopAndQueue, onFlushQueue, onSubmitAttempt])

  const currentItem = queue[cursor] ?? null

  const runFlushAndSubmit = React.useCallback(async () => {
    setStep("FlushQueue")
    stepRef.current = "FlushQueue"
    const res = await callbacksRef.current.onFlushQueue()
    setFlushInfo(res)
    await callbacksRef.current.onSubmitAttempt()
    setStep("Submit")
    stepRef.current = "Submit"
  }, [])

  const advanceAfterQuestion = React.useCallback(
    async (completedIndex: number) => {
      const nextIdx = queue.findIndex((item, index) =>
        index > completedIndex && !answeredQuestionIds?.has(item.question.id)
      )
      if (nextIdx < 0) {
        await runFlushAndSubmit()
        return
      }
      const prevPart = queue[completedIndex]?.part
      const nextItem = queue[nextIdx]
      setCursor(nextIdx)
      cursorRef.current = nextIdx
      if (nextItem.part !== prevPart) {
        setStep("PartIntro")
        stepRef.current = "PartIntro"
      } else {
        setStep("QuestionShow")
        stepRef.current = "QuestionShow"
      }
    },
    [answeredQuestionIds, queue, runFlushAndSubmit]
  )

  const completeMicCheck = React.useCallback(() => {
    if (stepRef.current !== "MicCheck") return
    const firstUnanswered = queue.findIndex((item) => !answeredQuestionIds?.has(item.question.id))
    if (firstUnanswered < 0) {
      void runFlushAndSubmit()
      return
    }
    setCursor(firstUnanswered)
    cursorRef.current = firstUnanswered
    setStep("PartIntro")
    stepRef.current = "PartIntro"
  }, [answeredQuestionIds, queue, runFlushAndSubmit])

  const beginPart = React.useCallback(() => {
    const item = queue[cursorRef.current]
    if (!item) return
    if (item.part === 2) {
      setStep("Part2Prep")
      stepRef.current = "Part2Prep"
      setStepSecondsLeft(item.prepTimeSeconds)
    } else {
      setStep("QuestionShow")
      stepRef.current = "QuestionShow"
    }
  }, [queue])

  const beginQuestionRecording = React.useCallback(async () => {
    const item = queue[cursorRef.current]
    if (!item || advancingRef.current || stepRef.current !== "QuestionShow") return
    advancingRef.current = true
    try {
      if (await callbacksRef.current.onStartRecording(item.question.id, item.part) === false) return
    if (item.part === 2) {
      setStep("Part2Speak")
      stepRef.current = "Part2Speak"
      setStepSecondsLeft(item.speakTimeSeconds)
    } else {
      setStep("Recording")
      stepRef.current = "Recording"
      setStepSecondsLeft(item.answerTimeSeconds)
    }
    } finally {
      advancingRef.current = false
    }
  }, [queue])

  const startPart2Speaking = React.useCallback(async () => {
    if (advancingRef.current) return
    const item = queue[cursorRef.current]
    if (!item || item.part !== 2) return
    if (stepRef.current !== "Part2Prep") return
    advancingRef.current = true
    try {
      if (await callbacksRef.current.onStartRecording(item.question.id, 2) === false) return
      setStep("Part2Speak")
      stepRef.current = "Part2Speak"
      setStepSecondsLeft(item.speakTimeSeconds)
    } finally {
      advancingRef.current = false
    }
  }, [queue])

  const finishCurrentRecording = React.useCallback(async () => {
    if (advancingRef.current) return
    const item = queue[cursorRef.current]
    if (!item) return
    if (stepRef.current !== "Recording" && stepRef.current !== "Part2Speak") {
      return
    }
    advancingRef.current = true
    try {
      await callbacksRef.current.onStopAndQueue(item.question.id, item.part)
      await advanceAfterQuestion(cursorRef.current)
    } finally {
      advancingRef.current = false
    }
  }, [advanceAfterQuestion, queue])

  // Countdown tick for timed steps: Recording, Part2Prep, Part2Speak
  React.useEffect(() => {
    const isTimed =
      step === "Recording" || step === "Part2Prep" || step === "Part2Speak"
    if (!isTimed) return

    const timer = setInterval(() => {
      setStepSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (stepRef.current === "Part2Prep") {
            void startPart2Speaking()
          } else if (
            stepRef.current === "Recording" ||
            stepRef.current === "Part2Speak"
          ) {
            void finishCurrentRecording()
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [step, startPart2Speaking, finishCurrentRecording])

  return {
    step,
    queue,
    cursor,
    totalQuestions: queue.length,
    currentItem,
    currentPart: currentItem?.part ?? null,
    currentQuestion: currentItem?.question ?? null,
    stepSecondsLeft,
    flushInfo,
    completeMicCheck,
    beginPart,
    beginQuestionRecording,
    startPart2Speaking,
    finishCurrentRecording,
  }
}
