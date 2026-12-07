import type { PracticeSkill } from "./practice-skill"

export type PracticeCoverPattern = "grid" | "waves" | "arcs" | "lines"

export interface PracticeCoverPalette {
  id: string
  from: string
  to: string
  accent: string
  ink: string
}

export interface PracticeCoverSpec {
  variantIndex: number
  palette: PracticeCoverPalette
  pattern: PracticeCoverPattern
  monogram: string
  skillLabel: string
}

export interface PracticeCoverInput {
  examId: string
  title: string
  skill: PracticeSkill
  collectionName?: string | null
}

const PRACTICE_COVER_PALETTES: readonly PracticeCoverPalette[] = [
  {
    id: "oxford-navy",
    from: "#222c38",
    to: "#2e3947",
    accent: "#d8b07e",
    ink: "#f8fafc",
  },
  {
    id: "cobalt-scholar",
    from: "#123796",
    to: "#1644b8",
    accent: "#93c5fd",
    ink: "#ffffff",
  },
  {
    id: "forest-folio",
    from: "#115c38",
    to: "#157347",
    accent: "#a3d9bc",
    ink: "#ffffff",
  },
  {
    id: "academic-brass",
    from: "#5c3c13",
    to: "#7d521b",
    accent: "#e2be8f",
    ink: "#fdf8ef",
  },
  {
    id: "slate-archive",
    from: "#1e293b",
    to: "#334155",
    accent: "#cbd5e1",
    ink: "#f8fafc",
  },
  {
    id: "oxford-slate",
    from: "#222c38",
    to: "#2e3947",
    accent: "#d8b07e",
    ink: "#f3f5f8",
  },
]

const SKILL_LABEL: Record<PracticeSkill, string> = {
  reading: "READING",
  listening: "LISTENING",
  writing: "WRITING",
  speaking: "SPEAKING",
}

const SKILL_MONOGRAM: Record<PracticeSkill, string> = {
  reading: "R",
  listening: "L",
  writing: "W",
  speaking: "S",
}

const SKILL_PATTERNS: Record<PracticeSkill, readonly PracticeCoverPattern[]> = {
  reading: ["grid", "arcs", "lines", "grid"],
  listening: ["waves", "arcs", "waves", "grid"],
  writing: ["lines", "arcs", "lines", "grid"],
  speaking: ["waves", "grid", "arcs", "waves"],
}

/**
 * Deterministic 32-bit FNV-1a-style hash so cover artwork stays identical
 * regardless of list position, sorting, or active filters.
 */
export function hashPracticeCoverKey(key: string): number {
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function deriveMonogram(
  collectionName: string | null | undefined,
  skill: PracticeSkill
): string {
  const trimmed = collectionName?.trim()
  if (!trimmed) {
    return SKILL_MONOGRAM[skill]
  }

  const camMatch = /\bcam(?:bridge)?(?:\s+ielts)?\s*(\d{1,2})\b/i.exec(trimmed)
  if (camMatch?.[1]) {
    return `C${Number(camMatch[1])}`
  }

  const volMatch = /\bvol(?:ume)?\s*(\d{1,2})\b/i.exec(trimmed)
  if (volMatch?.[1]) {
    return `V${Number(volMatch[1])}`
  }

  const words = trimmed
    .split(/[\s\-_/]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean)

  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join("")
  }

  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase()
  }

  return SKILL_MONOGRAM[skill]
}

export function getPracticeCoverSpec(input: PracticeCoverInput): PracticeCoverSpec {
  const seed = `${input.examId || input.title}::${input.skill}`
  const hash = hashPracticeCoverKey(seed)
  const variantIndex = hash % PRACTICE_COVER_PALETTES.length
  const palette = PRACTICE_COVER_PALETTES[variantIndex]
  const skillPatterns = SKILL_PATTERNS[input.skill]
  const pattern = skillPatterns[(hash >>> 3) % skillPatterns.length]

  return {
    variantIndex,
    palette,
    pattern,
    monogram: deriveMonogram(input.collectionName, input.skill),
    skillLabel: SKILL_LABEL[input.skill],
  }
}

export function resolveCustomBannerUrl(bannerUrl?: string | null): string | null {
  if (!bannerUrl) return null
  const trimmed = bannerUrl.trim()
  return trimmed.length > 0 ? trimmed : null
}
