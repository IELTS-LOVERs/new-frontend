"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import {
  IconAlertTriangle,
  IconAward,
  IconBook,
  IconChartBar,
  IconChecklist,
  IconFilePencil,
  IconFolders,
  IconLayoutDashboard,
  IconListDetails,
  IconMoon,
  IconPencil,
  IconPlus,
  IconSchool,
  IconSettings,
  IconShield,
  IconSparkles,
  IconSun,
  IconUser,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { useClassesQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import { removeAccents } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"

interface CommandEntry {
  id: string
  label: string
  group: string
  href?: string
  onRun?: () => void
  icon: TablerIcon
  keywords?: string
}

const STUDENT_PAGES: CommandEntry[] = [
  {
    id: "s-home",
    label: "Tổng quan",
    group: "Điều hướng",
    href: "/student",
    icon: IconLayoutDashboard,
  },
  {
    id: "s-exams",
    label: "Bài thi & Bài giao",
    group: "Điều hướng",
    href: "/student/exams",
    icon: IconPencil,
    keywords: "bai thi bai giao assignment de thi",
  },
  {
    id: "s-practice",
    label: "Luyện tập",
    group: "Điều hướng",
    href: "/student/practice",
    icon: IconBook,
    keywords: "kho tu luyen practice",
  },
  {
    id: "s-progress",
    label: "Tiến độ & Kết quả",
    group: "Điều hướng",
    href: "/student/progress",
    icon: IconChartBar,
    keywords: "tien do ket qua progress results",
  },
  {
    id: "s-classes",
    label: "Lớp học",
    group: "Điều hướng",
    href: "/student/classes",
    icon: IconSchool,
    keywords: "lop hoc classes",
  },
  {
    id: "s-profile",
    label: "Hồ sơ & Mục tiêu",
    group: "Điều hướng",
    href: "/student/profile",
    icon: IconUser,
    keywords: "ho so muc tieu profile",
  },
]

const TEACHER_PAGES: CommandEntry[] = [
  {
    id: "t-home",
    label: "Tổng quan",
    group: "Điều hướng",
    href: "/teacher",
    icon: IconLayoutDashboard,
  },
  {
    id: "t-analytics",
    label: "Thống kê & Phân tích",
    group: "Điều hướng",
    href: "/teacher/analytics",
    icon: IconChartBar,
  },
  {
    id: "t-classes",
    label: "Lớp học",
    group: "Điều hướng",
    href: "/teacher/classes",
    icon: IconSchool,
  },
  {
    id: "t-students",
    label: "Học viên",
    group: "Điều hướng",
    href: "/teacher/students",
    icon: IconUsers,
  },
  {
    id: "t-assign",
    label: "Giao bài",
    group: "Điều hướng",
    href: "/teacher/assignments",
    icon: IconChecklist,
  },
  {
    id: "t-submissions",
    label: "Bài nộp & Chấm điểm",
    group: "Điều hướng",
    href: "/teacher/submissions",
    icon: IconAward,
    keywords: "cham diem grading",
  },
  {
    id: "t-materials-exams",
    label: "Đề thi & Bộ đề",
    group: "Điều hướng",
    href: "/teacher/materials/exams",
    icon: IconFolders,
    keywords: "de thi thu bai luyen tap bo de mock practice collections",
  },
  {
    id: "t-materials-bank",
    label: "Ngân hàng & Kho tệp",
    group: "Điều hướng",
    href: "/teacher/materials/bank",
    icon: IconListDetails,
    keywords: "ngan hang cau hoi kho tep thu vien media anh audio questions",
  },
  {
    id: "t-settings",
    label: "Cài đặt & Hồ sơ",
    group: "Điều hướng",
    href: "/teacher/settings",
    icon: IconSettings,
    keywords: "cai dat ho so settings",
  },
]

const ADMIN_PAGES: CommandEntry[] = [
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
    keywords: "admin users nguoi dung duyet tai khoan",
  },
  {
    id: "a-monitoring",
    label: "Giám sát & Chống gian lận",
    group: "Quản trị",
    href: "/admin/monitoring",
    icon: IconAlertTriangle,
    keywords: "admin monitoring giam sat chong gian lan anti cheat",
  },
  {
    id: "a-settings",
    label: "Cài đặt tài khoản",
    group: "Quản trị",
    href: "/admin/settings",
    icon: IconSettings,
    keywords: "cai dat ho so settings",
  },
]

