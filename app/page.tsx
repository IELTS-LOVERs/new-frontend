import type { Metadata } from "next"
import { LandingHeader } from "./_components/landing/landing-header"
import { LandingHero } from "./_components/landing/landing-hero"
import { LandingManifesto } from "./_components/landing/landing-manifesto"
import { LandingPlatform } from "./_components/landing/landing-platform"
import {
  LandingContact,
  LandingFooter,
} from "./_components/landing/landing-footer"
import styles from "./_components/landing/landing.module.css"

const title = "IELTS Lovers · For the love of learning"
const description =
  "Luyện IELTS theo nhịp của bạn. Khám phá nền tảng luyện thi trên máy tính và kết nối với IELTS Lovers để hỏi về lớp học."

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: {
    type: "website",
    locale: "vi_VN",
    title,
    description,
    images: [
      { url: "/logo.png", width: 923, height: 625, alt: "IELTS Lovers" },
    ],
  },
  twitter: { card: "summary", title, description, images: ["/logo.png"] },
}

export default function LandingPage() {
  return (
    <div id="top" className={styles.landing}>
      <LandingHeader />
      <main id="main-content" tabIndex={-1}>
        <LandingHero />
        <LandingManifesto />
        <LandingPlatform />
        <LandingContact />
      </main>
      <LandingFooter />
    </div>
  )
}
