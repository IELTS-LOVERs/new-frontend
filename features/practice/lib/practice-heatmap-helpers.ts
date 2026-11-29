import type { PracticeHeatmapDay } from "@/lib/api/types"

export const HEATMAP_MONTH_NAMES = [
  "Th 1",
  "Th 2",
  "Th 3",
  "Th 4",
  "Th 5",
  "Th 6",
  "Th 7",
  "Th 8",
  "Th 9",
  "Th 10",
  "Th 11",
  "Th 12",
]

export interface HeatmapMonthLabel {
  label: string
  weekIndex: number
}

export interface ComputedHeatmapGrid {
  weeks: Array<Array<PracticeHeatmapDay | null>>
  monthLabels: HeatmapMonthLabel[]
  totalPractices: number
  activeDays: number
}

export function getUtcDay(dateStr: string): number {
  const d = new Date(`${dateStr}T12:00:00Z`)
  return d.getUTCDay()
}

export function formatDateDisplayVi(dateStr: string): string {
  const [y, m, d] = dateStr.split("-")
  return `${d}/${m}/${y}`
}

export function getDayOfWeekNameVi(dayIndex: number): string {
  switch (dayIndex) {
    case 0:
      return "Chủ nhật"
    case 1:
      return "Thứ hai"
    case 2:
      return "Thứ ba"
    case 3:
      return "Thứ tư"
    case 4:
      return "Thứ năm"
    case 5:
      return "Thứ sáu"
    case 6:
      return "Thứ bảy"
    default:
      return ""
  }
}

export function computeHeatmapGrid(
  days: readonly PracticeHeatmapDay[]
): ComputedHeatmapGrid {
  if (days.length === 0) {
    return {
      weeks: [],
      monthLabels: [],
      totalPractices: 0,
      activeDays: 0,
    }
  }

  let totalPractices = 0
  let activeDays = 0
  const weeks: Array<Array<PracticeHeatmapDay | null>> = []
  let currentWeek: Array<PracticeHeatmapDay | null> = new Array(7).fill(null)

  const firstDayIndex = getUtcDay(days[0].date)
  for (let i = 0; i < firstDayIndex; i++) {
    currentWeek[i] = null
  }

  for (const day of days) {
    const lCount = day.listening || 0
    const rCount = day.reading || 0
    const wCount = day.writing || 0
    const dayAttempts = day.attemptsCount ?? lCount + rCount + wCount
    totalPractices += dayAttempts
    if (dayAttempts > 0) {
      activeDays += 1
    }

    const dayIndex = getUtcDay(day.date)
    currentWeek[dayIndex] = day

    if (dayIndex === 6) {
      weeks.push(currentWeek)
      currentWeek = new Array(7).fill(null)
    }
  }

  if (currentWeek.some((d) => d !== null)) {
    weeks.push(currentWeek)
  }

  const monthLabels: HeatmapMonthLabel[] = []
  let lastWeekTagged = -999

  for (let w = 0; w < weeks.length; w++) {
    const week = weeks[w]
    const startOfMonth = week.find((d) => {
      if (!d) return false
      const dayNum = parseInt(d.date.split("-")[2], 10)
      return dayNum <= 7
    })

    if (startOfMonth) {
      const monthNum = parseInt(startOfMonth.date.split("-")[1], 10) - 1
      if (w - lastWeekTagged >= 3) {
        monthLabels.push({
          label: HEATMAP_MONTH_NAMES[monthNum],
          weekIndex: w,
        })
        lastWeekTagged = w
      }
    } else if (w === 0 && weeks.length > 0) {
      const firstSlot = week.find((d) => d !== null)
      if (firstSlot) {
        const dayNum = parseInt(firstSlot.date.split("-")[2], 10)
        if (dayNum <= 15) {
          const monthNum = parseInt(firstSlot.date.split("-")[1], 10) - 1
          monthLabels.push({
            label: HEATMAP_MONTH_NAMES[monthNum],
            weekIndex: 0,
          })
          lastWeekTagged = 0
        }
      }
    }
  }

  return {
    weeks,
    monthLabels,
    totalPractices,
    activeDays,
  }
}

export function getHeatmapCellClass(day: PracticeHeatmapDay | null): string {
  if (!day || (day.status === "none" && (day.writing ?? 0) === 0)) {
    return "bg-bg-subtle border border-border hover:border-border-strong"
  }
  if (day.status === "both") {
    return "bg-[var(--brand-navy)] border border-[var(--brand-navy)] text-white"
  }
  if (day.status === "listening_only") {
    return "bg-[var(--chart-1)] border border-[var(--chart-1)] text-white"
  }
  if (day.status === "reading_only") {
    return "bg-[var(--chart-2)] border border-[var(--chart-2)] text-white"
  }
  return "bg-[var(--chart-3)] border border-[var(--chart-3)] text-white"
}

export function getHeatmapStatusDotClass(day: PracticeHeatmapDay): string {
  if (day.status === "both") return "bg-[var(--brand-navy)]"
  if (day.status === "listening_only") return "bg-[var(--chart-1)]"
  if (day.status === "reading_only") return "bg-[var(--chart-2)]"
  return "bg-[var(--chart-3)]"
}

export function getHeatmapStatusLabel(day: PracticeHeatmapDay): string {
  if (day.status === "both") return "Hoàn thành cả Listening & Reading"
  if (day.status === "listening_only") return "Hoàn thành Listening"
  if (day.status === "reading_only") return "Hoàn thành Reading"
  return "Hoàn thành Writing"
}
