import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { getAdminHome } from "@/lib/dashboard/admin-home"
import { AdminHomeView } from "@/components/dashboard/admin-home"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  // The role is read from the database, never from the session alone.
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { name: true, role: true } })
  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) redirect("/dashboard")

  return <AdminHomeView name={user.name?.split(" ")[0] ?? "Admin"} data={await getAdminHome()} />
}
