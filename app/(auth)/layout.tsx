import type { Viewport } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { GateScene } from "@/components/public/gate-scene"
import { Wordmark } from "@/components/public/public-nav"
import { archivo, instrument } from "@/lib/site-fonts"

export const viewport: Viewport = { themeColor: "#070b1c" }

/**
 * The one gate for everyone, students, businesses and staff: the same live city as the home banner fills the page
 * and the form stands on it (Nino, 2026-12-24: not one building, the whole city like the landing page).
 */

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site ${archivo.variable} ${instrument.variable} relative isolate min-h-dvh`}>
      <GateScene />
      <div className="gate-shade pointer-events-none fixed inset-x-0 top-0 -z-[1] h-[52svh] bg-gradient-to-b from-[#060a1a]/70 via-[#060a1a]/25 to-transparent" aria-hidden />

      <div className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
        <header className="px-4 pt-2 sm:px-8 sm:pt-4">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-[14px] text-[rgba(243,241,234,0.85)] hover:text-[#f3f1ea]">
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            Home
          </Link>
        </header>
        <main className="flex flex-1 flex-col items-center px-5 pb-5 pt-[2svh] sm:px-10 sm:pb-8 sm:pt-[3svh]">
          <Link href="/" aria-label="EA Trade Link home" className="site-rise mb-6">
            <Wordmark className="!h-[3.75rem]" />
          </Link>
          {children}
        </main>
      </div>
    </div>
  )
}
