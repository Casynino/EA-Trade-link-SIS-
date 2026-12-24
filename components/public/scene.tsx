"use client"

import { useEffect, useRef, useState } from "react"

/**
 * EA Trade Link's own moving scene: the Pearl River at dusk, with the Canton Tower, the fair hall, Malaysia's
 * twin towers, the university, EA's port, the ships and the plane. The page draws it live (components/scene),
 * so there is no film to download and it moves from the moment it is on screen. The page's words
 * must stay readable: `clear` says how far down they reach (pixels, or a function giving them), and `side`
 * puts them on the left of a wide screen with the scene on the right.
 */
export function Scene({ className = "", clear, span, side = false }: { className?: string; clear?: number | (() => number); span?: [number, number]; side?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [on, setOn] = useState(false)
  const clearRef = useRef(clear)
  clearRef.current = clear

  useEffect(() => {
    let live: { start: () => void; stop: () => void; destroy?: () => void; failed: boolean } | null = null
    let gone = false
    import("@/components/scene/city").then(({ default: scene }) => {
      if (gone || !canvas.current) return
      live = scene(canvas.current, { side, span, clear: () => { const c = clearRef.current; return typeof c === "function" ? c() : c ?? 0 } })
      live.start()
      if (!live.failed) setOn(true)
    }).catch(() => {}) // no scene: the page keeps its night colour
    // Nothing is drawn while the tab is in the background.
    const seen = () => (document.visibilityState === "visible" ? live?.start() : live?.stop())
    document.addEventListener("visibilitychange", seen)
    return () => {
      gone = true
      live?.stop()
      live?.destroy?.()
      document.removeEventListener("visibilitychange", seen)
    }
  }, [side])

  return (
    <div aria-hidden="true" className={`overflow-hidden bg-[#070b1c] ${className}`}>
      <canvas ref={canvas} className={`block h-full w-full transition-opacity duration-700 ${on ? "opacity-100" : "opacity-0"}`} />
    </div>
  )
}
