import * as React from "react"
import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TeacherAuthoringNav } from "./teacher-authoring-nav"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

describe("TeacherAuthoringNav", () => {
  afterEach(() => {
    cleanup()
  })

  it("đánh dấu đúng tab đang hoạt động với aria-current='page' và liên kết tới 3 phân hệ + Ngân hàng câu hỏi", () => {
    render(<TeacherAuthoringNav activeSection="exams" />)

    const nav = screen.getByRole("navigation", {
      name: "Phân hệ biên soạn học liệu",
    })
    const examsLink = within(nav).getByRole("link", { name: /Kho đề thi/i })
    const practicesLink = within(nav).getByRole("link", { name: /Bài luyện tập/i })
    const collectionsLink = within(nav).getByRole("link", { name: /Bộ đề/i })
    const questionLinks = screen.getAllByRole("link", {
      name: /Ngân hàng câu hỏi/i,
    })

    expect(examsLink.getAttribute("href")).toBe("/teacher/exams")
    expect(examsLink.getAttribute("aria-current")).toBe("page")
    expect(practicesLink.getAttribute("href")).toBe("/teacher/practices")
    expect(practicesLink.getAttribute("aria-current")).toBeNull()
    expect(collectionsLink.getAttribute("href")).toBe("/teacher/collections")
    expect(collectionsLink.getAttribute("aria-current")).toBeNull()
    expect(questionLinks.length).toBe(2)
    questionLinks.forEach((link) => {
      expect(link.getAttribute("href")).toBe("/teacher/questions")
    })
  })

  it("hiển thị quy trình 5 bước với bước 5 là 'Giao bài' khi activeSection='exams'", () => {
    render(<TeacherAuthoringNav activeSection="exams" activeStep={2} />)

    const workflow = screen.getByRole("list", {
      name: "Quy trình biên soạn học liệu",
    })
    expect(workflow).toBeTruthy()
    expect(
      within(workflow)
        .getByRole("link", { name: /Tạo đề \/ Luyện tập/i })
        .getAttribute("href")
    ).toBe("/teacher/exams/new")
    const step5 = within(workflow).getByRole("link", { name: /Giao bài/i })
    expect(step5.getAttribute("href")).toBe("/teacher/assignments?action=assign")
    expect(
      within(workflow).queryByRole("link", { name: /Xếp vào Bộ đề/i })
    ).toBeNull()
  })

  it("hiển thị bước 5 là 'Xếp vào Bộ đề' và liên kết tạo practice khi activeSection='practices'", () => {
    render(<TeacherAuthoringNav activeSection="practices" />)

    const nav = screen.getByRole("navigation", {
      name: "Phân hệ biên soạn học liệu",
    })
    const practicesTab = within(nav).getByRole("link", { name: /Bài luyện tập/i })
    expect(practicesTab.getAttribute("aria-current")).toBe("page")

    const workflow = screen.getByRole("list", {
      name: "Quy trình biên soạn học liệu",
    })
    expect(
      within(workflow)
        .getByRole("link", { name: /Tạo đề \/ Luyện tập/i })
        .getAttribute("href")
    ).toBe("/teacher/exams/new?kind=practice")
    const step5 = within(workflow).getByRole("link", { name: /Xếp vào Bộ đề/i })
    expect(step5.getAttribute("href")).toBe("/teacher/collections")
  })

  it("ẩn thanh quy trình khi showWorkflow=false và đánh dấu đúng tab 'collections'", () => {
    render(<TeacherAuthoringNav activeSection="collections" showWorkflow={false} />)

    const collectionsTab = screen.getByRole("link", { name: /^Bộ đề/i })
    expect(collectionsTab.getAttribute("aria-current")).toBe("page")
    expect(
      screen.queryByRole("list", { name: "Quy trình biên soạn học liệu" })
    ).toBeNull()
  })
})
