"use client"

import * as React from "react"
import "./globals.css"
import { formatApiError } from "@/lib/api/error-messages"

export default function GlobalError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  retry?: () => void
}) {
  React.useEffect(() => {
    console.error(error)
  }, [error])

  const message = formatApiError(
    error,
    "Ứng dụng gặp sự cố nghiêm trọng. Vui lòng thử tải lại trang."
  )
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.trim().length > 0
      ? error.digest.trim()
      : null

  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#ffffff",
          color: "#11161d",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "440px",
            borderRadius: "16px",
            border: "1px solid #d9dee7",
            backgroundColor: "#ffffff",
            padding: "24px",
          }}
        >
          <h1
            style={{
              margin: "0 0 8px 0",
              fontSize: "20px",
              fontWeight: 600,
              lineHeight: 1.3,
              color: "#11161d",
            }}
          >
            Ứng dụng gặp sự cố
          </h1>
          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#525d6c",
            }}
          >
            {message}
          </p>
          {digest && (
            <p
              style={{
                margin: "0 0 16px 0",
                fontSize: "12px",
                fontFamily: "monospace",
                color: "#525d6c",
              }}
            >
              Mã lỗi: {digest}
            </p>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              onClick={() => (retry ?? reset)()}
              style={{
                minHeight: "40px",
                padding: "0 16px",
                borderRadius: "12px",
                border: "1px solid #1644b8",
                backgroundColor: "#1644b8",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Thử lại
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error replaces root layout outside Next AppRouterContext */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: "40px",
                padding: "0 16px",
                borderRadius: "12px",
                border: "1px solid #8893a2",
                backgroundColor: "#ffffff",
                color: "#11161d",
                fontSize: "14px",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Về trang chủ
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
