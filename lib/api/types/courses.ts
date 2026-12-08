import type { RichDoc, SkillType } from "./common"

export type CourseAccessModel = "pro_included" | "standalone" | "pro_or_standalone"
export type CourseUnlockMode = "free_order" | "sequential"
export type CourseStatus = "draft" | "published" | "archived"
export type CourseLessonStatus = "draft" | "published"
export type CourseDocCategory = "class_material" | "homework" | "slide"
export type CourseVideoProvider = "youtube" | "vimeo"
export type CourseEnrollmentStatus = "active" | "expired" | "revoked"
export type CourseEnrollmentSource = "admin" | "vietqr" | "pro"

export interface CourseStats {
  enrolledCount: number
  lessonCount: number
  totalDurationSec: number
}

export interface CourseEnrollmentSummary {
  status: CourseEnrollmentStatus
  source: CourseEnrollmentSource
  expiresAt: string | null
  completedLessonsCount: number
  progressPct: number
  lastLessonId: string | null
}

export interface PublicCourseItem {
  id: string
  slug: string
  title: string
  subtitle: string | null
  levelTag: string | null
  skills: SkillType[]
  outcomes: string[]
  coverUrl: string | null
  accessModel: CourseAccessModel
  priceVnd: number | null
  defaultDurationDays: number | null
  unlockMode: CourseUnlockMode
  stats: CourseStats
  hasAccess: boolean
  myEnrollment: CourseEnrollmentSummary | null
}

export interface CourseDocumentDto {
  id: string
  title: string
  category: CourseDocCategory
  pageCount: number | null
  mediaId?: string
}

export interface PublicCourseLessonSummary {
  id: string
  chapterId: string
  title: string
  order: number
  isFreePreview: boolean
  isLocked: boolean
  isCompleted: boolean
  requirePracticeSubmit: boolean
  practiceExamId: string | null
  video: {
    provider: CourseVideoProvider
    durationSec: number | null
    completionThresholdPct: number
    sourceUrl?: string
    videoId?: string
  } | null
  documents: CourseDocumentDto[]
}

export interface PublicCourseChapter {
  id: string
  title: string
  summary: string | null
  order: number
  lessons: PublicCourseLessonSummary[]
}

export interface PublicCourseDetail extends PublicCourseItem {
  descriptionDoc: RichDoc | null
  descriptionText: string
  status: CourseStatus
  chapters: PublicCourseChapter[]
}

export interface CourseSyllabusLessonItem {
  id: string
  title: string
  order: number
  isFreePreview: boolean
  isLocked: boolean
  isCompleted: boolean
  durationSec: number | null
}

export interface CourseSyllabusChapterItem {
  id: string
  title: string
  order: number
  lessons: CourseSyllabusLessonItem[]
}

export interface CourseLessonProgressDto {
  watchedSec: number
  maxWatchedSec: number
  videoCompleted: boolean
  practiceSubmitted: boolean
  personalNote: string
  completedAt: string | null
}

export interface CourseLessonDetail {
  course: {
    id: string
    slug: string
    title: string
    unlockMode: CourseUnlockMode
    accessModel: CourseAccessModel
    hasAccess: boolean
    progressPct: number
    completedLessonsCount: number
  }
  lesson: {
    id: string
    courseId: string
    chapterId: string
    title: string
    order: number
    isFreePreview: boolean
    video: {
      provider: CourseVideoProvider
      sourceUrl: string
      videoId: string
      durationSec: number | null
      completionThresholdPct: number
    } | null
    documents: CourseDocumentDto[]
    practiceExam: {
      id: string
      title: string
      isPublished: boolean
      requirePracticeSubmit: boolean
    } | null
    summaryDoc: RichDoc | null
    summaryText: string | null
  }
  progress: CourseLessonProgressDto | null
  prevLessonId: string | null
  nextLessonId: string | null
  chapters: CourseSyllabusChapterItem[]
}

export interface UpdateCourseLessonProgressPayload {
  watchedSec?: number
  videoCompleted?: boolean
  markCompleted?: boolean
  personalNote?: string | null
}

