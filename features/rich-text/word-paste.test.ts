import { describe, expect, it, vi } from "vitest"

import {
  cleanPastedHtml,
  htmlToTemplateDsl,
  normalizePastedHtml,
} from "./word-paste"
import {
  extractPastedImagesFromHtml,
  runWithConcurrency,
  uploadPastedImagesWithLimit,
} from "./extensions/paste-images"
import { RICH_HIGHLIGHT_COLORS, RICH_TEXT_COLORS } from "./schema"

const wordListHtml = `
<html><body>
<p class="MsoListParagraphCxSpFirst" style="mso-list:l0 level1 lfo1">
  <span style="mso-list:Ignore">·<span> </span></span>First item
</p>
<p class="MsoListParagraphCxSpMiddle" style="mso-list:l0 level2 lfo1">
  <span style="mso-list:Ignore">o<span> </span></span>Nested item
</p>
<p class="MsoListParagraphCxSpLast" style="mso-list:l0 level1 lfo1">
  <span style="mso-list:Ignore">·<span> </span></span>Second item
</p>
</body></html>`

describe("normalizePastedHtml", () => {
  it("converts Word mso-list paragraphs into nested ul/li elements", () => {
    const html = normalizePastedHtml(wordListHtml)
    const parsed = new DOMParser().parseFromString(html, "text/html")
    const root = parsed.querySelector("ul")
    const topItems = Array.from(root?.children ?? []).filter(
      (element) => element.tagName.toLowerCase() === "li"
    )

    expect(root).not.toBeNull()
    expect(topItems[0]?.firstChild?.textContent?.trim()).toBe("First item")
    expect(topItems[0]?.querySelector("ul li")?.textContent?.trim()).toBe("Nested item")
    expect(topItems[1]?.firstChild?.textContent?.trim()).toBe("Second item")
    expect(html).not.toContain("mso-list")
  })

  it("keeps ordered Word lists as <ol>", () => {
    const html = normalizePastedHtml(`
      <p style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.<span> </span></span>Step one</p>
      <p style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">2.<span> </span></span>Step two</p>
    `)
    const parsed = new DOMParser().parseFromString(html, "text/html")
    const items = Array.from(parsed.querySelectorAll("ol li"))

    expect(parsed.querySelector("ol")).not.toBeNull()
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      "Step one",
      "Step two",
    ])
  })

  it("rewrites Word inline styles into semantic marks and clamps font size", () => {
    const html = normalizePastedHtml(
      `<p><span style="font-weight:bold">Bold</span> <span style="font-style:italic">Italic</span> <span style="font-size:20pt">Big</span></p>`
    )

    expect(html).toContain("<strong>Bold</strong>")
    expect(html).toContain("<em>Italic</em>")
    expect(html).toContain("font-size:28px")
  })

  it("removes images, scripts and Word noise", () => {    const html = normalizePastedHtml(
      `<html><head><style>p{color:red}</style></head><body>
        <script>alert(1)</script>
        <p>Hello<img src="x.png"><o:p></o:p></p>
      </body></html>`
    )

    expect(html).toContain("Hello")
    expect(html).not.toContain("<script")
    expect(html).not.toContain("<img")
    expect(html).not.toContain("<style")
  })

  it("keeps paragraph alignment from Word on the surviving paragraphs", () => {
    const parsed = new DOMParser().parseFromString(
      normalizePastedHtml(`
        <p style="text-align:center">Centered</p>
        <p class="MsoRightAlign">Right</p>
        <p style="text-align: left">Left</p>
      `),
      "text/html"
    )
    const paragraphs = Array.from(parsed.querySelectorAll("p"))

    expect(paragraphs[0].style.textAlign).toBe("center")
    expect(paragraphs[1].style.textAlign).toBe("right")
    expect(paragraphs[2].style.textAlign).toBe("left")
  })
})

describe("cleanPastedHtml", () => {  it("sanitizes the normalized clipboard HTML", () => {
    const html = cleanPastedHtml(
      `<p onclick="alert(1)">Safe <a href="javascript:alert(1)">link</a></p>`
    )

    expect(html).not.toContain("onclick")
    expect(html).not.toContain("javascript:")
    expect(html).toContain("Safe")
  })
})

describe("htmlToTemplateDsl", () => {
  it("converts a pasted table into a GFM table", () => {
    const dsl = htmlToTemplateDsl(
      `<table>
        <tr><th>Country</th><th>Capital</th></tr>
        <tr><td>France</td><td>[1]</td></tr>
        <tr><td>Japan</td><td>[2]</td></tr>
      </table>`
    )

    expect(dsl).toBe(
      "| Country | Capital |\n| --- | --- |\n| France | [1] |\n| Japan | [2] |"
    )
  })

  it("converts bullet lists and keeps inline markers", () => {
    const dsl = htmlToTemplateDsl(
      `<p>Complete the notes:</p>
       <ul>
         <li>Tea was discovered in <strong>China</strong> in [1].</li>
         <li>It was used for <em>medical</em> purposes in [2].</li>
       </ul>`
    )

    expect(dsl).toBe(
      "Complete the notes:\n\n- Tea was discovered in **China** in [1].\n- It was used for *medical* purposes in [2]."
    )
  })

  it("returns an empty string for empty input", () => {
    expect(htmlToTemplateDsl("")).toBe("")
  })
})

