import Link from "next/link"
import { FacebookLink, LandingLogo } from "./landing-links"
import styles from "./landing.module.css"

export function LandingContact() {
  return (
    <section
      id="lop-hoc"
      aria-labelledby="class-title"
      className={styles.contact}
    >
      <div className={`${styles.wrap} ${styles.contactGrid}`}>
        <div className={styles.contactCopy}>
          <h2 id="class-title" className={styles.sectionTitle} lang="en">
            Want to join
            <br /> <em>a class?</em>
          </h2>
          <p lang="en">Let&apos;s talk about your IELTS journey.</p>
          <FacebookLink button />
        </div>
        <svg
          className={styles.contactArt}
          viewBox="0 0 525 410"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="268"
            cy="205"
            r="164"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="268"
            cy="205"
            r="184"
            stroke="currentColor"
            strokeDasharray="2 7"
            strokeWidth="1.5"
          />
          <path
            d="m170 69 232 43-29 68v101l-261-48 44-60z"
            fill="#243144"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m163 61 232 43-29 68v101l-261-48 44-60z"
            fill="#ffcf54"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m149 165 217 108-56-61-126-62z"
            fill="#f3a741"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m121 154 311 62-64 62 38 72-315-60 55-59z"
            fill="#243144"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m116 145 311 62-64 62 38 72-315-60 55-59z"
            fill="#f7f6ed"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m129 161 269 54m-290 56 270 54"
            stroke="#243144"
            strokeWidth="1.5"
            strokeOpacity=".45"
          />
          <path
            d="M265 211c-17-29-51-11-42 15 5 17 32 39 32 39s33-11 45-27c17-21-9-48-35-27Z"
            fill="#ff675e"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="M422 101v45m-22-22h44m-37-15 30 30m0-30-30 30M87 299v32m-16-16h32"
            stroke="currentColor"
            strokeWidth="2.3"
          />
          <circle cx="98" cy="107" r="5" fill="currentColor" />
          <circle cx="444" cy="286" r="5" fill="currentColor" />
        </svg>
      </div>
    </section>
  )
}

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerGrid}`}>
        <div className={styles.footerIdentity}>
          <LandingLogo />
        </div>
        <nav aria-label="Điều hướng cuối trang" className={styles.footerNav}>
          <Link prefetch={false} href="/student" className={styles.footerLink}>
            Học viên
          </Link>
          <Link prefetch={false} href="/teacher" className={styles.footerLink}>
            Giáo viên
          </Link>
          <FacebookLink />
        </nav>
      </div>
    </footer>
  )
}
