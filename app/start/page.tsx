import { Suspense } from "react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { StartChoices } from "./choices"

export const metadata = { title: "Start" }

export default function StartPage() {
  return (
    <PublicShell>
      <PublicPageHeader title="Start here" description="Choose what you need and we take you to the right place." />
      <Suspense>
        <StartChoices />
      </Suspense>
    </PublicShell>
  )
}
