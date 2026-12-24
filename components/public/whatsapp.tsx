"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname } from "next/navigation"
import { ArrowUpRight, X } from "lucide-react"
import { instrument } from "@/lib/site-fonts"

/** EA Trade Link's WhatsApp line (the same number as the footer). */
const BASE = "https://wa.me/255672037939"
/** The plain chat link, for places that only need the number. */
export const WHATSAPP = BASE
const NAME = "EA Trade Link"

export const WhatsAppMark = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-current ${className}`}><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.27.86 5.82 2.42a8.2 8.2 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c.01-4.54 3.7-8.24 8.25-8.24Zm-3.52 4.5c-.16 0-.43.06-.66.31-.22.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.78.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.84-.2-.48-.4-.42-.56-.43l-.47-.01Z" /></svg>
)

/** One ready question: what the visitor taps, what the message says, and what they still have to write (`fill`, last). */
type Ask = { tap: string; say: string; fill?: string }
const ASKS: Ask[] = [
  { tap: "How do I apply to study?", say: "How do I apply to study abroad with you?" },
  { tap: "Which scholarships are open?", say: "Which scholarships are open now?", fill: "My level" },
  { tap: "How much are the fees?", say: "How much are the fees, and how do I pay?" },
  { tap: "I need a business visa", say: "I need help with a business visa to China.", fill: "When I want to travel" },
]
const message = ({ say, fill }: Omit<Ask, "tap">, page: string) => [`Hello ${NAME},`, say, page, fill && `${fill}: `].filter(Boolean).join("\n\n")
const href = (text: string) => `${BASE}?text=${encodeURIComponent(text)}`

/**
 * The small card that opens from the WhatsApp button, like JOVA's: a slim strip of our film on top with the name,
 * then ready questions. One tap opens WhatsApp with the message already written and the page the visitor is on;
 * nothing opens by itself.
 */
function AskCard({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", key)
    return () => { document.removeEventListener("keydown", key); before?.focus?.({ preventScroll: true }) }
  }, [onClose])
  const page = window.location.origin + window.location.pathname
  const row = "flex min-h-11 items-center justify-between gap-2 text-[0.86rem] leading-tight text-[#141a2e]"
  return createPortal(
    <div>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="ask-fade fixed inset-0 z-[60] cursor-default bg-black/30" />
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="ask-title" tabIndex={-1} className="ask-card fixed bottom-4 right-4 z-[61] w-[min(17.5rem,calc(100vw-2rem))] origin-bottom-right overflow-hidden rounded-[18px] bg-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.5)] outline-none lg:bottom-6 lg:right-6">
        <div className="relative flex h-16 items-center bg-[#070b1c]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/film/study-l.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_70%]" />
          <span className="absolute inset-0 bg-gradient-to-r from-[#070b1c] from-30% via-[#070b1c]/80 via-60% to-[#070b1c]/25" />
          <div className="relative flex items-center gap-2.5 pl-3.5 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#070b1c] text-[13px] font-extrabold tracking-tight ring-1 ring-white/80"><span>EA<span className="text-[#d4af37]">.</span></span></span>
            <div>
              <p id="ask-title" className={`${instrument.className} text-[1.3rem] leading-none`}>Karibu {NAME}</p>
              <p className="mt-1 text-[0.76rem] leading-none text-white/90">Tap one to chat.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-1 top-2.5 grid h-11 w-11 place-items-center text-white"><X className="h-[1.1rem] w-[1.1rem]" strokeWidth={1.75} /></button>
        </div>
        <ul className="divide-y divide-[#e9e6df] px-3.5 py-1">
          {ASKS.map((a) => (
            <li key={a.tap}>
              <a href={href(message(a, page))} target="_blank" rel="noopener noreferrer" onClick={onClose} className={`${row} group`}>
                {a.tap}
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#1faa55] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2} />
              </a>
            </li>
          ))}
          <li>
            <a href={href(message({ say: "I have a question.", fill: "My question" }, page))} target="_blank" rel="noopener noreferrer" onClick={onClose} className={`${row} font-medium`}>
              Write my own
              <WhatsAppMark className="h-4 w-4 shrink-0 text-[#25d366]" />
            </a>
          </li>
        </ul>
      </div>
    </div>,
    document.body,
  )
}

/**
 * A small round WhatsApp button in the corner of every public page, like JOVA's. It opens the card of ready
 * questions. It must not lie over what people read, so it slips away while they scroll down and comes back on the
 * way up. It stays off the application forms.
 */
export function WhatsAppButton() {
  const path = usePathname() ?? ""
  const [away, setAway] = useState(false), [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 6) return
      setAway(y > last && y > 80)
      last = y
    }
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  if (path.startsWith("/apply")) return null
  return (
    <>
      <button
        type="button" aria-haspopup="dialog" aria-label="Ask us on WhatsApp" onClick={() => setOpen(true)}
        className={`fixed bottom-4 right-4 z-20 grid h-11 w-11 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)] transition duration-300 hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6 ${away ? "pointer-events-none translate-y-24 opacity-0" : ""}`}
      >
        <WhatsAppMark className="h-6 w-6" />
      </button>
      {open && <AskCard onClose={close} />}
    </>
  )
}
