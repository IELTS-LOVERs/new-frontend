import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Newsreader } from "next/font/google"
import Script from "next/script"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { AppProviders } from "@/components/providers/query-provider"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000"),
  title: {
    default: "IELTS LOVERs: Nền tảng luyện thi IELTS trên máy tính",
    template: "%s · IELTS LOVERs",
  },
  description:
    "Nền tảng luyện thi và chấm bài IELTS trên máy tính chuẩn học thuật dành cho học viên và giảng viên.",
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    title: "IELTS LOVERs: Nền tảng luyện thi IELTS trên máy tính",
    description:
      "Phòng thi hai cột Reading, Listening, Writing với lưu bài tự động và bảng tiến độ band điểm.",
    images: [{ url: "/logo.png", width: 1870, height: 1154, alt: "IELTS LOVERs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "IELTS LOVERs: Nền tảng luyện thi IELTS trên máy tính",
    description:
      "Phòng thi hai cột Reading, Listening, Writing với lưu bài tự động và bảng tiến độ band điểm.",
    images: ["/logo.png"],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e14" },
  ],
}

const geistSans = Geist({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
})

const fontMono = Geist_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mono",
  display: "swap",
})

const newsreaderSerif = Newsreader({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={cn(
        "antialiased font-sans [--font-heading:var(--font-sans)]",
        fontMono.variable,
        geistSans.variable,
        newsreaderSerif.variable
      )}
    >
      <body>
        <Script id="taste-hero-enter" strategy="beforeInteractive">
          {`document.documentElement.classList.add('m-enter');setTimeout(function(){document.documentElement.classList.add('m-enter-done');},700);`}
        </Script>
        <ThemeProvider>
          <AppProviders>
            <TooltipProvider>
              {children}
              <Toaster position="bottom-right" richColors />
            </TooltipProvider>
          </AppProviders>
        </ThemeProvider>
      </body>
    </html>
  )
}
