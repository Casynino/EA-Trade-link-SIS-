"use client"

import { useEffect, useState } from "react"

/**
 * EA Trade Link's films for the sign-in pages, made from our own 3D set (scripts/film); the site only plays the
 * finished files in public/film. There are three places, each filmed close: the university (study), EA's warehouse
 * yard with the lorry and the containers (trade), and the Canton Fair hall (fair). Each has an upright film for
 * phones (-p) and a wide one (-l). The film moves on to the next place every ten seconds, so the page shows every
 * side of the business. (The home banner does not use these: it draws the live city, see Hero.)
 * The first picture shows at once; the film starts after it, and never for people who ask for less motion or
 * to save data: they keep the pictures.
 */
export type Place = "study" | "trade" | "fair"
export const PLACES: Place[] = ["study", "trade", "fair"]
const FILM_TALL = "(max-aspect-ratio: 7/10)"
const EVERY_MS = 10_000

export function Film({ className = "" }: { className?: string }) {
  // which files this window plays: upright or wide (none until the page has settled)
  const [shape, setShape] = useState<"p" | "l" | null>(null)
  const [turn, setTurn] = useState(0)
  const now = PLACES[turn]
  // the place that was showing stays underneath while the new one comes in
  const [seen, setSeen] = useState<[Place, Place]>([now, now])
  if (seen[0] !== now) setSeen([now, seen[0]])

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
    const tall = window.matchMedia(FILM_TALL)
    const pick = () => setShape(tall.matches ? "p" : "l")
    const id = window.setTimeout(pick, 150)
    tall.addEventListener("change", pick)
    return () => { window.clearTimeout(id); tall.removeEventListener("change", pick) }
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => { if (document.visibilityState === "visible") setTurn((i) => (i + 1) % PLACES.length) }, EVERY_MS)
    return () => window.clearInterval(id)
  }, [])

  const fit = "absolute inset-0 h-full w-full object-cover object-bottom"
  return (
    <div aria-hidden="true" className={`overflow-hidden bg-[#070b1c] ${className}`}>
      {PLACES.map((p) => {
        const on = p === now
        return (
          <div key={p} className="absolute inset-0" style={{ opacity: on ? 1 : 0, zIndex: on ? 1 : 0, transition: on ? "opacity 0.8s ease" : "opacity 0s 0.8s" }}>
            <picture>
              <source media={FILM_TALL} srcSet={`/film/${p}-p.webp`} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/film/${p}-l.webp`} alt="" fetchPriority={p === PLACES[0] ? "high" : "low"} className={fit} />
            </picture>
            {shape && seen.includes(p) && <video key={shape} src={`/film/${p}-${shape}.mp4`} autoPlay muted loop playsInline disablePictureInPicture className={fit} />}
          </div>
        )
      })}
    </div>
  )
}
