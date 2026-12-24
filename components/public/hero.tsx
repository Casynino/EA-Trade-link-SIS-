"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Scene } from "./scene"

export interface HeroSlide {
  /** First line, set in wide heavy capitals. */
  title: string
  /** A name that must stay on one line (CANTON FAIR), never split in two. */
  oneLine?: boolean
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
 * The opening of the site fills the whole screen, with the header over it, and it is the same live city on every
 * screen: the river, the Canton Tower, the fair hall, the twin towers, the university and EA's port, so a visitor
 * sees every side of the business at once (Nino, 2026-12-24: the phone must show the whole business like the PC,
 * only a little closer; never one building filmed close).
 * On a phone or tablet the words stand in the sky at the top and the city comes up to just under them.
 * On a wide screen the words stand low on the left and the city on the right.
 * Their size follows the longest line and the height of the screen, so they fit every window (the arrangements
 * are in globals.css, `.hero`). The words change every ten seconds so each side of the business gets its turn.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [at, setAt] = useState(0)
  const words = useRef<HTMLDivElement>(null)
  // How far down the words reach inside the banner: on a phone the city keeps its towers below that line.
  // The lowest reach seen at this window width is kept, so the city does not move when a shorter slide comes.
  const reach = useRef({ width: 0, down: 0 })
  const clear = () => {
    if (!words.current) return 0
    if (reach.current.width !== window.innerWidth) reach.current = { width: window.innerWidth, down: 0 }
    return (reach.current.down = Math.max(reach.current.down, words.current.offsetTop + words.current.offsetHeight))
  }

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
  const caps = slide.oneLine ? [slide.title.trim()] : lines(slide.title)
  // Every slide has the same look as the first (Nino, 2026-12-24): the size of the letters is worked out once from
  // the longest line of any slide, so it never changes from slide to slide.
  const all = slides.map((s) => ({ caps: s.oneLine ? [s.title.trim()] : lines(s.title), accent: s.accent }))
  const longest = Math.max(...all.flatMap((s) => [...s.caps.map((l) => l.length), s.accent.length * 0.56]), 6)
  // On a phone the capitals set the size, and the gold line is fitted to be exactly as wide as the widest line of
  // capitals (within a narrow range, so it is about the same size on every slide) and the words read as one block (Nino, 2026-12-24: "on a scholarship" under ABROAD,
  // "in China" under BUSINESS). `fit` is its size against the capitals: a first guess here, then measured on the page.
  const capsLong = Math.max(...all.flatMap((s) => s.caps.map((l) => l.length)), 5.5)
  const guess = Math.min(0.88, Math.max(0.8, (Math.max(...caps.map((l) => l.length)) * 0.78) / (slide.accent.length * 0.37)))
  const [fit, setFit] = useState<number | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const measure = () => {
      const h = heading.current
      if (!h) return
      const lines = [...h.querySelectorAll<HTMLElement>("[data-cap]")], gold = h.querySelector<HTMLElement>("[data-gold]")
      if (!lines.length || !gold || !gold.offsetWidth) return
      const size = parseFloat(getComputedStyle(gold).fontSize) / parseFloat(getComputedStyle(h).fontSize)
      setFit(Math.min(0.88, Math.max(0.8, (size * Math.max(...lines.map((l) => l.offsetWidth))) / gold.offsetWidth)))
    }
    setFit(null)
    const id = requestAnimationFrame(measure)
    document.fonts?.ready.then(measure)
    window.addEventListener("resize", measure)
    return () => { cancelAnimationFrame(id); window.removeEventListener("resize", measure) }
  }, [at])

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="What EA Trade Link does">
      <Scene className="hero-film" side clear={clear} />
      {/* Darker sky behind the header and the words; on wide windows the left side too */}
      <div className="hero-shade pointer-events-none absolute inset-0 -z-[1]" aria-hidden />

      <div ref={words} className="hero-words site-wrap">
        <div key={at} aria-live="polite" style={{ "--tall": `min(${(88 / (capsLong * 0.78)).toFixed(2)}vw, 6.3svh, 5.5rem)`, "--fit": (fit ?? guess).toFixed(3), "--wide": `min(${(40 / longest).toFixed(2)}vw, 12.5svh, 8rem)` } as React.CSSProperties}>
          <h1 ref={heading} className="hero-title site-display">
            {caps.map((l, i) => (
              <span key={l} data-cap className="site-rise block w-fit" style={{ animationDelay: `${i * 0.11}s` }}>{l}</span>
            ))}
            <span data-gold className="hero-accent site-serif site-rise block w-fit whitespace-nowrap" style={{ animationDelay: `${caps.length * 0.11}s` }}>{slide.accent}</span>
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