const QUICK_ACTIONS: CommandEntry[] = [
  {
    id: "qa-exam",
    label: "Tạo đề thi mới",
    group: "Hành động nhanh",
    href: "/teacher/exams/new",
    icon: IconPlus,
  },
  {
    id: "qa-question",
    label: "Tạo câu hỏi mới",
    group: "Hành động nhanh",
    href: "/teacher/materials/bank?tab=questions&open=new",
    icon: IconSparkles,
  },
  {
    id: "qa-assign",
    label: "Giao bài",
    group: "Hành động nhanh",
    href: "/teacher/assignments?action=assign",
    icon: IconChecklist,
  },
  {
    id: "qa-grade",
    label: "Chấm bài tiếp theo",
    group: "Hành động nhanh",
    href: "/teacher/submissions",
    icon: IconFilePencil,
  },
]

function accentInsensitiveFilter(
  value: string,
  search: string,
  keywords?: string[]
): number {
  const q = removeAccents(search.trim())
  if (!q) return 1
  if (removeAccents(value).includes(q)) return 1
  if (keywords?.some((kw) => removeAccents(kw).includes(q))) return 1
  return 0
}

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
  const { resolvedTheme, setTheme } = useTheme()
  const user = useAuthStore((s) => s.user)
  const [query, setQuery] = React.useState("")

  const isAdmin = user?.role === "admin"
  const isGrader = isTeacher && user?.role === "teacher" && user.teacherProfile?.mode === "grader"
  const canAccessTeacherTools = isTeacher && (isAdmin || user?.role === "teacher") && !isGrader
  const isDark = resolvedTheme === "dark"

  const classesQuery = useClassesQuery(open && (canAccessTeacherTools || isGrader))
  const examsQuery = useExamsQuery({ limit: 50 }, open && canAccessTeacherTools)

  const realClasses = React.useMemo(() => classesQuery.data ?? [], [classesQuery.data])
  const realExams = React.useMemo(() => examsQuery.data?.items ?? [], [examsQuery.data])

  const classItems: CommandEntry[] = React.useMemo(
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

  const examItems: CommandEntry[] = React.useMemo(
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

  const themeAction: CommandEntry = React.useMemo(
    () => ({
      id: "theme-toggle",
      label: "Chuyển giao diện Sáng / Tối",
      group: "Giao diện",
      icon: isDark ? IconSun : IconMoon,
      keywords: "sang toi dark light theme giao dien",
      onRun: () => setTheme(isDark ? "light" : "dark"),
    }),
    [isDark, setTheme]
  )

  const allItems = React.useMemo(() => {
    if (isAdmin && !isTeacher) return [...ADMIN_PAGES, themeAction]
    if (isGrader) {
      return [
        ...QUICK_ACTIONS.filter((item) => item.id === "qa-grade"),
        ...TEACHER_PAGES.filter((item) => ["t-submissions", "t-classes", "t-students", "t-settings"].includes(item.id)),
        ...classItems,
        themeAction,
      ]
    }
    if (canAccessTeacherTools) {
      return [
        ...(isAdmin ? ADMIN_PAGES : []),
        ...QUICK_ACTIONS,
        ...TEACHER_PAGES,
        ...classItems,
        ...examItems,
        themeAction,
      ]
    }
    return [...STUDENT_PAGES, themeAction]
  }, [isAdmin, isTeacher, isGrader, canAccessTeacherTools, classItems, examItems, themeAction])

  const [prevOpen, setPrevOpen] = React.useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setQuery("")
    }
  }

  const groups = React.useMemo(() => {
    const map = new Map<string, CommandEntry[]>()
    allItems.forEach((item) => {
      const arr = map.get(item.group) ?? []
      arr.push(item)
      map.set(item.group, arr)
    })
    return Array.from(map.entries())
  }, [allItems])

  const run = (item: CommandEntry) => {
    onOpenChange(false)
    if (item.onRun) {
      item.onRun()
      return
    }
    if (item.href) {
      router.push(item.href)
    }
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Bảng lệnh nhanh"
      description="Tìm trang, lớp học, đề thi hoặc hành động nhanh"
    >
      <Command filter={accentInsensitiveFilter} loop>
        <div className="relative">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Tìm trang, lớp, đề thi hoặc hành động..."
            className="pr-12"
          />
          <Kbd className="pointer-events-none absolute right-3.5 top-3.5 font-mono text-[10px]">
            ESC
          </Kbd>
        </div>

        <CommandList>
          <CommandEmpty>
            Không tìm thấy kết quả cho “{query}”.
          </CommandEmpty>

          {groups.map(([group, items]) => (
            <CommandGroup key={group} heading={group}>
              {items.map((item) => (
                <CommandItem
                  key={item.id}
                  value={`${item.id}::${item.label}`}
                  keywords={[item.label, ...(item.keywords ? [item.keywords] : [])]}
                  onSelect={() => run(item)}
                >
                  <item.icon />
                  <span className="flex-1 truncate">{item.label}</span>
                  <CommandShortcut className="opacity-0 group-data-selected/command-item:opacity-100">
                    <Kbd>↵</Kbd>
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
