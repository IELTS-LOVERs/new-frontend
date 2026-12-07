import { describe, expect, it } from "vitest"
import cases from "./lib/essay-text.cases.json"
import { countEssayWords, normalizeEssayText } from "./lib/essay-text"

describe("essay-text parity with backend cases", () => {
  for (const tc of cases.normalizeCases) {
    it(`normalizeEssayText: ${tc.name}`, () => {
      expect(normalizeEssayText(tc.input)).toBe(tc.expected)
    })
  }

  for (const tc of cases.wordCountCases) {
    it(`countEssayWords: ${tc.name}`, () => {
      expect(countEssayWords(tc.input)).toBe(tc.expected)
    })
  }
})
