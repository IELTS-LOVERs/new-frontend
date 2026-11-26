"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  IconAward,
  IconBook,
  IconChartBar,
  IconChecklist,
  IconFilePencil,
  IconFolders,
  IconLayoutDashboard,
  IconListDetails,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconSchool,
  IconSearch,
  IconSettings,
  IconShield,
  IconSparkles,
  IconUser,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { removeAccents } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { useClassesQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"

interface CommandItem {
  id: string
  label: string
  group: string
  href: string
  icon: TablerIcon
  keywords?: string
}

const STUDENT_PAGES: CommandItem[] = [
  { id: "s-home", label: "Tổng quan", group: "Điều hướng", href: "/student", icon: IconLayoutDashboard },
  { id: "s-classes", label: "Lớp học", group: "Điều hướng", href: "/student/classes", icon: IconSchool },
  { id: "s-practice", label: "Luyện tập", group: "Điều hướng", href: "/student/practice", icon: IconBook },
  { id: "s-exams", label: "Đề thi", group: "Điều hướng", href: "/student/exams", icon: IconPencil },
  { id: "s-results", label: "Kết quả", group: "Điều hướng", href: "/student/results", icon: IconAward },
  { id: "s-progress", label: "Tiến độ", group: "Điều hướng", href: "/student/progress", icon: IconChartBar },
  { id: "s-profile", label: "Hồ sơ", group: "Điều hướng", href: "/student/profile", icon: IconUser },
]

const TEACHER_PAGES: CommandItem[] = [
  { id: "t-home", label: "Tổng quan", group: "Điều hướng", href: "/teacher", icon: IconLayoutDashboard },
  { id: "t-analytics", label: "Thống kê & Phân tích", group: "Điều hướng", href: "/teacher/analytics", icon: IconChartBar },
  { id: "t-classes", label: "Lớp học", group: "Điều hướng", href: "/teacher/classes", icon: IconSchool },
  { id: "t-students", label: "Học viên", group: "Điều hướng", href: "/teacher/students", icon: IconUsers },
  { id: "t-assign", label: "Giao bài", group: "Điều hướng", href: "/teacher/assignments", icon: IconChecklist },
  { id: "t-submissions", label: "Bài nộp & Chấm điểm", group: "Điều hướng", href: "/teacher/submissions", icon: IconAward },
  { id: "t-questions", label: "Ngân hàng câu hỏi", group: "Điều hướng", href: "/teacher/questions", icon: IconListDetails },
  { id: "t-exams", label: "Kho đề thi", group: "Điều hướng", href: "/teacher/exams", icon: IconPencil },
  { id: "t-practice", label: "Luyện tập", group: "Điều hướng", href: "/teacher/practices", icon: IconBook },
  { id: "t-collections", label: "Bộ đề", group: "Điều hướng", href: "/teacher/collections", icon: IconFolders, keywords: "bo de collections" },
  { id: "t-media", label: "Kho tệp", group: "Điều hướng", href: "/teacher/media", icon: IconPhoto, keywords: "media thu vien tep anh audio" },
  { id: "t-settings", label: "Cài đặt", group: "Điều hướng", href: "/teacher/settings", icon: IconSettings },
]

const ADMIN_PAGES: CommandItem[] = [
  {
    id: "a-home",
    label: "Tổng quan hệ thống",
    group: "Quản trị",
    href: "/admin",
    icon: IconLayoutDashboard,
    keywords: "admin dashboard tong quan he thong",
  },
  {
    id: "a-users",
    label: "Quản lý người dùng",
    group: "Quản trị",
    href: "/admin/users",
    icon: IconShield,
    keywords: "admin users nguoi dung",
  },
]

const QUICK_ACTIONS: CommandItem[] = [
  { id: "a-exam", label: "Tạo đề thi mới", group: "Hành động nhanh", href: "/teacher/exams/new", icon: IconPlus },
  { id: "a-question", label: "Tạo câu hỏi mới", group: "Hành động nhanh", href: "/teacher/questions?open=new", icon: IconSparkles },
  { id: "a-assign", label: "Giao bài", group: "Hành động nhanh", href: "/teacher/assignments?action=assign", icon: IconChecklist },
  { id: "a-grade", label: "Chấm bài tiếp theo", group: "Hành động nhanh", href: "/teacher/submissions", icon: IconFilePencil },
]

export function CommandPalette({
  open,
  onOpenChange,
  isTeacher,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isTeacher: boolean
}) {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const [query, setQuery] = React.useState("")
  const [activeIndex, setActiveIndex] = React.useState(0)

  const isAdmin = user?.role === "admin"
  const canAccessTeacherTools = isAdmin || (isTeacher && user?.role === "teacher")

  const classesQuery = useClassesQuery(open && canAccessTeacherTools)
  const examsQuery = useExamsQuery({ limit: 50 }, open && canAccessTeacherTools)

  const realClasses = React.useMemo(() => classesQuery.data ?? [], [classesQuery.data])
  const realExams = React.useMemo(() => examsQuery.data?.items ?? [], [examsQuery.data])

  const classItems: CommandItem[] = React.useMemo(
    () =>
      realClasses.map((c) => ({
        id: `class-${c.id}`,
        label: c.name,
        group: "Lớp học",
        href: `/teacher/classes/${c.id}`,
        icon: IconSchool,
        keywords: c.code,
      })),
    [realClasses]
  )

  const examItems: CommandItem[] = React.useMemo(
    () =>
      realExams.map((e) => ({
        id: `exam-${e.id}`,
        label: e.title,
        group: "Đề thi",
        href: e.status === "draft" ? `/teacher/exams/${e.id}/edit` : `/teacher/exams/${e.id}`,
        icon: IconPencil,
        keywords: e.status,
      })),
    [realExams]
  )

  const allItems = React.useMemo(() => {
    if (isAdmin) {
      return [...ADMIN_PAGES, ...QUICK_ACTIONS, ...TEACHER_PAGES, ...classItems, ...examItems]
    }
    if (canAccessTeacherTools) {
      return [...QUICK_ACTIONS, ...TEACHER_PAGES, ...classItems, ...examItems]
    }
    return STUDENT_PAGES
  }, [isAdmin, canAccessTeacherTools, classItems, examItems])

  const filtered = React.useMemo(() => {
    const q = removeAccents(query.trim())
    if (!q) return allItems
    return allItems.filter(
      (item) =>
        removeAccents(item.label).includes(q) ||
        (item.keywords ? removeAccents(item.keywords).includes(q) : false)
    )
  }, [allItems, query])

  // Reset state when opening/closing
  const [prevOpen, setPrevOpen] = React.useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setQuery("")
      setActiveIndex(0)
    }
  }

  const [prevQuery, setPrevQuery] = React.useState(query)
  if (query !== prevQuery) {
    setPrevQuery(query)
    setActiveIndex(0)
  }

  const groups = React.useMemo(() => {
    const map = new Map<string, CommandItem[]>()
    filtered.forEach((item) => {
      const arr = map.get(item.group) ?? []
      arr.push(item)
      map.set(item.group, arr)
    })
    return Array.from(map.entries())
  }, [filtered])

  const flat = groups.flatMap(([, items]) => items)
  const clampedIndex = flat.length === 0 ? 0 : Math.min(activeIndex, flat.length - 1)

  const run = (item: CommandItem) => {
    onOpenChange(false)
    router.push(item.href)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex(flat.length === 0 ? 0 : Math.min(flat.length - 1, clampedIndex + 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex(flat.length === 0 ? 0 : Math.max(0, clampedIndex - 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      const item = flat[clampedIndex]
      if (item) run(item)
    }
  }

  let runningIndex = -1

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Bảng lệnh nhanh</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <IconSearch size={17} className="text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm trang, lớp, đề thi hoặc hành động..."
            className="h-12 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
          />
          <Badge variant="outline" className="font-mono text-[10px]">ESC</Badge>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {flat.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Không tìm thấy kết quả cho “{query}”.
            </p>
          ) : (
            groups.map(([group, items]) => (
              <div key={group} className="mb-1">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </p>
                {items.map((item) => {
                  runningIndex += 1
                  const isActive = runningIndex === clampedIndex
                  const index = runningIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => run(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                        isActive ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                      )}
                    >
                      <item.icon size={17} className={isActive ? "text-primary" : "text-muted-foreground"} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {isActive && (
                        <Badge variant="outline" className="font-mono text-[10px]">↵</Badge>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
