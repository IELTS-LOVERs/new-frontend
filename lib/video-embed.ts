export type VideoEmbedProvider = "youtube" | "vimeo"

export interface VideoEmbedInfo {
  provider: VideoEmbedProvider
  videoId: string
  embedUrl: string
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,32}$/
const VIMEO_ID_REGEX = /^\d{4,20}$/

/**
 * Parses YouTube (standard, youtu.be, embed, shorts, live, youtube-nocookie)
 * and Vimeo URLs into normalized provider + ID + privacy-friendly embed URL.
 */
export function parseVideoEmbed(rawUrl: string | null | undefined): VideoEmbedInfo | null {
  if (!rawUrl || typeof rawUrl !== "string") return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "")

  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0]
    if (id && YOUTUBE_ID_REGEX.test(id)) {
      return {
        provider: "youtube",
        videoId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0&modestbranding=1`,
      }
    }
    return null
  }

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const vParam = parsed.searchParams.get("v")
    if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
      return {
        provider: "youtube",
        videoId: vParam,
        embedUrl: `https://www.youtube-nocookie.com/embed/${vParam}?enablejsapi=1&rel=0&modestbranding=1`,
      }
    }
    const segs = parsed.pathname.split("/").filter(Boolean)
    if (
      (segs[0] === "embed" || segs[0] === "shorts" || segs[0] === "live") &&
      segs[1] &&
      YOUTUBE_ID_REGEX.test(segs[1])
    ) {
      return {
        provider: "youtube",
        videoId: segs[1],
        embedUrl: `https://www.youtube-nocookie.com/embed/${segs[1]}?enablejsapi=1&rel=0&modestbranding=1`,
      }
    }
    return null
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const segs = parsed.pathname.split("/").filter(Boolean)
    const candidate = segs[0] === "video" ? segs[1] : segs[0]
    if (candidate && VIMEO_ID_REGEX.test(candidate)) {
      return {
        provider: "vimeo",
        videoId: candidate,
        embedUrl: `https://player.vimeo.com/video/${candidate}?api=1&dnt=1`,
      }
    }
    return null
  }

  return null
}

/**
 * Formats seconds as `MM:SS` (or `HH:MM:SS` when >= 1 hour) for timestamps.
 */
export function formatVideoTimestamp(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}
