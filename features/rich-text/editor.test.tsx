import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { RichTextEditor } from "./editor"

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})

afterEach(() => {
  cleanup()
})

describe("RichTextEditor", () => {
  it("renders legacy markers as WYSIWYG content (no literal **)", async () => {
    const { container } = render(
      <RichTextEditor legacyText={"Hello **bold** and *italic*"} />
    )

    await waitFor(() => {
      expect(container.querySelector(".ProseMirror")).not.toBeNull()
    })

    expect(container.textContent).not.toContain("**")
    expect(container.querySelector("strong")?.textContent).toBe("bold")
    expect(container.querySelector("em")?.textContent).toBe("italic")
  })

  it("shows the font-size scale and block controls", async () => {
    const { container } = render(<RichTextEditor legacyText="Body" />)

    await waitFor(() => {
      expect(container.querySelector('[role="toolbar"]')).not.toBeNull()
    })

    const sizeTrigger = screen.getByRole("combobox", { name: "Cỡ chữ" })
    expect(sizeTrigger).toBeTruthy()
    fireEvent.keyDown(sizeTrigger, { key: "ArrowDown" })
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["14 (Mặc định)", "14", "16", "18", "20", "24", "28"])
    fireEvent.keyDown(sizeTrigger, { key: "Escape" })

    expect(screen.getByRole("combobox", { name: "Giãn dòng" })).toBeTruthy()
    expect(container.textContent).toContain("H1")
    expect(
      container.querySelector('[role="toolbar"] button[aria-label="Danh sách gạch đầu dòng"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[role="toolbar"] button[aria-label="Danh sách đánh số"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[role="toolbar"] button[aria-label="Canh trái"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[role="toolbar"] button[aria-label="Canh giữa"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[role="toolbar"] button[aria-label="Canh phải"]')
    ).not.toBeNull()
  })

  it("does not emit onChange on mount or blur when no user edit occurred", async () => {
    const onChange = vi.fn()
    const { container } = render(
      <RichTextEditor
        legacyText={"Centre name: [1]\nMonthly fee (£): [2]"}
        onChange={onChange}
      />
    )

    await waitFor(() => {
      expect(container.querySelector(".ProseMirror")).not.toBeNull()
    })

    const prose = container.querySelector(".ProseMirror") as HTMLElement
    fireEvent.focus(prose)
    fireEvent.blur(prose)

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400))
    })

    expect(onChange).not.toHaveBeenCalled()
  })

  it("provides table, image, text color and highlight color toolbar controls and strips uploading/missing-mediaId images before onChange", async () => {
    const onChange = vi.fn()
    let editorRef: import("@tiptap/react").Editor | null = null

    const { container } = render(
      <RichTextEditor
        value={{
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Hello" }] },
          ],
        }}
        onChange={onChange}
        onEditorReady={(ed) => {
          editorRef = ed
        }}
      />
    )

    await waitFor(() => {
      expect(container.querySelector(".ProseMirror")).not.toBeNull()
      expect(editorRef).not.toBeNull()
    })

    expect(screen.getByRole("button", { name: "Màu chữ" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Màu tô sáng" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Bảng" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Chèn ảnh" })).toBeTruthy()

    act(() => {
      editorRef!.commands.setContent([
        { type: "paragraph", content: [{ type: "text", text: "Kept" }] },
        {
          type: "image",
          attrs: {
            mediaId: null,
            src: "blob:http://localhost/temp-uploading",
            uploading: true,
          },
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439011",
            src: "https://cdn.example.com/signed.png",
            alt: "Saved image",
            widthPct: 80,
            uploading: false,
          },
        },
      ])
    })

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400))
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    const [emittedDoc] = onChange.mock.calls[0]
    const imageNodes = (emittedDoc.content ?? []).filter(
      (n: { type: string }) => n.type === "image"
    )
    expect(imageNodes).toHaveLength(1)
    expect(imageNodes[0].attrs).toEqual({
      mediaId: "507f1f77bcf86cd799439011",
      alt: "Saved image",
      widthPct: 80,
    })
  })
})
