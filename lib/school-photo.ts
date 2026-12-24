/**
 * A school's cover photo comes from the partner catalogue, and some of those are not a picture of
 * the university at all: a dormitory room, a cupboard, a kitchen, a bathroom, a scanned page. Nino,
 * 2026-12-24: "you can't use a cabinet as a picture there, this is all about universities."
 * All 171 covers were looked at on that day; the ones below are not shown. The stored link is left
 * as it is, so an admin can still replace it with a proper photo.
 */
const NOT_THE_SCHOOL = new Set([
  "%E5%AE%BF%E8%88%8D%E7%85%A7%E7%89%871.jpg",
  "126e60ff677a15860d44efef4f30c941.jpg",
  "2a597ceea418c00e409a767d6b782fff.jpg",
  "166430567620375042.jpg",
  "%E4%B8%9C%E5%8C%97%E5%A4%A7%E5%AD%A6%E4%BB%A3%E8%A1%A8%E6%80%A7%E7%85%A7%E7%89%87_01.jpg",
  "f76c8efc0f9344ebb5507e08599ab806.png",
  "7aec8cd266bf9db87037ab4d17e949dd.jpg",
  "5f6dae548fd84c96cdbb1b1cf7baf98(1).jpg",
  "%E5%AD%A6%E4%B9%A0%E4%B8%8E%E6%B4%BB%E5%8A%A8-1.jpg",
  "4eca7706-b59b-4d47-8107-67b1fcf81a53.jpg",
  "%E9%A3%9F%E5%AE%BF%E7%85%A7%E7%89%87.png",
  "03211989cb0f5d20ec034e457662d7c(1).jpg",
  "5a139421-b1b9-4cd2-aad0-f44fdd4c02f6.jpg",
  "4d801dea-a1dd-4caf-b9ee-8fc24b1e78ef.jpg",
  "%E5%AE%BF%E8%88%8D%E7%85%A7%E7%89%87.pdf",
  "43bd2b47fa052685b235514acd6b0161.jpg",
  "%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_17482520476192.png",
  "%E9%A3%9F%E5%AE%BF%E6%9D%A1%E4%BB%B6-1.jpg",
  "e75340130759758f3803a1ef956b26b1.jpg",
  "%E5%AE%BF%E8%88%8D%E7%85%A7%E7%89%87.jpg",
  "70ca1227f8fbcfc68f42a9a8f58d53e4.jpg",
  "%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20250829164858(1).jpg",
  "952a85e1aff97a5149512a794410df74.jpg",
  "DSC_6150.JPG",
  "2d2e4d8d2fc39b7adec9e24f80fa6106(1).jpg",
  "03b990e69695e367ea68628221b94cc.jpg",
  "%E9%A3%9F%E5%A0%821.jpeg",
  "%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20260310151349(1).jpg",
  "4139fda7264f660ab7a61852904112db.jpg",
  "d03bc02a203ab5ed615d3bf6db03523a.pdf",
  "%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_1783061192606.png",
  "origin(1).jpg",
  "WPS%E6%8B%BC%E5%9B%BE0.png",
  "af3b352410c3bfb84bc141cfb31a7874.jpg",
  "29653c15-5ee7-4d83-9c5c-26526dbf6b69.jpg",
  "%E5%AE%BF%E8%88%8D%20(2).jpg",
  "8f292a3e3a653f9b6abd7b11d9dd1d3.jpg",
  "8923527824aa09f202eb4f9d682672e3(1).jpg",
  "7c183f3de56939df43be103e37be399f(1).jpg",
  "26d708cf240d70c59f8739accfb4e50.jpg",
  "1becd91d-0e96-426c-a868-c7d2f715ca57.jpg",
  "%E5%AE%BF%E8%88%8D%E7%85%A7%E7%89%87.png",
  "5b06461840cb2f2d53e99d0e500071a2(1).jpg",
  "%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20260527145116(1).jpg",
  "07655ab9-0857-4903-ab55-bd6874610b09.jpg",
  "1d983f334f4e4cbe2b1fdc2ccd877a05.jpg",
])

/** The cover to show for a school, or null when it has none worth showing. */
export function schoolCover(url: string | null | undefined): string | null {
  if (!url) return null
  const file = url.split("?")[0].split("/").pop() ?? ""
  return NOT_THE_SCHOOL.has(file) ? null : url
}

/** The same list as full links, for leaving those schools out of a database query. */
export const HIDDEN_COVERS = Array.from(NOT_THE_SCHOOL, (f) => `https://center.istudyedu.com/uploads/files/${f}`)
