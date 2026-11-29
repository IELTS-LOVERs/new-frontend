"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { getDefaultDashboardForRole } from "@/lib/redirect-utils"
import { useAuthStore } from "@/stores/auth.store"
import { LandingHeader } from "./_components/landing/landing-header"
import { LandingHero } from "./_components/landing/landing-hero"
import { LandingCapabilities } from "./_components/landing/landing-capabilities"
import { LandingWorkflows } from "./_components/landing/landing-workflows"
import { LandingFooter } from "./_components/landing/landing-footer"

export default function LandingPage() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)

  React.useEffect(() => {
    if (user) {
      router.replace(getDefaultDashboardForRole(user.role))
    }
  }, [user, router])

  const roleLabel =
    user?.role === "admin"
      ? "Quản trị viên"
      : user?.role === "teacher"
        ? "Giáo viên"
        : "Học sinh"

  return (
    <div className="isolate flex min-h-screen flex-col bg-background text-foreground">
      <LandingHeader user={user} roleLabel={roleLabel} />
      <main id="main-content" className="min-w-0 flex-1">
        <LandingHero />
        <LandingCapabilities />
        <LandingWorkflows />
      </main>
      <LandingFooter />
    </div>
  )
}
