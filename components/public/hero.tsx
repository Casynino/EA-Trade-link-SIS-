"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Scene } from "./scene"

export interface HeroSlide {
  /** First line, set in wide heavy capitals. */
  title: string
  /** Second line, set in gold italics. */
  accent: string
  /** One short sentence. */
  line: string
  href: string
  link: string
}

const EVERY_MS = 10_000

/**
 * The opening of the site: our own scene of Guangzhou, drawn live by the page, with the header
 * over it. On a computer the hall stands to the right and the words to the
 * left; on phones and upright windows the words stand on top and the film sits
 * under them (the three arrangements are in globals.css, `.hero`). The words
 * change every ten seconds so each side of the business gets its turn.
 */
/** The words lie on the left: towers standing in this share of the width must stay under them. */
const HERO_SPAN: [number, number] = [0, 0.85]

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [at, setAt] = useState(0)
  const words = useRef<HTMLDivElement>(null)
  // How far down the words reach inside the banner: the scene keeps its buildings below that line.
  const clear = () => (words.current ? words.current.offsetTop + words.current.offsetHeight : 0)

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

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="What EA Trade Link does">
      <Scene className="hero-film" side clear={clear} span={HERO_SPAN} />

      {/* Darker sky behind the header and the words; on wide windows the left side too */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-[1] h-[58%] bg-gradient-to-b from-[#070b1c]/85 via-[#070b1c]/35 to-transparent" aria-hidden />
      <div className="hero-wide pointer-events-none absolute inset-y-0 left-0 -z-[1] w-[64%] bg-gradient-to-r from-[#070b1c]/95 via-[#070b1c]/70 to-transparent" aria-hidden />
      {/* The foot of the picture runs into the page */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#070b1c] to-transparent" aria-hidden />

      <div ref={words} className="hero-words site-wrap">
        <div key={at} aria-live="polite" className="max-w-[36rem]">
          <h1 className="hero-title site-display [text-shadow:0_2px_28px_rgba(4,7,20,0.55)]">
            <span className="site-rise block">{slide.title}</span>
            <span className="site-serif site-rise block text-[1.06em] leading-[1.02]" style={{ animationDelay: "0.12s" }}>
              {slide.accent}
            </span>
          </h1>
          <p
            className="hero-text site-rise mt-4 text-[15px] leading-relaxed sm:text-[16px]"
            style={{ color: "rgba(243,241,234,0.86)", animationDelay: "0.24s" }}
          >
            {slide.line}
          </p>
          <div className="site-rise mt-5" style={{ animationDelay: "0.34s" }}>
            <Link href={slide.href} className="site-link !text-[15px]">
              {slide.link}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hero-tabs site-wrap pb-4 sm:pb-6">
          <div className="flex gap-2" role="tablist" aria-label="Slides">
            {slides.map((s, i) => (
              <button
                key={s.href}
                type="button"
                role="tab"
                aria-selected={i === at}
                aria-label={`${s.title} ${s.accent}`}
                onClick={() => setAt(i)}
                className="flex h-11 flex-1 items-center sm:max-w-[72px]"
              >
                <span
                  className="block h-[2px] w-full rounded-full transition-colors duration-500"
                  style={{ background: i === at ? "var(--gold)" : "rgba(243,241,234,0.3)" }}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
