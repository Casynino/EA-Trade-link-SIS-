import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { StudyWizard } from "./study-wizard"
import { WrongRoleBlock } from "@/components/wrong-role-block"
import { PublicShell } from "@/components/public/public-shell"

export const dynamic = "force-dynamic"

/**
 * FLOW A — General Student Application.
 *
 * The student does NOT pick a scholarship or university here. They submit their
 * complete academic profile once; our admin team reviews it and matches them to
 * a suitable published opportunity afterwards.
 *
 * Students who already know which published opportunity they want use FLOW B
 * instead: /opportunities/[id] -> "Apply Now" -> /apply/[id].
 */
export default async function StudyInChinaPage() {
  const session = await auth()

  // An account is REQUIRED before any application can be started. A guest must
  // never be able to fill in the wizard and only hit a wall at submit time —
  // they are sent to registration first and returned here afterwards.
  if (!session?.user?.id) {
    redirect(`/register?type=student&redirect=${encodeURIComponent("/apply-to-china")}`)
  }

  // Block business users — they cannot apply to student programmes
  if (session?.user && session.user.accountType === "BUSINESS") {
    return (
      <WrongRoleBlock
        currentRole="BUSINESS"
        requiredRole="STUDENT"
        oppTitle="Study in China programmes"
        backHref="/"
        variant="page"
      />
    )
  }

  // How many published scholarship opportunities exist — used to decide whether to
  // show the "browse published programmes" shortcut for students who already know
  // what they want (Flow B).
  const publishedCount = await db.opportunity.count({
    where: { isActive: true, type: "SCHOLARSHIP" },
  })

  return (
    <PublicShell>
      <StudyWizard
        userId={session?.user?.id ?? null}
        userEmail={session?.user?.email ?? null}
        publishedCount={publishedCount}
      />
    </PublicShell>
  )
}
