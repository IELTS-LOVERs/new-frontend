"use client"

import { useRef } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import styles from "./landing.module.css"

gsap.registerPlugin(useGSAP)

export function LandingPoster() {
  const poster = useRef<HTMLDivElement>(null)
  const artwork = useRef<SVGSVGElement>(null)

  useGSAP(
    () => {
      const media = gsap.matchMedia()
      media.add(
        "(prefers-reduced-motion: no-preference)",
        () => {
          gsap.from("[data-poster-piece]", {
            y: 25,
            scale: 0.94,
            opacity: 0,
            transformOrigin: "50% 50%",
            duration: 0.64,
            stagger: 0.065,
            ease: "power3.out",
          })
        },
        poster
      )

      media.add(
        "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)",
        () => {
          const surface = poster.current
          const graphic = artwork.current
          if (!surface || !graphic) return

          const moveX = gsap.quickTo(graphic, "x", {
            duration: 0.42,
            ease: "power3.out",
          })
          const moveY = gsap.quickTo(graphic, "y", {
            duration: 0.42,
            ease: "power3.out",
          })
          const move = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return
            const rect = surface.getBoundingClientRect()
            moveX(((event.clientX - rect.left) / rect.width - 0.5) * 22)
            moveY(((event.clientY - rect.top) / rect.height - 0.5) * 18)
          }
          const reset = () => {
            moveX(0)
            moveY(0)
          }
          surface.addEventListener("pointermove", move, { passive: true })
          surface.addEventListener("pointerleave", reset)
          return () => {
            surface.removeEventListener("pointermove", move)
            surface.removeEventListener("pointerleave", reset)
          }
        },
        poster
      )

      return () => media.revert()
    },
    { scope: poster }
  )

  return (
    <div className={styles.poster} ref={poster} aria-hidden="true">
      <div className={styles.posterMarks}>
        <span>✳</span>
        <span>+</span>
      </div>
      <svg
        ref={artwork}
        className={styles.posterGraphic}
        viewBox="0 0 640 540"
        fill="none"
      >
        <defs>
          <pattern
            id="landing-poster-lines"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <path d="M0 3h6" stroke="#243144" strokeOpacity=".22" />
          </pattern>
        </defs>
        <g stroke="#f7f6ed" opacity=".85">
          <circle cx="324" cy="265" r="207" strokeWidth="1.2" />
          <circle
            cx="324"
            cy="265"
            r="222"
            strokeWidth="1.2"
            strokeDasharray="2 7"
          />
          <path d="M324 34v24m0 414v25M94 265h23m414 0h23M167 108l17 17m268 280 17 17m0-314-17 17M184 405l-17 17" />
        </g>

        <g data-poster-piece>
          <path
            d="M195 365C104 271 144 109 277 77c112-27 210 40 224 137l-68 16c-7-68-64-108-136-91-84 20-110 116-55 178z"
            fill="#ffcf54"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="M159 290C130 200 174 115 254 91m-84 200c-25-79 10-154 87-180"
            stroke="#243144"
            strokeWidth="1.5"
            opacity=".32"
          />
          <path d="m421 190 26-57 53 23-18 22-39-17z" fill="#ffcf54" />
        </g>

        <g data-poster-piece>
          <path
            d="M355 105c50-19 108-11 140 26 36 42 19 96-21 131l-38 33-44-53 34-32c24-22 30-42 16-58-13-15-42-18-66-9l-36 13z"
            fill="#ffb9dc"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="M364 125c45-16 99-9 123 23 25 35 10 76-26 108"
            stroke="#243144"
            strokeOpacity=".42"
            strokeWidth="1.5"
          />
        </g>

        <g data-poster-piece>
          <path
            d="M103 318c32-43 87-46 129-12l85 68c28 23 59 22 83-2l42-41 46 48-40 39c-50 50-116 57-175 9l-89-71c-14-11-33-10-44 4l-13 18-49-36z"
            fill="#c8ef82"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="M102 343c26-35 66-43 102-15l86 69c42 34 91 35 124-1l38-38"
            stroke="#243144"
            strokeOpacity=".45"
            strokeWidth="1.5"
          />
          <path
            d="M283 402c39 33 84 46 127 24-42 22-94 30-137 1l-38-31 20-16z"
            fill="url(#landing-poster-lines)"
          />
        </g>

        <g data-poster-piece>
          <path
            d="m118 137 239 160 137-13 58 78-169 23-33 46-18-40-242-166 45-20z"
            fill="#243144"
          />
          <path
            d="m119 129 240 160 138-13 57 77-169 23-34 47-18-40L91 217l45-20z"
            fill="#ff675e"
            stroke="#243144"
            strokeWidth="2"
          />
          <path
            d="m119 129 17 68 197 186 26-94z"
            fill="#ff7c68"
            stroke="#243144"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="m333 383 26-94 26 87-34 47z"
            fill="#e54f47"
            stroke="#243144"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="m151 186 189 137m-199-127 194 145m-204-139 199 154"
            stroke="#243144"
            strokeOpacity=".36"
            strokeWidth="1.25"
          />
          <path
            d="m387 343 127-14"
            stroke="#243144"
            strokeOpacity=".6"
            strokeWidth="1.5"
          />
        </g>

        <g data-poster-piece>
          <path
            d="M300 162c1 52 15 66 66 67-51 1-65 15-66 66-1-51-15-65-66-66 51-1 65-15 66-67Z"
            fill="#f8f6eb"
            stroke="#243144"
            strokeWidth="2.3"
          />
          <circle cx="300" cy="229" r="7" fill="#243144" />
          <path
            d="M521 91v40m-20-20h40m-34-14 28 28m0-28-28 28"
            stroke="#f8f6eb"
            strokeWidth="2.5"
          />
          <path
            d="M117 400v28m-14-14h28m393-1v26m-13-13h26"
            stroke="#f8f6eb"
            strokeWidth="2"
          />
          <path
            d="m501 236 10-10 10 10-10 10zM181 432l7-7 7 7-7 7z"
            fill="#f8f6eb"
          />
          <circle cx="210" cy="86" r="4" fill="#f8f6eb" />
          <circle cx="564" cy="267" r="5" stroke="#f8f6eb" strokeWidth="1.5" />
          <circle cx="78" cy="265" r="4" stroke="#f8f6eb" strokeWidth="1.5" />
        </g>
      </svg>
      <div className={styles.posterMarks}>
        <span>+</span>
        <span>✳</span>
      </div>
    </div>
  )
}
