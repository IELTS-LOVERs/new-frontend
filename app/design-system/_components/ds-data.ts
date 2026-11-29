import type { AreaTrendSeries, SkillBarItem } from "@/components/shared/charts"

export const DS_NAV_ITEMS = [
  { id: "foundations", label: "Nền tảng" },
  { id: "components", label: "Thành phần" },
  { id: "recipes", label: "Do & Don't" },
  { id: "surfaces", label: "Phòng thi" },
] as const

export const COLOR_ROLE_PAIRS = [
  { name: "Nền Workspace & Chữ chính", background: "background", foreground: "foreground" },
  { name: "Bề mặt Card & Chữ chính", background: "card", foreground: "card-foreground" },
  { name: "Popover & Chữ nổi", background: "popover", foreground: "popover-foreground" },
  { name: "Primary Sapphire & Chữ trắng", background: "primary", foreground: "primary-foreground" },
  { name: "Secondary & Chữ phụ", background: "secondary", foreground: "secondary-foreground" },
  { name: "Muted & Nhãn phụ", background: "muted", foreground: "muted-foreground" },
  { name: "Hover Accent & Chữ", background: "accent", foreground: "accent-foreground" },
  { name: "Cảnh báo lỗi trên nền Workspace", background: "background", foreground: "destructive" },
] as const

export const PALETTE_SWATCHES = [
  {
    name: "Workspace Canvas",
    token: "--bg-workspace",
    hexLight: "#F8F9FB",
    hexDark: "#0B0F17",
    role: "Nền làm việc dịu mắt, tách lớp bề mặt Card trắng",
    previewClass: "bg-background text-foreground border border-border",
  },
  {
    name: "Sidebar Chrome",
    token: "--bg-sidebar",
    hexLight: "#F2F4F7",
    hexDark: "#0B0F17",
    role: "Thanh điều hướng trái 224px độc lập theo vai trò",
    previewClass: "bg-sidebar text-sidebar-foreground border border-border",
  },
  {
    name: "Surface White",
    token: "--bg-surface",
    hexLight: "#FFFFFF",
    hexDark: "#151B26",
    role: "Bề mặt Card, Table, Form và khung biểu đồ",
    previewClass: "bg-surface text-foreground border border-border",
  },
  {
    name: "Sapphire Primary",
    token: "--primary",
    hexLight: "#1749B8",
    hexDark: "#6B9FFF",
    role: "Nút hành động chính, focus ring & trạng thái active",
    previewClass: "bg-primary text-primary-foreground",
  },
  {
    name: "Terracotta Brand Accent",
    token: "--brand-accent",
    hexLight: "#B83B14",
    hexDark: "#FB8964",
    role: "Đường mục tiêu biểu đồ & điểm nhấn học thuật (không tím)",
    previewClass: "bg-[var(--brand-accent)] text-[var(--brand-accent-foreground)]",
  },
  {
    name: "Exam Warm Ivory",
    token: ".exam-theme-cream",
    hexLight: "#FAF6EE",
    hexDark: "#111621",
    role: "Nền giấy đọc Reading & Writing giảm mỏi mắt trong phòng thi",
    previewClass: "bg-[#FAF6EE] text-[#1F242D] border border-[#E5DEC9]",
  },
] as const

export const SKILL_CHART_TOKENS = [
  { label: "Listening · Sapphire", token: "--chart-listening", hex: "#1749B8" },
  { label: "Reading · Deep Teal", token: "--chart-reading", hex: "#0F766E" },
  { label: "Writing · Terracotta", token: "--chart-writing", hex: "#B83B14" },
  { label: "Speaking · Amber Ochre", token: "--chart-speaking", hex: "#9A6700" },
] as const

export const TYPE_SPECIMENS = [
  {
    token: "Display H1 · Newsreader",
    spec: "40–56px / 1.06 / 500",
    use: "Tiêu đề Hero trang chủ & Design System",
    className: "font-serif text-xl font-medium tracking-tight",
    sample: "Luyện IELTS thực chất hơn.",
  },
  {
    token: "Heading H2 · Google Sans",
    spec: "24–32px / 1.2 / 600",
    use: "Tiêu đề khu vực & trang làm việc",
    className: "font-heading text-lg font-semibold tracking-tight",
    sample: "Tiến độ luyện thi theo 4 kỹ năng",
  },
  {
    token: "Body UI · Google Sans",
    spec: "14–16px / 1.55 / 400",
    use: "Nhãn điều hướng, bảng dữ liệu & mô tả",
    className: "font-sans text-sm",
    sample: "Tự động lưu bài làm cục bộ 0ms và đồng bộ mỗi 2 giây.",
  },
  {
    token: "Exam Prose · Newsreader",
    spec: "15 / 17 / 19px / 1.8",
    use: "Ngữ liệu Reading & đề bài Writing",
    className: "font-serif text-base",
    sample: "Archival ledgers confirm steady coastal navigation.",
  },
  {
    token: "Tabular Mono · Google Sans Code",
    spec: "12–20px / tabular-nums",
    use: "Đồng hồ thi, band điểm, mã lớp 6 ký tự",
    className: "font-mono text-sm font-semibold tabular-nums",
    sample: "48:32 · Band 7.5 · FOUND1",
  },
] as const

