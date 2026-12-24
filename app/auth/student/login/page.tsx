import { redirect } from "next/navigation"

// The old student sign-in page. Everyone now uses the one sign-in page at /login;
// old links keep working and still land where they were going.
export default async function Page({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const { redirect: next } = await searchParams
  const dest = typeof next === "string" && next ? next : "/apply-to-china"
  redirect(`/login?redirect=${encodeURIComponent(dest)}`)
}
