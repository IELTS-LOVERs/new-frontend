import type { AiFeature, AiUsageGroupBy, FreeTierAccessMode } from "@/lib/api/types/ai"

export const AI_FEATURE_LABELS: Record<AiFeature, string> = {
  writing_feedback: "Chấm Writing AI",
  speaking_feedback: "Chấm Speaking AI",
  dictionary_ai: "Tra từ điển AI",
  exam_import: "Nhập đề từ PDF/DOCX",
}

export const AI_FEATURE_DESCRIPTIONS: Record<AiFeature, string> = {
  writing_feedback: "Nhận xét Task 1 & Task 2 theo 4 tiêu chí IELTS",
  speaking_feedback: "Nghe ngữ điệu, phát âm và bóc băng câu trả lời",
  dictionary_ai: "Giải nghĩa ngữ cảnh & gợi ý collocation",
  exam_import: "Bóc cấu trúc đề thi từ tệp PDF hoặc DOCX",
}

export const FREE_TIER_POLICY_LABELS: Record<FreeTierAccessMode, string> = {
  limited_free: "Cho dùng giới hạn miễn phí",
  pro_only: "Chỉ tài khoản Nâng cao (PRO)",
}

export const USAGE_GROUP_BY_LABELS: Record<AiUsageGroupBy, string> = {
  day: "Theo ngày",
  feature: "Theo tính năng",
  user: "Theo người dùng",
}

export function formatVnDateTime(value?: string | null): string {
  if (!value) return "Chưa có dữ liệu"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Chưa có dữ liệu"
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date)
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(4)}`
}

export function getDefaultUsageDateRange(): { from: string; to: string } {
  const now = new Date()
  const vnToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000)
  const vnFrom = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(sevenDaysAgo)
  return { from: vnFrom, to: vnToday }
}
