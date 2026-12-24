"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"

export interface HeroSlide {
  /** First line, set in wide heavy capitals. */
  title: string
  /** Second line, set in gold italics. */
  accent: string
  /** One short sentence; left out on phones to keep the picture clear. */
  line: string
  href: string
  link: string
  image: string
}

const EVERY_MS = 10_000

/**
 * The opening of the site: one full-screen picture with the header lying over
 * it. The words change every ten seconds so each side of the business — study,
 * trade, events, jobs — gets the whole screen in turn.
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

  return (
    <section
      className="relative flex min-h-[560px] flex-col justify-end overflow-hidden"
      style={{ height: "min(100svh, 880px)" }}
      aria-roledescription="carousel"
      aria-label="What EA Trade Link does"
    >
      {slides.map((s, i) => (
        <div
          key={s.href}
          className="absolute inset-0 transition-opacity duration-[1200ms]"
          style={{ opacity: i === at ? 1 : 0 }}
          aria-hidden
        >
          <Image
            key={i === at ? `on-${at}` : `off-${i}`}
            src={s.image}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className={`object-cover ${i === at ? "site-drift" : ""}`}
          />
        </div>
      ))}

      {/* Dark edges so the words and the header stay readable on any picture */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, #070b1c 4%, rgba(7,11,28,0.72) 34%, rgba(7,11,28,0.12) 62%, rgba(7,11,28,0.5) 100%)",
        }}
        aria-hidden
      />
      <div
        className="absolute inset-0 hidden md:block"
        style={{ background: "linear-gradient(to right, rgba(7,11,28,0.78), rgba(7,11,28,0) 62%)" }}
        aria-hidden
      />

      <div className="site-wrap relative pb-8 sm:pb-12">
        <div key={at} aria-live="polite">
          <h1 className="site-display text-[clamp(2.7rem,10.5vw,6rem)]">
            <span className="site-rise block">{slide.title}</span>
            <span className="site-serif site-rise block text-[1.06em] leading-[1.02]" style={{ animationDelay: "0.12s" }}>
              {slide.accent}
            </span>
          </h1>
          <p
            className="site-rise mt-5 hidden max-w-md text-[16px] leading-relaxed sm:block"
            style={{ color: "rgba(243,241,234,0.82)", animationDelay: "0.24s" }}
          >
            {slide.line}
          </p>
          <div className="site-rise mt-6" style={{ animationDelay: "0.34s" }}>
            <Link href={slide.href} className="site-link !text-[15px]">
              {slide.link}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-8 flex gap-2" role="tablist" aria-label="Slides">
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
                  style={{ background: i === at ? "var(--gold)" : "rgba(243,241,234,0.28)" }}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
