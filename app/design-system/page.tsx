import type { Metadata } from "next"
import Script from "next/script"
import { DesignSystemShowcase } from "./design-system-showcase"

export const metadata: Metadata = {
  title: "IELTS LOVERs Design System: Hệ thống Giao diện Luyện thi IELTS",
  description:
    "Hệ thống màu sắc Sapphire Studio & Warm Ivory, bộ chữ Google Sans, Google Sans Code và Newsreader cùng các thành phần phòng thi IELTS LOVERs.",
  openGraph: {
    title: "IELTS LOVERs Design System: Hệ thống Giao diện Luyện thi IELTS",
    description:
      "Hệ thống màu sắc Sapphire Studio & Warm Ivory, bộ chữ Google Sans, Google Sans Code và Newsreader cùng các thành phần phòng thi IELTS LOVERs.",
    images: [{ url: "/logo.png", width: 1870, height: 1154, alt: "IELTS LOVERs" }],
  },
  other: {
    "page-type": "software",
    "site-kind": "software",
  },
}

export default function DesignSystemPage() {
  return (
    <>
      <Script
        id="taste-moments"
        type="module"
        src="/assets/moments/moments.js"
        strategy="afterInteractive"
      />
      <DesignSystemShowcase />
    </>
  )
}