export const RADIUS_STEPS = [
  { token: "--radius-sm", px: "4px", className: "rounded-sm", usage: "Tag Q1–Q40, badge delta nhỏ, kbd" },
  { token: "--radius-md", px: "6px", className: "rounded-md", usage: "Button, Input, Select, Badge, Sidebar item" },
  { token: "--radius-lg", px: "8px", className: "rounded-lg", usage: "Card, Table frame, Popover, Alert, Chart" },
  { token: "--radius-xl", px: "10–12px", className: "rounded-[10px]", usage: "Dialog, AlertDialog, khung trình diễn" },
] as const

export const ELEVATION_LEVELS = [
  {
    name: "Canvas / Band",
    token: "--bg-workspace",
    shadow: "none",
    usage: "Nền #F8F9FB & dải hairline 1px",
    style: undefined,
  },
  {
    name: "Card / Surface",
    token: "--elevation-card",
    shadow: "0 1px 2px rgb(17 22 31 / 0.04)",
    usage: "Card, Bảng dữ liệu, Khung biểu đồ",
    style: { boxShadow: "var(--elevation-card)" },
  },
  {
    name: "Popover / Menu",
    token: "--elevation-popover",
    shadow: "0 4px 16px rgb(17 22 31 / 0.10)",
    usage: "Dropdown, Select, Tooltip, Popover",
    style: { boxShadow: "var(--elevation-popover)" },
  },
  {
    name: "Dialog / Modal",
    token: "--elevation-modal",
    shadow: "0 12px 32px rgb(17 22 31 / 0.16)",
    usage: "Dialog, AlertDialog, Command Palette",
    style: { boxShadow: "var(--elevation-modal)" },
  },
] as const

export const DS_TREND_LABELS = ["01/09", "08/09", "15/09", "22/09", "29/09", "06/10"]

export const DS_TREND_BAND_SERIES: AreaTrendSeries[] = [
  {
    id: "overall",
    label: "Tổng quan",
    kpiValue: "7.0",
    delta: "+0.5",
    deltaTone: "positive",
    colorVar: "var(--chart-overall)",
    points: [6.0, 6.5, 6.5, 7.0, 7.0, 7.5],
    unit: "band",
  },
  {
    id: "listening",
    label: "Listening",
    kpiValue: "7.5",
    delta: "+1.0",
    deltaTone: "positive",
    colorVar: "var(--chart-listening)",
    points: [6.5, 6.5, 7.0, 7.0, 7.5, 7.5],
    unit: "band",
  },
  {
    id: "reading",
    label: "Reading",
    kpiValue: "8.0",
    delta: "+0.5",
    deltaTone: "positive",
    colorVar: "var(--chart-reading)",
    points: [7.0, 7.5, 7.5, 7.5, 8.0, 8.0],
    unit: "band",
  },
  {
    id: "writing",
    label: "Writing",
    kpiValue: "6.5",
    delta: "0.0",
    deltaTone: "neutral",
    colorVar: "var(--chart-writing)",
    points: [6.0, 6.0, 6.5, 6.5, 6.5, 6.5],
    unit: "band",
  },
]

export const DS_TREND_PERCENT_SERIES: AreaTrendSeries[] = [
  {
    id: "overall",
    label: "Tổng quan",
    kpiValue: "78%",
    delta: "+6%",
    deltaTone: "positive",
    colorVar: "var(--chart-overall)",
    points: [65, 70, 72, 74, 76, 78],
    unit: "percent",
  },
  {
    id: "listening",
    label: "Listening",
    kpiValue: "83%",
    delta: "+8%",
    deltaTone: "positive",
    colorVar: "var(--chart-listening)",
    points: [72, 75, 78, 80, 80, 83],
    unit: "percent",
  },
  {
    id: "reading",
    label: "Reading",
    kpiValue: "88%",
    delta: "+5%",
    deltaTone: "positive",
    colorVar: "var(--chart-reading)",
    points: [78, 80, 83, 85, 85, 88],
    unit: "percent",
  },
  {
    id: "writing",
    label: "Writing",
    kpiValue: "72%",
    delta: "+4%",
    deltaTone: "positive",
    colorVar: "var(--chart-writing)",
    points: [64, 65, 68, 68, 70, 72],
    unit: "percent",
  },
]

export const DS_SKILL_BAR_ITEMS: SkillBarItem[] = [
  { id: "listening", label: "Listening", value: 7.5, colorVar: "var(--chart-listening)", hint: "33/40 câu" },
  { id: "reading", label: "Reading", value: 8.0, colorVar: "var(--chart-reading)", hint: "35/40 câu" },
  { id: "writing", label: "Writing", value: 6.5, colorVar: "var(--chart-writing)", hint: "Task 1 & 2" },
  { id: "speaking", label: "Speaking", value: 7.0, colorVar: "var(--chart-speaking)", hint: "Tự đánh giá" },
]

export const DS_PALETTE_QUESTIONS = [
  { num: 1, answered: true, flagged: false },
  { num: 2, answered: true, flagged: false },
  { num: 3, answered: true, flagged: true },
  { num: 4, answered: false, flagged: false },
  { num: 5, answered: true, flagged: false },
  { num: 6, answered: false, flagged: false },
  { num: 7, answered: true, flagged: false },
  { num: 8, answered: false, flagged: false },
] as const
