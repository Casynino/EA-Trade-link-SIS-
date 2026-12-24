"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Film } from "./film"

export interface HeroSlide {
  /** First line, set in wide heavy capitals. */
  title: string
  /** Second line, set in gold italics. */
  accent: string
  /** One short sentence (wide screens only: a phone gets few words). */
  line: string
  href: string
  link: string
}

const EVERY_MS = 10_000

/** The capitals on one line, or two when that makes the longest line shorter (STUDY / ABROAD). */
function lines(title: string) {
  const w = title.trim().split(/\s+/)
  let best = [w.join(" ")]
  if (best[0].length > 7) for (let i = 1; i < w.length; i++) {
    const two = [w.slice(0, i).join(" "), w.slice(i).join(" ")]
    if (Math.max(...two.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = two
  }
  return best
}

/**
 * The opening of the site: our film of the university at night fills the whole screen, with the header over it.
 * The words are set like JOVA's opening: on a phone they stand in the sky just above the hall (title and link
 * only); on a wide screen they stand low on the left with the hall to the right. Their size follows the longest
 * line and the height of the screen, so they fit every window (the arrangements are in globals.css, `.hero`).
 * The words change every ten seconds so each side of the business gets its turn.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [at, setAt] = useState(0)

  useEffect(() => {
    if (slides.length < 2) return
    const tick = () => {
      if (document.visibilityState === "visible") setAt((i) => (i + 1) % slides.length)
    }
    // Restarting on every change means a slide the visitor picked gets its full time.
    const timer = window.setInterval(tick, EVERY_MS)
    return () => window.clearInterval(timer)
  }, [slides.length, at])

  const slide = slides[at]
  const caps = lines(slide.title)
  const longest = Math.max(...caps.map((l) => l.length), slide.accent.length * 0.56, 6)

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="What EA Trade Link does">
      <Film shot="home" className="hero-film" />
      {/* Darker sky behind the header and the words; on wide windows the left side too */}
      <div className="hero-shade pointer-events-none absolute inset-0 -z-[1]" aria-hidden />

      <div className="hero-words site-wrap">
        <div key={at} aria-live="polite" style={{ "--tall": `min(${(92 / longest).toFixed(2)}vw, 7.6svh, 5.5rem)`, "--wide": `min(${(40 / longest).toFixed(2)}vw, 12.5svh, 8rem)` } as React.CSSProperties}>
          <h1 className="hero-title site-display">
            {caps.map((l, i) => (
              <span key={l} className="site-rise block" style={{ animationDelay: `${i * 0.11}s` }}>{l}</span>
            ))}
            <span className="hero-accent site-serif site-rise block" style={{ animationDelay: `${caps.length * 0.11}s` }}>{slide.accent}</span>
          </h1>
          <p className="hero-text site-rise" style={{ animationDelay: "0.3s" }}>{slide.line}</p>
          <div className="site-rise mt-3 lg:mt-6" style={{ animationDelay: "0.4s" }}>
            <Link href={slide.href} className="site-link !text-[16px]">
              {slide.link}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hero-tabs" role="tablist" aria-label="Slides">
          {slides.map((s, i) => (
            <button key={s.href} type="button" role="tab" aria-selected={i === at} aria-label={`${s.title} ${s.accent}`} onClick={() => setAt(i)} className="grid h-8 place-items-center px-0.5">
              <span className="block h-[2px] rounded-full transition-all duration-500" style={{ width: i === at ? 32 : 16, background: i === at ? "#fff" : "rgba(255,255,255,0.45)" }} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
