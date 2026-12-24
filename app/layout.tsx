import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { SessionProvider } from "@/components/providers/session-provider"
import { UpdateNotifier } from "@/components/update-notifier"

const inter = Inter({ subsets: ["latin"] })

const SITE = "EA Trade Link"
const ABOUT = "Study abroad on a scholarship and do business in China, from Tanzania. Universities in China and Malaysia, business visa, sourcing, factory visits, the Canton Fair and money exchange."

// The name and the picture people see when the site's link is shared (WhatsApp, Instagram, Facebook, X).
// public/share.jpg is EA's own city with the name on it; scripts/film/README.md says how it is made.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.eatradelink.com"),
  title: {
    default: `${SITE} — Study abroad · Business in China`,
    template: `%s | ${SITE}`,
  },
  description: ABOUT,
  keywords: ["China scholarships", "study in China", "study in Malaysia", "Tanzania", "business visa", "product sourcing", "factory visits", "Canton Fair"],
  applicationName: SITE,
  openGraph: {
    type: "website",
    siteName: SITE,
    title: `${SITE} — Study abroad · Business in China`,
    description: ABOUT,
    url: "/",
    locale: "en_US",
    images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "EA Trade Link: study abroad and business in China" }],
  },
  twitter: { card: "summary_large_image", title: `${SITE} — Study abroad · Business in China`, description: ABOUT, images: ["/share.jpg"] },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <SessionProvider>
          {children}
          <Toaster />
          <UpdateNotifier />
        </SessionProvider>
      </body>
    </html>
  )
}
