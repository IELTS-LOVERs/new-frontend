import type { SkillType } from "./common"

export type PlacementInvitationStatus =
  | "assigned"
  | "in_progress"
  | "completed"
  | "revoked"

export interface PlacementGroupTypeStat {
  skill: "listening" | "reading"
  groupType: string
  correct: number
  total: number
  accuracyPct: number
}

export interface PlacementBandEstimate {
  band: number
  isEstimate: boolean
}

export interface PlacementEstimatedBands {
  listening?: PlacementBandEstimate
  reading?: PlacementBandEstimate
  writing?: number
  speaking?: number
}

export interface PlacementResultDto {
  id: string
  userId: string
  attemptId: string
  examId: string
  invitationId: string | null
  groupTypeStats: PlacementGroupTypeStat[]
  weakGroupTypes: string[]
  estimatedBands: PlacementEstimatedBands
  syncedToEntranceMilestoneAt: string | null
  visibleToStudent: boolean
  createdAt: string
}

export interface CurrentPlacementInvitation {
  id: string
  status: "assigned" | "in_progress"
  attemptId: string | null
  intakeCompletedAt: string | null
  showScoreAfterSubmit: boolean
  exam: {
    id: string
    title: string
    durationMinutes: number
    skills: SkillType[]
  }
  targetClassName?: string
}

export interface PlacementIntakeDefaults {
  fullName: string
  classLevelLabel: string | null
  phone: string | null
  parentPhone: string | null
  targetBand: number | null
  examDate: string | null
}

export interface CurrentPlacementResponse {
  invitation: CurrentPlacementInvitation | null
  intakeDefaults: PlacementIntakeDefaults
  latestResult: PlacementResultDto | null
}

export interface StartPlacementPayload {
  fullName: string
  classLevelLabel: string
  phone?: string | null
  parentPhone: string
  targetBand: number
  examDate: string
}

export interface StartPlacementResponse {
  attemptId: string
  examId: string
  startedAt: string
  expiresAt: string
  remainingSeconds: number
  status: "in_progress" | "submitted" | "expired"
}

export interface PlacementInvitationDto {
  id: string
  studentId: string
  examId: string
  targetClassId: string | null
  assignedBy: string
  status: PlacementInvitationStatus
  intakeCompletedAt: string | null
  attemptId: string | null
  showScoreAfterSubmit: boolean
  note: string | null
  createdAt: string
  updatedAt: string
}

export interface TeacherPlacementInvitationItem {
  id: string
  status: PlacementInvitationStatus
  showScoreAfterSubmit: boolean
  note: string | null
  intakeCompletedAt: string | null
  attemptId: string | null
  createdAt: string
  updatedAt: string
  student: {
    id: string
    fullName: string
    email: string
    phone: string | null
    parentPhone: string | null
    classLevelLabel: string | null
    targetBand: number | null
    examDate: string | null
    entranceScores: {
      testDate: string | null
      listening: number | null
      reading: number | null
      writing: number | null
      speaking: number | null
    }
  } | null
  exam: {
    id: string
    title: string
    durationMinutes: number
  } | null
  targetClass: {
    id: string
    name: string
    code: string
  } | null
  assignedBy: {
    id: string
    fullName: string
  } | null
  result: PlacementResultDto | null
}

export interface ListPlacementInvitationsParams {
  status?: PlacementInvitationStatus
  classId?: string
  examId?: string
  search?: string
  page?: number
  limit?: number
}

export interface ListPlacementInvitationsResponse {
  items: TeacherPlacementInvitationItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreatePlacementInvitationsPayload {
  studentIds: string[]
  examId: string
  targetClassId?: string | null
  showScoreAfterSubmit?: boolean
  note?: string | null
}

export interface CreatePlacementInvitationsResponse {
  created: number
  skipped: number
}

export interface UpdatePlacementInvitationPayload {
  action: "revoke" | "reopen"
}
