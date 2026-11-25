import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import {
  getPracticeCoverSpec,
  hashPracticeCoverKey,
  resolveCustomBannerUrl,
} from "./practice-cover"

describe("practice-cover", () => {
  it("contains zero external unsplash or http(s) URLs in source", () => {
    const source = readFileSync(
      resolve(__dirname, "practice-cover.ts"),
      "utf-8"
    )
    expect(source).not.toMatch(/unsplash\.com/i)
    expect(source).not.toMatch(/https?:\/\//i)
  })

  it("returns deterministic spec for identical input across repeated calls (independent of list position)", () => {
    const input = {
      examId: "exam-cam-18-r1",
      title: "Cambridge 18 Test 1 Reading",
      skill: "reading" as const,
      collectionName: "Cambridge 18",
    }

    const first = getPracticeCoverSpec(input)
    const second = getPracticeCoverSpec({ ...input })

    expect(first).toEqual(second)
    expect(first.skillLabel).toBe("READING")
    expect(first.monogram).toBe("C18")
  })

  it("produces stable hashes without index and distinguishes different keys", () => {
    expect(hashPracticeCoverKey("exam-1")).toBe(hashPracticeCoverKey("exam-1"))
    expect(hashPracticeCoverKey("exam-1")).not.toBe(
      hashPracticeCoverKey("exam-2")
    )
  })

  it("derives monograms for Cambridge, Volume, custom collection, and fallback skill initial", () => {
    expect(
      getPracticeCoverSpec({
        examId: "e1",
        title: "Test",
        skill: "listening",
        collectionName: "Cambridge IELTS 19",
      }).monogram
    ).toBe("C19")

    expect(
      getPracticeCoverSpec({
        examId: "e2",
        title: "Test",
        skill: "listening",
        collectionName: "Vol 4",
      }).monogram
    ).toBe("V4")

    expect(
      getPracticeCoverSpec({
        examId: "e3",
        title: "Test",
        skill: "writing",
        collectionName: "Road to IELTS",
      }).monogram
    ).toBe("RTI")

    expect(
      getPracticeCoverSpec({
        examId: "e4",
        title: "Test",
        skill: "writing",
        collectionName: null,
      }).monogram
    ).toBe("W")
  })

  it("resolves custom banner URL cleanly and rejects blank strings", () => {
    expect(resolveCustomBannerUrl("  /media/banner.png  ")).toBe(
      "/media/banner.png"
    )
    expect(resolveCustomBannerUrl("   ")).toBeNull()
    expect(resolveCustomBannerUrl(undefined)).toBeNull()
    expect(resolveCustomBannerUrl(null)).toBeNull()
  })
})
