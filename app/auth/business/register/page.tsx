import { redirect } from "next/navigation"

// The old business create-account page. Everyone now uses the one create-account page at /register;
// old links keep working and still land where they were going.
export default async function Page({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const { redirect: next } = await searchParams
  const dest = typeof next === "string" && next ? next : "/apply-visa"
  redirect(`/register?type=business&redirect=${encodeURIComponent(dest)}`)
}
