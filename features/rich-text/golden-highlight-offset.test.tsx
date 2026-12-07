import * as React from "react"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { HighlightLayer } from "@/features/exam-engine/components/highlight-layer"
import {
  HL_TARGET_ATTR,
  getSelectionOffsets,
} from "@/features/exam-engine/lib/highlight"
import type { RichDoc } from "@/lib/api/types"
import { SELECTABLE_WALK_OPTS, walkRichDocText } from "./plain-text"
import { RICH_HIGHLIGHT_COLORS, RICH_TEXT_COLORS } from "./schema"
import { SelectableRichDoc } from "./selectable"

interface GoldenSeedFixture {
  id: string
  doc: RichDoc
  sampleTargetText: string
  richMedia?: Record<string, string>
}

function p(text: string): NonNullable<RichDoc["content"]>[number] {
  return { type: "paragraph", content: [{ type: "text", text }] }
}

function h(level: 1 | 2 | 3, text: string): NonNullable<RichDoc["content"]>[number] {
  return { type: "heading", attrs: { level }, content: [{ type: "text", text }] }
}

function img(mediaId: string, alt: string, caption?: string): NonNullable<RichDoc["content"]>[number] {
  return {
    type: "image",
    attrs: {
      mediaId,
      alt,
      ...(caption ? { caption } : {}),
      widthPct: 80,
    },
  }
}

function cell(text: string, header = false): NonNullable<RichDoc["content"]>[number] {
  return {
    type: header ? "tableHeader" : "tableCell",
    content: [p(text)],
  }
}

/**
 * 20 golden fixtures mirrored from `backend/api/src/scripts/seed.ts` and
 * `backend/api/src/scripts/seed-demo.ts` (Reading passages, Listening scripts,
 * Writing prompts) plus rich TipTap structures (`heading`, `bulletList`,
 * `orderedList`, `blockquote`, `codeBlock`, `table`, `image`, and palette colors).
 */
