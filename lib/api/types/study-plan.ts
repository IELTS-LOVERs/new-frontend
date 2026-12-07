import type { SkillType } from "./common"

export interface StudyPlanItemDto {
  id: string
  skill: SkillType
  groupType?: string
  writingTaskType?: string
  part?: number
  targetCount: number
  minutesEach: number
  reason: string
  suggestedExamIds: string[]
  completedCountSnapshot?: number
}

export interface StudyPlanWeekDto {
  index: number
  startDate: string
  endDate: string
  label: string
  items: StudyPlanItemDto[]
}

export interface StudyPlanInputs {
  targetBand: number
  examDate: string
  weeklyHours: number
  preferredDays: number[]
  focusSkills: SkillType[]
}

export interface StudyPlanBaseline {
  placementResultId: string | null
  bands: Partial<Record<SkillType, number>>
  generatedAt: string
}

export interface StudyPlanDto {
  id: string
  userId: string
  status: "active" | "archived"
  inputs: StudyPlanInputs
  baseline: StudyPlanBaseline
  weeks: StudyPlanWeekDto[]
  algorithmVersion: string
  createdAt: string
  updatedAt: string
}

export interface StudyPlanItemProgressDto {
  itemId: string
  weekIndex: number
  completedCount: number
  targetCount: number
}

export interface CurrentStudyPlanResponse {
  plan: StudyPlanDto | null
  currentWeekIndex: number | null
  isExpiredCycle: boolean
  progress: StudyPlanItemProgressDto[]
}

export interface CreateStudyPlanPayload {
  targetBand: number
  examDate: string
  weeklyHours: number
  preferredDays: number[]
  focusSkills?: SkillType[]
}

export interface CreateStudyPlanResponse {
  plan: StudyPlanDto
}
