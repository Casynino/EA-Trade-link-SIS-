/** Shared looks of the sign-in and create-account cards that stand on the film. */
export const gateCard =
  "site-rise w-full max-w-[25rem] rounded-2xl border border-white/10 bg-[#0b1024] p-5 text-left sm:p-6"
export const gateLabel = "mb-1.5 block text-[13px] font-medium text-[rgba(243,241,234,0.72)]"
/* 16px text: phones do not zoom the page when the field is tapped */
export const gateField =
  "h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-[16px] text-[#f3f1ea] outline-none transition-colors placeholder:text-white/30 focus:border-[#d4af37]"
export const gateButton =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] text-[15px] font-semibold text-[#070b1c] transition-opacity hover:opacity-90 disabled:opacity-45"

/** Only our own pages may be opened after sign-in. */
export function safePath(path: string | null | undefined, fallback = "/dashboard") {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : fallback
}