const GOLDEN_SEED_FIXTURES: GoldenSeedFixture[] = [
  {
    id: "01-seed-museum-reading",
    doc: {
      type: "doc",
      content: [
        p("The city museum first opened its doors in 1892 and has served the public every day since, including Mondays."),
      ],
    },
    sampleTargetText: "every day since",
  },
  {
    id: "02-seed-writing-task1",
    doc: {
      type: "doc",
      content: [
        p("The chart below shows the number of international students in three countries between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant."),
      ],
    },
    sampleTargetText: "international students",
  },
  {
    id: "03-demo-exam1-microforests",
    doc: {
      type: "doc",
      content: [
        h(2, "Urban Microforests"),
        p("Rapid urbanisation has prompted city planners to adopt compact Miyawaki microforests. Planted densely on plots as small as a tennis court, native saplings compete for sunlight and grow up to ten times faster than conventional parks."),
        p("Studies in Utrecht and Yokohama recorded a four-degree drop in summer surface temperature within three years, although maintenance during the first two winters remains essential for root stability."),
      ],
    },
    sampleTargetText: "Utrecht and Yokohama",
  },
  {
    id: "04-demo-exam1-thermal-storage",
    doc: {
      type: "doc",
      content: [
        h(2, "Thermal Storage Architecture"),
        p("Paragraph A: Historic courtyard homes in arid regions relied on thick adobe walls to absorb daytime heat and release warmth after sunset."),
        p("Paragraph B: Modern phase-change panels replicate this thermal lag using bio-based wax inside lightweight wallboards, cutting peak cooling loads by nearly a third."),
      ],
    },
    sampleTargetText: "bio-based wax",
  },
  {
    id: "05-demo-exam1-writing-task1",
    doc: {
      type: "doc",
      content: [
        p("The line graph below compares the percentage of households using renewable electricity across three European countries from 2010 to 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant."),
      ],
    },
    sampleTargetText: "renewable electricity",
  },
  {
    id: "06-demo-exam1-writing-task2",
    doc: {
      type: "doc",
      content: [
        p("Some urban planners argue that private cars should be banned from city centres to reduce emissions, while others believe improved public transport alone is sufficient. Discuss both views and give your own opinion."),
      ],
    },
    sampleTargetText: "improved public transport",
  },
  {
    id: "07-demo-exam2-weather-forecasting",
    doc: {
      type: "doc",
      content: [
        h(2, "Algorithmic Weather Forecasting"),
        p("Graph-based neural weather models now produce ten-day global forecasts in under two minutes on a single accelerator, whereas physics-based supercomputers require hours."),
        p("Meteorologists emphasize that these data-driven systems still rely on historical atmospheric reanalyses compiled by traditional agencies and struggle to predict unprecedented micro-scale storms."),
      ],
    },
    sampleTargetText: "historical atmospheric reanalyses",
  },
  {
    id: "08-demo-exam2-deep-sea-minerals",
    doc: {
      type: "doc",
      content: [
        h(2, "Deep-Sea Mineral Governance"),
        p("Polymetallic nodules on the abyssal plain form over millions of years around shell fragments. Marine biologists warn that sediment plumes generated by seabed collectors could smother filter-feeding sponges hundreds of metres away, prompting calls for a decade-long moratorium until baseline biodiversity surveys conclude."),
      ],
    },
    sampleTargetText: "decade-long moratorium",
  },
  {
    id: "09-demo-exam2-writing-task1-process",
    doc: {
      type: "doc",
      content: [
        p("The diagram illustrates the stages involved in recycling waste glass bottles into new commercial containers. Summarise the main stages and highlight key transformations."),
      ],
    },
    sampleTargetText: "waste glass bottles",
  },
  {
    id: "10-demo-exam2-writing-task2-ai",
    doc: {
      type: "doc",
      content: [
        p("Artificial intelligence tools are increasingly used in university coursework. Do the advantages of adopting AI in higher education outweigh the disadvantages?"),
      ],
    },
    sampleTargetText: "university coursework",
  },
  {
    id: "11-demo-exam3-night-markets",
    doc: {
      type: "doc",
      content: [
        h(2, "Night Markets & Civic Identity"),
        p("Once dismissed as informal street trade, curated night markets in Taipei and Bangkok now anchor municipal tourism strategies. Municipal audits indicate that micro-vendors earn nearly forty percent of their monthly revenue after 7 p.m., though noise ordinances increasingly require acoustic barriers near residential blocks."),
      ],
    },
    sampleTargetText: "acoustic barriers",
  },
  {
    id: "12-demo-exam3-acoustic-timber",
    doc: {
      type: "doc",
      content: [
        h(2, "Acoustic Timber Concert Halls"),
        p("Engineered spruce panels milled in curved ribs diffuse mid-frequency notes evenly across balconies. Unlike porous foam that absorbs energy prematurely, varnished timber preserves reverberation times near two seconds, an interval prized by symphonic conductors."),
      ],
    },
    sampleTargetText: "symphonic conductors",
  },
  {
    id: "13-demo-exam3-writing-task1",
    doc: {
      type: "doc",
      content: [
        p("The bar chart compares weekly hours spent on cultural activities by three age groups in 2015 and 2025. Summarise the main trends and make comparisons."),
      ],
    },
    sampleTargetText: "cultural activities",
  },
  {
    id: "14-demo-exam3-writing-task2",
    doc: {
      type: "doc",
      content: [
        p("Governments should invest more in preserving historic buildings than in constructing modern housing blocks. To what extent do you agree or disagree?"),
      ],
    },
    sampleTargetText: "preserving historic buildings",
  },
  {
    id: "15-demo-listening-sports-and-garden",
    doc: {
      type: "doc",
      content: [
        p("Welcome to Oakwood Sports Centre. Membership starts at 45 pounds per month, and our swimming pool opens at 6:30 on weekdays. Ask for Clara at the front desk."),
        p("Today we begin in the Glasshouse Pavilion built in 1884, then walk north toward the medicinal herb terrace."),
      ],
    },
    sampleTargetText: "Glasshouse Pavilion",
  },
  {
    id: "16-demo-listening-campus-sensors",
    doc: {
      type: "doc",
      content: [
        p("Our campus recycling hub is located behind the Library, collects e-waste every Friday, and has already diverted 18 tonnes of plastic."),
        p("Soil moisture sensors reduce irrigation waste by 28 percent, transmit readings via low-power radio, and require battery replacement only every four years."),
      ],
    },
    sampleTargetText: "low-power radio",
  },
  {
    id: "17-table-completion-with-colspan",
    doc: {
      type: "doc",
      content: [
        h(3, "Microforest Temperature Table"),
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [cell("City", true), cell("Cooling Drop", true), cell("Key Note", true)],
            },
            {
              type: "tableRow",
              content: [cell("Utrecht"), cell("4 degrees"), cell("Winter care needed")],
            },
            {
              type: "tableRow",
              content: [cell("Yokohama"), cell("4 degrees"), cell("Target table cell")],
            },
          ],
        },
        p("Post-table sentence remains aligned."),
      ],
    },
    sampleTargetText: "Target table cell",
  },
  {
    id: "18-image-before-and-between-paragraphs",
    richMedia: {
      "507f1f77bcf86cd799439051": "https://cdn.example.com/glass-diagram.png",
    },
    doc: {
      type: "doc",
      content: [
        img("507f1f77bcf86cd799439051", "Glass recycling diagram", "Figure 1: Must emit 0 DOM chars"),
        p("Paragraph immediately after image."),
        img("507f1f77bcf86cd799439052", "Missing image alt must also emit 0 chars"),
        p("Final paragraph after missing image."),
      ],
    },
    sampleTargetText: "immediately after image",
  },
  {
    id: "19-lists-blockquote-and-codeblock",
    doc: {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [p("Bullet item one")] },
            { type: "listItem", content: [p("Bullet item two")] },
          ],
        },
        {
          type: "orderedList",
          attrs: { start: 3 },
          content: [
            { type: "listItem", content: [p("Ordered item three")] },
          ],
        },
        {
          type: "blockquote",
          content: [p("Quoted evidence from the study.")],
        },
        {
          type: "codeBlock",
          content: [{ type: "text", text: "sensor.readMoisture()" }],
        },
      ],
    },
    sampleTargetText: "Quoted evidence",
  },
  {
    id: "20-colored-spans-and-highlights-with-table",
    richMedia: {
      "507f1f77bcf86cd799439061": "https://cdn.example.com/acoustic-hall.png",
    },
    doc: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Sapphire lead ",
              marks: [{ type: "textStyle", attrs: { color: RICH_TEXT_COLORS[3] } }],
            },
            {
              type: "text",
              text: "highlighted phrase",
              marks: [{ type: "highlight", attrs: { color: RICH_HIGHLIGHT_COLORS[2] } }],
            },
            { type: "text", text: " ending." },
          ],
        },
        img("507f1f77bcf86cd799439061", "Concert hall acoustics"),
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [cell("Material", true), cell("Reverberation", true)],
            },
            {
              type: "tableRow",
              content: [cell("Engineered spruce"), cell("Near two seconds")],
            },
          ],
        },
        p("Closing summary after table and image."),
      ],
    },
    sampleTargetText: "Closing summary after table and image.",
  },
]

