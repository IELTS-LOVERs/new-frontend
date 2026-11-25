import type { Metadata } from "next"
import Script from "next/script"
import { DesignSystemShowcase } from "./design-system-showcase"

export const metadata: Metadata = {
  title: "IELTS LOVERs Design System: Giao diện luyện thi học thuật C2",
  description:
    "Hệ thống màu sắc Oxford Slate-Navy, chữ song ngữ Newsreader và Geist, cùng các thành phần phòng thi Computer-delivered của IELTS LOVERs.",
  openGraph: {
    title: "IELTS LOVERs Design System: Giao diện luyện thi học thuật C2",
    description:
      "Hệ thống màu sắc Oxford Slate-Navy, chữ song ngữ Newsreader và Geist, cùng các thành phần phòng thi Computer-delivered của IELTS LOVERs.",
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
