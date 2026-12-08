import { describe, expect, it } from "vitest"
import { formatVideoTimestamp, parseVideoEmbed } from "./video-embed"

describe("parseVideoEmbed", () => {
  it("parses standard YouTube watch, youtu.be, embed, shorts, live and nocookie URLs", () => {
    expect(parseVideoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      videoId: "dQw4w9WgXcQ",
      embedUrl:
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?enablejsapi=1&rel=0&modestbranding=1",
    })

    expect(parseVideoEmbed("https://youtu.be/abcDEF_1234?t=45")).toEqual({
      provider: "youtube",
      videoId: "abcDEF_1234",
      embedUrl:
        "https://www.youtube-nocookie.com/embed/abcDEF_1234?enablejsapi=1&rel=0&modestbranding=1",
    })

    expect(parseVideoEmbed("https://www.youtube.com/shorts/xyz1234567")).toEqual({
      provider: "youtube",
      videoId: "xyz1234567",
      embedUrl:
        "https://www.youtube-nocookie.com/embed/xyz1234567?enablejsapi=1&rel=0&modestbranding=1",
    })

    expect(parseVideoEmbed("https://www.youtube.com/live/live_vid_01")).toEqual({
      provider: "youtube",
      videoId: "live_vid_01",
      embedUrl:
        "https://www.youtube-nocookie.com/embed/live_vid_01?enablejsapi=1&rel=0&modestbranding=1",
    })

    expect(
      parseVideoEmbed("https://www.youtube-nocookie.com/embed/embedId_99")
    ).toEqual({
      provider: "youtube",
      videoId: "embedId_99",
      embedUrl:
        "https://www.youtube-nocookie.com/embed/embedId_99?enablejsapi=1&rel=0&modestbranding=1",
    })
  })

  it("parses Vimeo and player.vimeo.com URLs", () => {
    expect(parseVideoEmbed("https://vimeo.com/987654321")).toEqual({
      provider: "vimeo",
      videoId: "987654321",
      embedUrl: "https://player.vimeo.com/video/987654321?api=1&dnt=1",
    })

    expect(parseVideoEmbed("https://player.vimeo.com/video/123456789?h=abc")).toEqual({
      provider: "vimeo",
      videoId: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?api=1&dnt=1",
    })
  })

  it("returns null for invalid, non-YouTube/Vimeo, or unsafe URLs", () => {
    expect(parseVideoEmbed("")).toBeNull()
    expect(parseVideoEmbed("not a url")).toBeNull()
    expect(parseVideoEmbed("javascript:alert(1)")).toBeNull()
    expect(parseVideoEmbed("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull()
    expect(parseVideoEmbed("https://vimeo.com/channels/staffpicks")).toBeNull()
  })

  it("formats video seconds to mm:ss or hh:mm:ss", () => {
    expect(formatVideoTimestamp(0)).toBe("00:00")
    expect(formatVideoTimestamp(255)).toBe("04:15")
    expect(formatVideoTimestamp(3665)).toBe("01:01:05")
  })
})
