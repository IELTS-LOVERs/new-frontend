export type UserRole = "student" | "teacher" | "admin"
export type UserStatus = "pending" | "active" | "inactive" | "suspended" | "rejected"
export type AccountTier = "free" | "premium"
export type TeacherMode = "full" | "grader"

export interface TeacherProfile {
  mode: TeacherMode
  assignedClassIds: string[]
  assignedStudentIds: string[]
  canGradeWriting: boolean
  canGradeSpeaking: boolean
  canGradePaidRequests?: boolean
  updatedAt?: string | null
}

export interface TeacherProfileAssignedClass {
  id: string
  name: string
  code: string
  teacherName: string | null
}

export interface TeacherProfileAssignedStudent {
  id: string
  fullName: string
  email: string
}

export interface TeacherProfileDetail extends TeacherProfile {
  assignedClasses: TeacherProfileAssignedClass[]
  assignedStudents: TeacherProfileAssignedStudent[]
}

export interface UpdateTeacherProfilePayload {
  mode: TeacherMode
  assignedClassIds?: string[]
  assignedStudentIds?: string[]
  canGradeWriting?: boolean
  canGradeSpeaking?: boolean
  canGradePaidRequests?: boolean
}

export const MILESTONE_KEYS = [
  "entrance",
  "midterm_1",
  "final_1",
  "midterm_2",
  "final_course",
] as const

export type MilestoneKey = (typeof MILESTONE_KEYS)[number]

export interface StudentMilestoneEntry {
  milestoneKey: MilestoneKey
  label?: string | null
  testDate?: string | null
  listening?: number | null
  reading?: number | null
  writing?: number | null
  speaking?: number | null
  notes?: string | null
}

export interface User {
  id: string
  email: string
  fullName: string
  phone?: string | null
  parentPhone?: string | null
  classLevelLabel?: string | null
  tuitionFee?: string | null
  academicNotes?: string | null
  milestoneTests?: StudentMilestoneEntry[]
  daysToExam?: number | null
  isExamWithinTwoMonths?: boolean
  role: UserRole
  teacherProfile?: TeacherProfile
  targetBand?: number | null
  examDate?: string | null
  lastLoginAt?: string | null
  lastActiveAt?: string | null
  status: UserStatus
  accountTier?: AccountTier
  proExpiresAt?: string | null
  proTrialEndsAt?: string | null
  gradingCredits?: number
  hasGoogleLinked?: boolean
  approvedAt?: string | null
  rejectedReason?: string | null
  pendingClassCode?: string | null
  avatarMediaId?: string | null
  avatarUrl?: string | null
  warningCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface StudentWarning {
  id: string
  studentId: string
  issuedBy: string
  issuedByName?: string | null
  issuedByRole?: string | null
  classId?: string | null
  assignmentId?: string | null
  reason: string
  acknowledgedAt?: string | null
  createdAt: string
  updatedAt: string
}

export type SkillType = "listening" | "reading" | "writing" | "speaking"

// === Rich text (ProseMirror/TipTap JSON) ===
export interface RichTextMarkJSON {
  type: string
  attrs?: Record<string, unknown>
}

export interface RichTextNodeJSON {
  type: string
  attrs?: Record<string, unknown>
  content?: RichTextNodeJSON[]
  marks?: RichTextMarkJSON[]
  text?: string
}

export interface RichDoc {
  type: "doc"
  content?: RichTextNodeJSON[]
}

export type MediaType = "audio" | "image" | "document"

export interface MediaItem {
  id: string
  url: string
  type: MediaType
  originalName?: string
  mimeType?: string
  size?: number
}

export interface MediaAsset extends MediaItem {
  uploadedAt: string
  sizeLabel: string
  usageCount: number
  status: "ready" | "pending" | "failed"
}

export interface AntiCheatEvent {
  id?: string
  type:
    | "TAB_SWITCH"
    | "WINDOW_BLUR"
    | "FULLSCREEN_EXIT"
    | "RELOAD"
    | "COPY"
    | "PASTE"
    | "CUT"
    | "CONTEXT_MENU"
    | "INTERRUPTION"
  timestamp?: string
  metadata?: Record<string, unknown>
}
