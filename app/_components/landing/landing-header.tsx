"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import { useAuthStore } from "@/stores/auth.store"
import { LandingLogo, PlatformLink } from "./landing-links"
import styles from "./landing.module.css"

export function LandingHeader() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    if (user) router.replace(getDefaultDashboardForRole(user.role))
  }, [router, user])

  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#main-content">
        Bỏ qua điều hướng
      </a>
      <div className={`${styles.wrap} ${styles.navigation}`}>
        <LandingLogo />
        <nav aria-label="Điều hướng chính" className={styles.navLinks}>
          <a href="#cach-hoc">Cách học</a>
          <a href="#nen-tang">Nền tảng</a>
          <a href="#lop-hoc">Lớp học</a>
        </nav>
        <PlatformLink
          href={user ? getDefaultDashboardForRole(user.role) : "/login"}
          variant="outline"
        >
          {user ? "Vào bảng điều khiển" : "Đăng nhập"}
        </PlatformLink>
      </div>
    </header>
  )
}
