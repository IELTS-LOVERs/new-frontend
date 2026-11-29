import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { IconArrowRight, IconArrowUpRight } from "@tabler/icons-react"
import styles from "./landing.module.css"

const FACEBOOK_URL = "https://www.facebook.com/nguyen.manhhung.1209"

export function LandingLogo() {
  return (
    <a className={styles.logo} href="#top">
      <Image
        src="/logo.png"
        alt="IELTS Lovers"
        width={923}
        height={625}
        sizes="(min-width: 1534px) 92px, (min-width: 1100px) 6vw, 66px"
      />
    </a>
  )
}

export function PlatformLink({
  children,
  href = "/student",
  variant = "solid",
}: {
  children: ReactNode
  href?: string
  variant?: "solid" | "light" | "outline"
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={styles.action}
      data-variant={variant}
    >
      {children}
      <IconArrowRight aria-hidden width={20} height={20} stroke={1.8} />
    </Link>
  )
}

export function FacebookLink({ button = false }: { button?: boolean }) {
  return (
    <a
      href={FACEBOOK_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={button ? styles.action : styles.footerLink}
      data-variant={button ? "light" : undefined}
      aria-label={
        button ? "Contact us (Facebook, mở tab mới)" : "Facebook (mở tab mới)"
      }
    >
      {button ? <span lang="en">Contact us</span> : "Facebook"}
      <IconArrowUpRight
        aria-hidden
        width={button ? 20 : 16}
        height={button ? 20 : 16}
        stroke={1.8}
      />
    </a>
  )
}