function findTextNodeContaining(root: HTMLElement, needle: string): { node: Text; start: number } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current) {
    const textNode = current as Text
    const idx = (textNode.nodeValue ?? "").indexOf(needle)
    if (idx !== -1) {
      return { node: textNode, start: idx }
    }
    current = walker.nextNode()
  }
  return null
}

describe("20-seed-exam golden highlight offset parity", () => {
  afterEach(() => {
    cleanup()
  })

  it.each(GOLDEN_SEED_FIXTURES)(
    "preserves character-for-character DOM textContent and Range offsets for $id",
    ({ doc, sampleTargetText, richMedia }) => {
      const expectedText = walkRichDocText(doc, SELECTABLE_WALK_OPTS)
      const Layer = HighlightLayer as React.ComponentType<
        Omit<React.ComponentProps<typeof HighlightLayer>, "children">
      >

      const { container } = render(
        React.createElement(
          Layer,
          {
            sectionIndex: 0,
            items: [],
            onItemsChange: () => {},
          },
          React.createElement(SelectableRichDoc, {
            targetId: "passage",
            doc,
            richMedia,
          })
        )
      )

      const root = container.querySelector(`[${HL_TARGET_ATTR}="passage"]`) as HTMLElement
      expect(root).not.toBeNull()
      expect(root.textContent).toBe(expectedText)

      const found = findTextNodeContaining(root, sampleTargetText)
      expect(found).not.toBeNull()

      const range = document.createRange()
      range.setStart(found!.node, found!.start)
      range.setEnd(found!.node, found!.start + sampleTargetText.length)

      const offsets = getSelectionOffsets(range, root)
      expect(offsets).not.toBeNull()
      expect(expectedText.slice(offsets!.start, offsets!.end)).toBe(sampleTargetText)
    }
  )
})
