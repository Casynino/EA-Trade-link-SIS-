import type { Viewport } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Scene } from "@/components/public/scene"
import { Wordmark } from "@/components/public/public-nav"
import { archivo, instrument } from "@/lib/site-fonts"

export const viewport: Viewport = { themeColor: "#070b1c" }

/** The one gate for everyone, students, businesses and staff: our scene fills the page and the form stands on it. */
const GATE_SPAN: [number, number] = [0.38, 0.58]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site ${archivo.variable} ${instrument.variable} relative isolate min-h-dvh`}>
      <Scene className="gate-film" clear={300} span={GATE_SPAN} />
      <div className="gate-shade pointer-events-none fixed inset-x-0 top-0 -z-[1] h-[56svh] bg-gradient-to-b from-[#060a1a]/95 via-[#060a1a]/55 to-transparent" aria-hidden />

      <div className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
        <header className="px-4 pt-2 sm:px-8 sm:pt-4">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-[14px] text-[rgba(243,241,234,0.85)] hover:text-[#f3f1ea]">
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            Home
          </Link>
        </header>
        <main className="flex flex-1 flex-col items-center px-5 pb-5 pt-[2svh] sm:px-10 sm:pb-8 sm:pt-[3svh]">
          <Link href="/" aria-label="EA Trade Link home" className="site-rise mb-4">
            <Wordmark className="!text-[21px]" />
          </Link>
          {children}
        </main>
      </div>
    </div>
  )
}
