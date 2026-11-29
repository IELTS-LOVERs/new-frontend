"use client"

import { useState } from "react"
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  MotionConfig,
  useReducedMotion,
} from "motion/react"
import * as m from "motion/react-m"
import { IconChevronRight } from "@tabler/icons-react"
import styles from "./landing.module.css"

const skills = [
  { name: "Listening", color: "#ffcf54", cue: "Khi nghe chỉ đường, hãy đánh dấu điểm xuất phát trước khi lần theo lộ trình." },
  {
    name: "Reading",
    color: "#c8ef82",
    cue: "Với câu True / False / Not Given, hãy tìm câu trong bài xác nhận hoặc bác bỏ nhận định.",
  },
  {
    name: "Writing",
    color: "#ff897c",
    cue: "Đọc lại một đoạn Task 2: ví dụ của bạn giải thích được luận điểm nào?",
  },
  {
    name: "Speaking",
    color: "#ffb9dc",
    cue: "Thử kể về một lần đổi kế hoạch. Nói rõ chuyện gì xảy ra và bạn đã xử lý ra sao.",
  },
]

const marks = [
  "M60 130a70 70 0 0 1 140 0M80 130a50 50 0 0 1 100 0M100 130a30 30 0 0 1 60 0M63 139h33v37H83a20 20 0 0 1-20-20zm101 0h33v17a20 20 0 0 1-20 20h-13z",
  "M56 77h49l26 22 26-22h48v102h-46l-28 22-28-22H56zM131 101v95M71 106h27l17 14M71 128h27l17 14m32-22 17-14h25m-42 36 17-14h25",
  "m75 160 87-87 27 27-87 87-39 13zM148 87l27 27m-100 46 27 27m-34-2 10 10m41-1h78",
  "M71 74h116a15 15 0 0 1 15 15v65a15 15 0 0 1-15 15h-54l-41 27v-27H71a15 15 0 0 1-15-15V89a15 15 0 0 1 15-15zm22 48h1m35 0h1m35 0h1",
]

export function LandingManifesto() {
  const [selected, setSelected] = useState(0)
  const reduceMotion = useReducedMotion()
  const skill = skills[selected]

  return (
    <section
      id="cach-hoc"
      aria-labelledby="manifesto-title"
      className={styles.manifesto}
    >
      <div className={`${styles.wrap} ${styles.manifestoGrid}`}>
        <div>
          <h2 id="manifesto-title" className={styles.sectionTitle}>
            Bốn kỹ năng, <em>bốn cách tập.</em>
          </h2>
          <div
            className={styles.skillList}
            role="group"
            aria-label="Khám phá bốn kỹ năng IELTS"
          >
            {skills.map(({ name }, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={selected === index}
                aria-controls="skills-artwork"
                className={styles.skillButton}
                onClick={() => setSelected(index)}
              >
                <span lang="en">{name}</span>
                <IconChevronRight width={19} height={19} aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <div id="skills-artwork" className={styles.skillArtwork}>
          <div
            className={styles.skillStamp}
            style={{ backgroundColor: skill.color }}
            aria-hidden="true"
          >
            <MotionConfig reducedMotion="user">
              <LazyMotion features={domAnimation}>
                <AnimatePresence initial={false}>
                  <m.svg
                    key={skill.name}
                    initial={reduceMotion ? false : { rotate: -13, scale: 0.9 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 240, damping: 17 }}
                    viewBox="0 0 260 260"
                    fill="none"
                    className={styles.skillStampSvg}
                  >
                    <circle
                      cx="130"
                      cy="130"
                      r="123"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeDasharray="2 6"
                    />
                    <circle
                      cx="130"
                      cy="130"
                      r="112"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d={marks[selected]}
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </m.svg>
                </AnimatePresence>
              </LazyMotion>
            </MotionConfig>
            <span className={styles.skillStampTag} lang="en">
              {skill.name}
            </span>
          </div>
          <p className={styles.skillCue} aria-live="polite">
            {skill.cue}
          </p>
        </div>
      </div>
    </section>
  )
}
