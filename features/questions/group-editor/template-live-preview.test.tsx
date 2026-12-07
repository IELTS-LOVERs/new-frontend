import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import type { RichDoc } from "@/lib/api/types"
import { TemplateLivePreview } from "./template-live-preview"

vi.mock("@/features/exam-engine/components/exam-media", () => ({
  ExamImage: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} data-testid="preview-exam-image" />
  ),
}))

afterEach(() => {
  cleanup()
})

describe("TemplateLivePreview rich nodes (table, image, codeBlock)", () => {
  it("renders RichDoc table, codeBlock, and image with richMedia and inline [n] blank chips without dangerouslySetInnerHTML", () => {
    const doc: RichDoc = {
      type: "doc",
      content: [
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
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Detail" }] }],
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
                      content: [{ type: "text", text: "Collect [1] samples" }],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          content: [{ type: "text", text: "CODE-[2]" }],
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd7994390c1",
            alt: "Flow diagram",
            caption: "Figure 1",
            widthPct: 80,
          },
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd7994390c2",
          },
        },
      ],
    }

    const { container } = render(
      <TemplateLivePreview
        template="Collect [1] samples"
        templateDoc={doc}
        groupType="flow_chart_completion"
        richMedia={{
          "507f1f77bcf86cd7994390c1": "https://cdn.example/diagram.png",
        }}
      />
    )

    expect(screen.getByRole("region", { name: "Bảng nội dung" })).toBeTruthy()
    expect(screen.getByText("Stage")).toBeTruthy()
    expect(screen.getByText("Step 1")).toBeTruthy()
    expect(screen.getByText("1")).toBeTruthy()
    expect(screen.getByText("2")).toBeTruthy()
    expect(container.querySelector("pre code")).toBeTruthy()

    const img = screen.getByTestId("preview-exam-image") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example/diagram.png")
    expect(img.getAttribute("alt")).toBe("Flow diagram")
    expect(screen.getByText("Figure 1")).toBeTruthy()
    expect(screen.getByText("Hình ảnh chưa sẵn sàng")).toBeTruthy()
  })
})
