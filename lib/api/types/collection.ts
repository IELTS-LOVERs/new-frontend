import type { SkillType } from "./common"
import type { ExamKind, ExamScoringMode, IExamCurriculum } from "./exam"

export type CollectionCategory = string

export interface CollectionItem {
  _id: string
  name: string
  parentId?: string | null
  description?: string
  bannerUrl?: string
  orderIndex: number
  isPremium?: boolean
  skills?: SkillType[]
  childCount?: number
  examCount: number
  readingCount: number
  listeningCount: number
  writingCount: number
  speakingCount?: number
  createdAt: string
  updatedAt: string
}

export interface CollectionTreeNode {
  _id: string
  name: string
  description?: string
  bannerUrl?: string
  orderIndex: number
  isPremium?: boolean
  skills?: SkillType[]
  examCount: number
  directExamCount: number
  readingCount: number
  listeningCount: number
  writingCount: number
  speakingCount?: number
  children: Array<{
    _id: string
    name: string
    parentId: string
    description?: string
    bannerUrl?: string
    orderIndex: number
    isPremium?: boolean
    skills?: SkillType[]
    examCount: number
    readingCount: number
    listeningCount: number
    writingCount: number
    speakingCount?: number
  }>
}

export interface CollectionDetailExam {
  _id: string
  title: string
  kind: ExamKind
  scoringMode: ExamScoringMode
  status: "draft" | "published" | "closed"
  durationMinutes: number
  sections: Array<{
    _id: string
    skill: SkillType
    part: number
    title?: string
  }>
  curriculum?: IExamCurriculum
  createdAt: string
  updatedAt: string
}

export interface CollectionDetailResponse {
  collection: {
    _id: string
    name: string
    parentId?: string | null
    description?: string
    bannerUrl?: string
    orderIndex: number
    isPremium?: boolean
    skills?: SkillType[]
    createdBy: string
    createdAt: string
    updatedAt: string
  }
  exams: CollectionDetailExam[]
}
