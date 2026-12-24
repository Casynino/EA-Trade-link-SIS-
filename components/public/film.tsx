"use client"

import { useEffect, useState } from "react"

/**
 * EA Trade Link's film: a university front at night, students arriving, the Canton Tower and the twin towers behind.
 * It is filmed from our own 3D set (scripts/film) and the site only plays the finished files in public/film.
 * `gate` is the sign-in pages (hall in the middle), `home` the home banner (hall to the right on a wide screen).
 * Upright screens get the tall film. The first picture shows at once; the film starts after it, and never for
 * people who ask for less motion or to save data.
 */
export const FILM_TALL = "(max-aspect-ratio: 7/10)"
const MID = "(max-aspect-ratio: 5/4)"

export function Film({ shot, className = "" }: { shot: "gate" | "home"; className?: string }) {
  const [film, setFilm] = useState<string | null>(null)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
    const tall = window.matchMedia(FILM_TALL), mid = window.matchMedia(MID)
    const pick = () => setFilm(tall.matches ? "hall-p" : shot === "gate" || mid.matches ? "gate-l" : "home-l")
    const id = window.setTimeout(pick, 150)
    tall.addEventListener("change", pick)
    mid.addEventListener("change", pick)
    return () => { window.clearTimeout(id); tall.removeEventListener("change", pick); mid.removeEventListener("change", pick) }
  }, [shot])
  const fit = "absolute inset-0 h-full w-full object-cover object-bottom"
  return (
    <div aria-hidden="true" className={`overflow-hidden bg-[#070b1c] ${className}`}>
      <picture>
        <source media={FILM_TALL} srcSet="/film/hall-p.webp" />
        {shot === "home" && <source media={MID} srcSet="/film/gate-l.webp" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/film/${shot}-l.webp`} alt="" fetchPriority="high" className={fit} />
      </picture>
      {film && <video key={film} src={`/film/${film}.mp4`} autoPlay muted loop playsInline disablePictureInPicture className={fit} />}
    </div>
  )
}
