import { IconArrowDown } from "@tabler/icons-react"
import { LandingPoster } from "./landing-poster"
import { PlatformLink } from "./landing-links"
import styles from "./landing.module.css"

export function LandingHero() {
  return (
    <section aria-labelledby="landing-title" className={styles.hero}>
      <div className={`${styles.wrap} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden />
            Học & luyện thi IELTS
          </p>
          <h1 id="landing-title" className={styles.heroTitle} lang="en">
            <span>IELTS</span>
            <span>
              Lovers<span className={styles.heroPeriod}>.</span>
            </span>
          </h1>
          <p className={styles.heroTagline} lang="en">
            For the love of learning.
          </p>
          <p className={styles.heroDescription}>
            Một nơi để luyện tiếng Anh và làm quen với bài thi IELTS trên máy
            tính.
          </p>
          <PlatformLink>Vào nền tảng</PlatformLink>
        </div>
        <LandingPoster />
        <a href="#cach-hoc" className={styles.scrollLink}>
          <IconArrowDown width={16} height={16} stroke={1.8} aria-hidden />
          Khám phá cách học
        </a>
      </div>
    </section>
  )
}
