/**
 * Shared looks of the sign-in and create-account forms. No box (Nino, 2026-12-24: the dark card looked big and
 * heavy): the form stands straight on the city, which goes dark behind it (`.gate-form` in globals.css), with
 * fields that are one line each and the same plain gold-lined words as the rest of the site for the button.
 */
export const gateCard = "gate-form site-rise w-full max-w-[21rem] text-left"
export const gateLabel = "block text-[12.5px] font-medium tracking-[0.01em] text-[rgba(243,241,234,0.62)]"
/* 16px text: phones do not zoom the page when the field is tapped */
export const gateField =
  "h-10 w-full rounded-none border-0 border-b border-white/25 bg-transparent px-0 text-[16px] text-[#f3f1ea] outline-none transition-colors placeholder:text-white/30 focus:border-[#d4af37]"
export const gateButton =
  "group !mt-6 inline-flex min-h-11 items-center gap-2.5 border-b border-[#d4af37] pb-1 text-[17px] font-semibold text-[#f3f1ea] transition-opacity disabled:opacity-45"

/** Only our own pages may be opened after sign-in. */
export function safePath(path: string | null | undefined, fallback = "/dashboard") {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : fallback
}