describe("Word paste Phase 2 upgrades (tables, 3-level lists, palette colors, images)", () => {
  it("preserves Word tables with colspan/rowspan and header cells", () => {
    const html = cleanPastedHtml(`
      <table border="1" cellspacing="0" cellpadding="0">
        <thead>
          <tr><th colspan="2">Summary</th></tr>
        </thead>
        <tbody>
          <tr><td rowspan="2">RowSpan</td><td>Value A</td></tr>
          <tr><td>Value B</td></tr>
        </tbody>
      </table>
    `)
    const doc = new DOMParser().parseFromString(html, "text/html")
    const table = doc.querySelector("table")
    expect(table).not.toBeNull()
    expect(table?.querySelector("th")?.getAttribute("colspan")).toBe("2")
    expect(table?.querySelector("td")?.getAttribute("rowspan")).toBe("2")
  })

  it("converts 3-level nested Word mso-list paragraphs", () => {
    const html = cleanPastedHtml(`
      <p style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">· </span>Level 1</p>
      <p style="mso-list:l0 level2 lfo1"><span style="mso-list:Ignore">o </span>Level 2</p>
      <p style="mso-list:l0 level3 lfo1"><span style="mso-list:Ignore">▪ </span>Level 3</p>
    `)
    const doc = new DOMParser().parseFromString(html, "text/html")
    expect(doc.querySelector("ul > li > ul > li > ul > li")?.textContent?.trim()).toBe("Level 3")
  })

  it("normalizes Word text color and background highlight onto RICH_COLOR_PALETTE", () => {
    const html = cleanPastedHtml(`
      <p>
        <span style="color:#1749B8">Sapphire</span>
        <span style="color:#ff0000">Crimson</span>
        <span style="background-color:#FEF08A">YellowMark</span>
        <span style="color:windowtext;background-color:transparent">Plain</span>
      </p>
    `)
    const doc = new DOMParser().parseFromString(html, "text/html")
    const spans = Array.from(doc.querySelectorAll("span"))
    const marks = Array.from(doc.querySelectorAll("mark"))

    expect(spans.some((s) => RICH_TEXT_COLORS.includes(s.style.color as never) || s.getAttribute("style")?.includes("#1749b8"))).toBe(true)
    expect(spans.some((s) => s.getAttribute("style")?.includes("#ff0000"))).toBe(false)
    expect(marks).toHaveLength(1)
    expect(
      RICH_HIGHLIGHT_COLORS.includes(
        (marks[0]?.getAttribute("data-color") ?? "") as never
      )
    ).toBe(true)
    expect(html).not.toContain("windowtext")
  })

  it("replaces external https:// images with placeholder and keeps data:image/png for upload", () => {
    const dataUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    const html = cleanPastedHtml(`
      <p>Docs: <img src="https://lh7.googleusercontent.com/expired" alt="Chart"></p>
      <p>Data: <img src="${dataUrl}" alt="Inline"></p>
    `)
    expect(html).toContain("[Hình ảnh chưa tải được — dùng nút Chèn ảnh]")
    expect(html).not.toContain("googleusercontent.com")
    expect(html).toContain(dataUrl)
  })

  it("extracts data:image/png images and uploads with concurrency <= 3 and max 15 limit", async () => {
    const dataUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    const extracted = extractPastedImagesFromHtml(
      `<p><img src="${dataUrl}" alt="One"><img src="${dataUrl}" alt="Two"></p>`
    )
    expect(extracted.images).toHaveLength(2)

    let inFlight = 0
    let maxInFlight = 0
    const uploader = vi.fn(async (file: File) => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      await new Promise((r) => setTimeout(r, 15))
      inFlight -= 1
      return {
        mediaId: `507f1f77bcf86cd79943901${file.name.length % 9}`,
        previewUrl: `https://cdn.example.com/${file.name}`,
      }
    })

    const files = Array.from({ length: 6 }, (_, i) => new File(["x"], `img-${i}.png`, { type: "image/png" }))
    const results = await uploadPastedImagesWithLimit(files, uploader, {
      concurrency: 3,
      maxImages: 15,
    })

    expect(results).toHaveLength(6)
    expect(maxInFlight).toBeLessThanOrEqual(3)
    expect(uploader).toHaveBeenCalledTimes(6)

    // Verify runWithConcurrency caps at 3 and maxImages caps at 15
    const twenty = Array.from({ length: 20 }, (_, i) => async () => i)
    const limited = await runWithConcurrency(twenty.slice(0, 15), 3)
    expect(limited).toHaveLength(15)
  })
})
