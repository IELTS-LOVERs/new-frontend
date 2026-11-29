"use client"

import * as React from "react"
import { DS_NAV_ITEMS } from "./_components/ds-data"
import { DsHeader, DsHero } from "./_components/ds-header-hero"
import { DsFoundations } from "./_components/ds-foundations"
import { DsComponents } from "./_components/ds-components"
import { DsFooter, DsRecipesSurfaces } from "./_components/ds-recipes-surfaces"

export function DesignSystemShowcase() {
  const [activeNav, setActiveNav] = React.useState<string>("foundations")

  React.useEffect(() => {
    const ids = DS_NAV_ITEMS.map((item) => item.id)
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!sections.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) {
          setActiveNav(visible.target.id)
        }
      },
      { threshold: [0.25, 0.55] }
    )

    sections.forEach((sec) => observer.observe(sec))
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <DsHeader activeNav={activeNav} />
      <main id="main-content">
        <DsHero />
        <DsFoundations />
        <DsComponents />
        <DsRecipesSurfaces />
      </main>
      <DsFooter />
    </>
  )
}
