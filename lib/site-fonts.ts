import { Archivo, Instrument_Serif } from "next/font/google"

/** Headings on the public site: wide and heavy. */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
})

/** Only for the few gold italic words in a hero title. */
export const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
  display: "swap",
})
