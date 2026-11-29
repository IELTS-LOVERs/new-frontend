import { PlatformLink } from "./landing-links"
import { PlatformPreview } from "./platform-preview"
import styles from "./landing.module.css"

export function LandingPlatform() {
  return (
    <section
      id="nen-tang"
      aria-labelledby="platform-title"
      className={styles.platform}
    >
      <div className={`${styles.wrap} ${styles.platformGrid}`}>
        <div>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden />
            Nền tảng IELTS Lovers
          </p>
          <h2 id="platform-title" className={styles.sectionTitle}>
            Thử phòng thi
            <br />
            <em>IELTS</em>
          </h2>
          <p className={styles.sectionLead}>
            Chọn đáp án Reading hoặc chuyển sang Writing để viết thử và xem số từ.
          </p>
          <PlatformLink>Vào nền tảng</PlatformLink>
        </div>
        <PlatformPreview />
      </div>
    </section>
  )
}
