import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { RichDoc } from "@/lib/api/types"
import { RichDocTemplateRenderer } from "./rich-doc-template-renderer"
import { RichMediaProvider } from "./shared-text"

vi.mock("@/features/exam-engine/components/exam-media", () => ({
  ExamImage: ({
    src,
    alt,
    className,
  }: {
    src: string
    alt: string
    className?: string
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}))

afterEach(() => {
  cleanup()
})

describe("RichDocTemplateRenderer table, codeBlock & image nodes", () => {
  it("renders table with .rich-table-scroll, inline blank input inside <td>, codeBlock, and image via richMedia", () => {
    const onAnswer = vi.fn()
    const doc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439055",
            alt: "Process diagram",
            caption: "Figure 1",
            widthPct: 80,
          },
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                {
                  type: "tableHeader",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Stage" }] }],
                },
                {
                  type: "tableHeader",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Description" }] }],
                },
              ],
            },
            {
              type: "tableRow",
              content: [
                {
                  type: "tableCell",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Step 1" }] }],
                },
                {
                  type: "tableCell",
                  content: [
                    {
                      type: "paragraph",
                      content: [{ type: "text", text: "Bottles are sorted by [1] first." }],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          content: [{ type: "text", text: "glass_sort_v2" }],
        },
      ],
    }

    const { container } = render(
      <RichMediaProvider
        richMedia={{
          "507f1f77bcf86cd799439055": "https://cdn.example.com/process.png",
        }}
      >
        <RichDocTemplateRenderer
          groupId="grp-tbl-doc"
          templateDoc={doc}
          questions={[{ id: "q-1", questionNumber: 1, prompt: "" }]}
          answers={{}}
          flagged={{}}
          onAnswer={onAnswer}
          onToggleFlag={vi.fn()}
          maxWords={1}
        />
      </RichMediaProvider>
    )

    // Image resolved from richMedia without dangerouslySetInnerHTML
    const img = screen.getByAltText("Process diagram") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/process.png")
    expect(screen.getByText("Figure 1")).toBeTruthy()
    expect(container.querySelector("[dangerouslySetInnerHTML]")).toBeNull()

    // Table wrapped in .rich-table-scroll with header + cell containing inline blank input
    const scrollWrap = container.querySelector(".rich-table-scroll")
    expect(scrollWrap).not.toBeNull()
    expect(scrollWrap?.querySelector("thead th")?.textContent).toBe("Stage")
    const tdWithBlank = scrollWrap?.querySelectorAll("tbody td")[1]
    expect(tdWithBlank).toBeTruthy()

    const input = tdWithBlank?.querySelector("input") as HTMLInputElement | null
    expect(input).not.toBeNull()
    fireEvent.change(input!, { target: { value: "colour" } })
    expect(onAnswer).toHaveBeenCalledWith("q-1", "colour")

    // codeBlock rendered
    expect(container.querySelector("pre code")?.textContent).toBe("glass_sort_v2")
  })
})