export interface UpdateCourseLessonProgressResponse {
  progress: CourseLessonProgressDto
  completedLessonsCount: number
  enrollmentProgressPct: number
}

// Teacher Course Builder DTOs
export interface TeacherCourseSummary {
  id: string
  slug: string
  title: string
  subtitle: string | null
  levelTag: string | null
  skills: SkillType[]
  accessModel: CourseAccessModel
  priceVnd: number | null
  defaultDurationDays: number | null
  unlockMode: CourseUnlockMode
  status: CourseStatus
  stats: CourseStats
  sortOrder: number
  createdBy: string
  updatedAt: string
}

export interface TeacherCourseLessonDto {
  id: string
  chapterId: string
  title: string
  order: number
  isFreePreview: boolean
  video: {
    provider: CourseVideoProvider
    sourceUrl: string
    videoId: string
    durationSec?: number | null
    completionThresholdPct: number
  } | null
  documents: Array<{
    id: string
    title: string
    category: CourseDocCategory
    mediaId: string
    pageCount: number | null
  }>
  practiceExamId: string | null
  requirePracticeSubmit: boolean
  summaryDoc: RichDoc | null
  summaryText: string | null
  status: CourseLessonStatus
}

export interface TeacherCourseChapterDto {
  id: string
  title: string
  summary: string | null
  order: number
  lessons: TeacherCourseLessonDto[]
}

export interface TeacherCourseDetail {
  id: string
  slug: string
  title: string
  subtitle: string | null
  descriptionDoc: RichDoc | null
  descriptionText: string
  outcomes: string[]
  coverMediaId: string | null
  coverUrl: string | null
  levelTag: string | null
  skills: SkillType[]
  accessModel: CourseAccessModel
  priceVnd: number | null
  defaultDurationDays: number | null
  unlockMode: CourseUnlockMode
  status: CourseStatus
  stats: CourseStats
  sortOrder: number
  chapters: TeacherCourseChapterDto[]
}

export interface CreateTeacherCoursePayload {
  slug: string
  title: string
  subtitle?: string | null
  descriptionDoc?: RichDoc | null
  descriptionText?: string
  outcomes?: string[]
  coverMediaId?: string | null
  levelTag?: string | null
  skills?: SkillType[]
  accessModel?: CourseAccessModel
  priceVnd?: number | null
  defaultDurationDays?: number | null
  unlockMode?: CourseUnlockMode
  status?: CourseStatus
  sortOrder?: number
}

export type UpdateTeacherCoursePayload = Partial<CreateTeacherCoursePayload>

export interface CreateCourseChapterPayload {
  title: string
  summary?: string | null
  order?: number
}

export type UpdateCourseChapterPayload = Partial<CreateCourseChapterPayload>

export interface CourseLessonVideoInput {
  provider?: CourseVideoProvider
  sourceUrl: string
  videoId?: string
  durationSec?: number
  completionThresholdPct?: number
}

export interface CourseLessonDocumentInput {
  _id?: string
  title: string
  category: CourseDocCategory
  mediaId: string
  pageCount?: number
}

export interface CreateCourseLessonPayload {
  chapterId: string
  title: string
  order?: number
  isFreePreview?: boolean
  video?: CourseLessonVideoInput | null
  documents?: CourseLessonDocumentInput[]
  practiceExamId?: string | null
  requirePracticeSubmit?: boolean
  summaryDoc?: RichDoc | null
  summaryText?: string | null
  status?: CourseLessonStatus
}

export type UpdateCourseLessonPayload = Partial<CreateCourseLessonPayload>

export interface CourseEnrollmentRow {
  id: string
  userId: string
  studentName: string
  studentEmail: string
  status: CourseEnrollmentStatus
  source: CourseEnrollmentSource
  enrolledAt: string
  expiresAt: string | null
  completedLessonsCount: number
  progressPct: number
  lastLessonId: string | null
  lastLessonTitle: string | null
  lastAccessedAt: string | null
}

export interface GrantCourseEnrollmentPayload {
  studentIds?: string[]
  classId?: string
  durationDays?: number | null
}

export interface UpdateCourseEnrollmentPayload {
  expiresAt?: string | null
  status?: CourseEnrollmentStatus
}
