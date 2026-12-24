/**
 * Money exchange: the choices a customer makes on a request, shared by the form, the API and the admin pages.
 * The service is done by EA's team by hand: a request records what the customer wants, the team confirms
 * the rate and tells them how to pay. Nothing here moves money.
 */
export type Direction = "TZS_TO_RMB" | "RMB_TO_TZS"

export const DIRECTIONS: Record<Direction, { label: string; short: string; pay: "TZS" | "RMB"; get: "TZS" | "RMB" }> = {
  TZS_TO_RMB: { label: "Send to China", short: "TZS to RMB", pay: "TZS", get: "RMB" },
  RMB_TO_TZS: { label: "Receive in Tanzania", short: "RMB to TZS", pay: "RMB", get: "TZS" },
}

export const PURPOSES = { SUPPLIER: "Paying a supplier", PERSONAL: "Personal use" } as const
export type Purpose = keyof typeof PURPOSES

export type Method = "ALIPAY" | "WECHAT" | "BANK_CN" | "MOBILE_MONEY" | "BANK_TZ"
export const METHODS: Record<Method, { label: string; for: Direction; account: string; hint: string; bank?: string }> = {
  ALIPAY: { label: "Alipay", for: "TZS_TO_RMB", account: "Alipay account", hint: "Phone number or email" },
  WECHAT: { label: "WeChat Pay", for: "TZS_TO_RMB", account: "WeChat ID", hint: "WeChat ID or phone number" },
  BANK_CN: { label: "Bank account", for: "TZS_TO_RMB", account: "Account number", hint: "Account or card number", bank: "Bank name and branch" },
  MOBILE_MONEY: { label: "Mobile money", for: "RMB_TO_TZS", account: "Phone number", hint: "+255...", bank: "Network (M-Pesa, Airtel Money, Mixx...)" },
  BANK_TZ: { label: "Bank account", for: "RMB_TO_TZS", account: "Account number", hint: "", bank: "Bank name" },
}
export const methodsFor = (d: Direction) => (Object.keys(METHODS) as Method[]).filter((m) => METHODS[m].for === d)

/** The steps a request goes through. The team moves it; the customer only reads it. */
export const EXCHANGE_STATUSES = ["SUBMITTED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const
export const EXCHANGE_STATUS_WORDS: Record<string, string> = {
  SUBMITTED: "Waiting for our team", CONFIRMED: "Rate confirmed", COMPLETED: "Done", CANCELLED: "Cancelled",
}

/** What the customer gets for an amount of the currency they pay with, at the rate on the day. */
export function convert(direction: Direction, amount: number, rate: { rmbToTzs: number; tzsToRmb: number }) {
  return direction === "RMB_TO_TZS" ? amount * rate.rmbToTzs : amount * rate.tzsToRmb
}
export const money = (n: number, currency: string) => `${currency} ${n.toLocaleString("en-US", { maximumFractionDigits: currency === "TZS" ? 0 : 2 })}`
