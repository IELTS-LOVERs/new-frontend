"use client"

import { useState } from "react"
import { IconBook2, IconDeviceDesktop } from "@tabler/icons-react"
import styles from "./landing.module.css"

const choices = ["True", "False", "Not given"]
const modes = ["Reading", "Writing"] as const
type Mode = (typeof modes)[number]

export function PlatformPreview() {
  const [mode, setMode] = useState<Mode>("Reading")
  const [answer, setAnswer] = useState("")
  const [draft, setDraft] = useState("")
  const count = draft.trim().split(/\s+/).filter(Boolean).length
  const reading = mode === "Reading"

  return (
    <div
      className={styles.preview}
      role="region"
      aria-label="Bản xem thử phòng thi"
    >
      <div className={styles.previewChrome}>
        <span>
          <IconDeviceDesktop size={17} aria-hidden /> Xem thử phòng thi
        </span>
        <div role="group" aria-label="Chọn kỹ năng xem thử">
          {modes.map((option) => (
            <button
              key={option}
              lang="en"
              type="button"
              aria-pressed={mode === option}
              onClick={() => setMode(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.previewBody}>
        <div className={styles.previewPassage} lang="en">
          <p className={styles.previewLabel}>
            <IconBook2 size={15} aria-hidden />
            {reading ? "Passage 1" : "Writing Task 2"}
          </p>
          {reading ? (
            <>
              <h3>How humpback whales communicate</h3>
              <p>
                Over millions of years,{" "}
                <mark>
                  humpback whales developed structured melodic sequences
                </mark>{" "}
                that travel across entire ocean basins during seasonal migration
                cycles.
              </p>
            </>
          ) : (
            <>
              <h3>University and work</h3>
              <p>
                Some people think universities should prepare students for
                specific jobs. Others believe universities should provide a
                broad education.
              </p>
              <p>Discuss both views and give your own opinion.</p>
            </>
          )}
        </div>
        <div className={styles.previewAnswer}>
          {reading ? (
            <fieldset lang="en">
              <legend>
                Humpback whales use structured songs to communicate.
              </legend>
              {choices.map((choice) => (
                <label key={choice}>
                  <input
                    type="radio"
                    name="preview-answer"
                    value={choice}
                    checked={answer === choice}
                    onChange={() => setAnswer(choice)}
                  />
                  {choice}
                </label>
              ))}
            </fieldset>
          ) : (
            <>
              <label className={styles.writingLabel} htmlFor="preview-draft">
                Bài viết của bạn
              </label>
              <textarea
                id="preview-draft"
                className={styles.previewDraft}
                lang="en"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Start writing here…"
              />
              <output
                htmlFor="preview-draft"
                aria-live="off"
                className={styles.previewCount}
              >
                {count} từ
              </output>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
