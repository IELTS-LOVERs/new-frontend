import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CourseSyllabusSidebar } from "./course-syllabus-sidebar"
import type { CourseSyllabusChapterItem } from "@/lib/api/types/courses"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const chapters: CourseSyllabusChapterItem[] = [
  {
    id: "ch-1",
    title: "Chương 1: Nền tảng",
    order: 0,
    lessons: [
      {
        id: "les-1",
        title: "Bài 1: Giới thiệu lộ trình",
        order: 0,
        isFreePreview: true,
        isLocked: false,
        isCompleted: true,
        durationSec: 300,
      },
      {
        id: "les-2",
        title: "Bài 2: Skimming & Scanning",
        order: 1,
        isFreePreview: false,
        isLocked: false,
        isCompleted: false,
        durationSec: 600,
      },
      {
        id: "les-3",
        title: "Bài 3: Matching Headings",
        order: 2,
        isFreePreview: false,
        isLocked: true,
        isCompleted: false,
        durationSec: 720,
      },
    ],
  },
]

describe("CourseSyllabusSidebar", () => {
  afterEach(() => {
    cleanup()
  })

  it("hiển thị % tiến độ, bài đã hoàn thành, bài đang học, badge học thử và bài bị khóa tuần tự", () => {
    render(
      <CourseSyllabusSidebar
        slug="ielts-foundation"
        courseTitle="IELTS Foundation 5.0"
        progressPct={33}
        completedLessonsCount={1}
        totalLessonsCount={3}
        unlockMode="sequential"
        chapters={chapters}
        currentLessonId="les-2"
      />
    )

    expect(screen.getAllByText("33%").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("1/3 bài học")).toBeTruthy()
    expect(screen.getByText("Học thử")).toBeTruthy()

    // Completed lesson is an unlocked link
    const lesson1Link = screen.getByRole("link", {
      name: /Bài 1: Giới thiệu lộ trình/i,
    })
    expect(lesson1Link.getAttribute("href")).toBe(
      "/student/courses/ielts-foundation/learn/les-1"
    )

    // Current lesson has aria-current="page"
    const lesson2Link = screen.getByRole("link", {
      name: /Bài 2: Skimming & Scanning/i,
    })
    expect(lesson2Link.getAttribute("aria-current")).toBe("page")

    // Locked lesson is disabled and NOT a link
    const lockedBtn = screen.getByRole("button", {
      name: /Bài 3: Matching Headings/i,
    }) as HTMLButtonElement
    expect(lockedBtn.disabled).toBe(true)
  })

  it("mở được Drawer mục lục trên thiết bị di động", async () => {
    render(
      <CourseSyllabusSidebar
        slug="ielts-foundation"
        courseTitle="IELTS Foundation 5.0"
        progressPct={33}
        completedLessonsCount={1}
        totalLessonsCount={3}
        unlockMode="sequential"
        chapters={chapters}
        currentLessonId="les-2"
      />
    )

    const mobileTrigger = screen.getByRole("button", {
      name: /Mục lục khóa học/i,
    })
    fireEvent.click(mobileTrigger)

    expect(
      await screen.findAllByText("Chương 1: Nền tảng")
    ).toHaveLength(2)
  })
})
